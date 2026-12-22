import { commitItemEdit } from "../utils/itemEdit";
import { stockTotals } from "../utils/stockTotals";
import { sameBuyer } from "../utils/bookingIdentity";
import { defineStore } from "pinia";
import { triggerCelebration } from "../utils/celebration";
import { ref, computed } from "vue";
import {
  ref as dbRef,
  onValue,
  set,
  update,
  remove,
  runTransaction,
} from "firebase/database";
import { db } from "../composables/useFirebase";
import { useSystemStore } from "./system";
import { useVoiceLearningStore } from "./voiceLearning";
import { syncDeliveryCustomerForOwner } from "../utils/deliverySync";
import { extractPreservedProductFields } from "../utils/productImageUtils";

/**
 * Normalizes a Firebase RTDB stock snapshot into a plain object without null/undefined holes.
 * Firebase RTDB serializes small numeric keys (1, 2, 3...) as a sparse JS Array `[null, item1, ...]`.
 * @param {any} raw
 * @returns {Object}
 */
export function normalizeStockSnapshot(raw) {
  if (!raw || typeof raw !== "object") return {};
  const normalized = {};
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i];
      if (entry && typeof entry === "object") {
        normalized[i] = entry;
      }
    }
    return normalized;
  }
  for (const key of Object.keys(raw)) {
    const entry = raw[key];
    if (entry && typeof entry === "object") {
      normalized[key] = entry;
    }
  }
  return normalized;
}

/**
 * Stock Store
 * Manages inventory, orders, and real-time syncing with Firebase.
 */
export const useStockStore = defineStore("stock", () => {
  /** @type {import('vue').Ref<Object>} Dictionary of stock items */
  const stockData = ref({});

  /** @type {import('vue').Ref<string>} Video ID whose stock snapshot has loaded from Firebase */
  const loadedVideoId = ref("");

  const MAX_STOCK_SIZE = 300;

  function parseValidStockSize(raw) {
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return null;
    return Math.min(parsed, MAX_STOCK_SIZE);
  }

  /** @type {import('vue').Ref<number>} Shared default stock size synced via Firebase settings/defaultStockSize */
  const defaultStockSize = ref(parseValidStockSize(localStorage.getItem("lastStockSize")) || 50);

  /** @type {import('vue').Ref<number>} Total number of stock items */
  const stockSize = ref(defaultStockSize.value);

  /** @type {import('vue').Ref<boolean>} Whether the active video has an explicit settings/{videoId}/stockSize value */
  const hasRemoteStockSize = ref(false);

  /** @type {import('vue').Ref<Object>} Tracks which percentage milestones have been celebrated */
  const milestones = ref({ fifty: false, eighty: false, hundred: false });

  const systemStore = useSystemStore();

  let currentUnsubscribe = null;
  let defaultSizeUnsubscribe = null;

  /**
   * Subscribes to global settings/defaultStockSize so all devices share the same
   * stock size even before a live is connected or when a new live starts.
   * @returns {Function} Cleanup function
   */
  function initDefaultStockSizeListener() {
    if (defaultSizeUnsubscribe) {
      defaultSizeUnsubscribe();
      defaultSizeUnsubscribe = null;
    }
    const defaultRef = dbRef(db, "settings/defaultStockSize");
    const unsub = onValue(defaultRef, (snapshot) => {
      const parsed = parseValidStockSize(snapshot.val());
      if (parsed !== null) {
        defaultStockSize.value = parsed;
        try {
          localStorage.setItem("lastStockSize", String(parsed));
        } catch {
          /* Storage may be unavailable */
        }
        // Apply immediately when waiting for a live or when the active video has no explicit size yet
        if (!systemStore.currentVideoId || !hasRemoteStockSize.value) {
          stockSize.value = parsed;
        }
      }
    });
    defaultSizeUnsubscribe = () => {
      unsub();
      if (defaultSizeUnsubscribe) {
        defaultSizeUnsubscribe = null;
      }
    };
    return defaultSizeUnsubscribe;
  }

  /**
   * Total sales revenue (฿) of all claimed items with valid prices in the active live stock
   */
  const totals = computed(() => stockTotals(stockData.value));
  const soldCount = computed(() => totals.value.soldCount);
  const totalSales = computed(() => totals.value.totalSales);

  /**
   * Connects to the stock node in Firebase for a specific video.
   * @param {string} videoId - The YouTube Video ID or 'demo'.
   * @returns {Function} Cleanup function to unsubscribe listeners.
   */
  function connectToStock(videoId) {
    if (currentUnsubscribe) {
      currentUnsubscribe();
      currentUnsubscribe = null;
    }

    // ✅ Reset milestones & stale stock immediately when connecting to a new session
    milestones.value = { fifty: false, eighty: false, hundred: false };
    loadedVideoId.value = "";
    hasRemoteStockSize.value = false;
    stockData.value = {};

    if (!videoId || typeof videoId !== "string" || !videoId.trim()) {
      return () => {};
    }

    const stockRef = dbRef(db, `stock/${videoId}`);

    let historyWriteTimeout = null;
    const HISTORY_WRITE_DELAY = 5000; // Throttle history writes to every 5 seconds
    let writingHistory = false;
    let historyRevision = 0;
    let stopped = false;
    let lastHistorySales = -1;
    let lastHistoryItems = -1;

    let isInitialLoad = true;
    const unsubStock = onValue(stockRef, (snapshot) => {
      const val = normalizeStockSnapshot(snapshot.val());
      stockData.value = val;
      loadedVideoId.value = videoId;

      if (videoId && videoId !== "demo") {
        const { totalSales: calculatedSales, soldCount: totalItems } = totals.value;

        // ✅ Check Milestones for Celebration (50%, 80%, 100%) — Skip on initial load
        if (!isInitialLoad) {
          const currentSize = stockSize.value > 0 ? stockSize.value : (defaultStockSize.value || 50);
          const percentage = (totalItems / currentSize) * 100;

          if (percentage >= 50 && !milestones.value.fifty) {
            triggerCelebration(50);
            milestones.value.fifty = true;
          }
          if (percentage >= 80 && !milestones.value.eighty) {
            triggerCelebration(80);
            milestones.value.eighty = true;
          }
          if (percentage >= 100 && !milestones.value.hundred) {
            triggerCelebration(100);
            milestones.value.hundred = true;
          }
        } else {
          // ✅ On initial load, just mark already-passed milestones as done
          const currentSize = stockSize.value > 0 ? stockSize.value : (defaultStockSize.value || 50);
          const percentage = (totalItems / currentSize) * 100;
          if (percentage >= 50) milestones.value.fifty = true;
          if (percentage >= 80) milestones.value.eighty = true;
          if (percentage >= 100) milestones.value.hundred = true;
        }

        if (historyWriteTimeout) clearTimeout(historyWriteTimeout);
        const revision = ++historyRevision;
        const historyDirty = calculatedSales !== lastHistorySales || totalItems !== lastHistoryItems;
        if (historyDirty || writingHistory) {
          const save = async (attempt = 0) => {
            if (stopped) return;
            if (writingHistory) {
              historyWriteTimeout = setTimeout(save, 250);
              return;
            }
            if (calculatedSales === lastHistorySales && totalItems === lastHistoryItems) return;
            writingHistory = true;
            const payload = { totalSales: calculatedSales, totalItems, lastUpdated: Date.now() };
            const title = typeof systemStore.liveTitle === "string" ? systemStore.liveTitle.trim() : "";
            if (systemStore.currentVideoId === videoId && title && title !== "รอกระแสข้อมูล...") payload.title = title;
            try {
              await update(dbRef(db, `history/${videoId}`), payload);
              lastHistorySales = calculatedSales;
              lastHistoryItems = totalItems;
            } catch (error) {
              console.warn("History sync failed", error);
              if (!stopped && attempt < 2 && revision === historyRevision) {
                historyWriteTimeout = setTimeout(() => save(attempt + 1), 1500);
              }
            } finally {
              writingHistory = false;
            }
          };
          historyWriteTimeout = setTimeout(save, HISTORY_WRITE_DELAY);
        }
      }

      isInitialLoad = false;
    });

    const sizeRef = dbRef(db, `settings/${videoId}/stockSize`);
    const unsubSize = onValue(sizeRef, (snapshot) => {
      const parsed = parseValidStockSize(snapshot.val());
      if (parsed !== null) {
        hasRemoteStockSize.value = true;
        stockSize.value = parsed;
      } else {
        // New live without explicit stockSize yet -> sync all devices to shared defaultStockSize
        hasRemoteStockSize.value = false;
        stockSize.value = defaultStockSize.value;
      }
    });

    currentUnsubscribe = () => {
      stopped = true;
      unsubStock();
      unsubSize();
      if (historyWriteTimeout) clearTimeout(historyWriteTimeout);
    };

    return currentUnsubscribe;
  }

  /**
   * Processes a new order (booking/buying).
   * Used by both Manual input and Chat/AI processing.
   *
   * @param {number} num - The item number to book.
   * @param {string} owner - Display name of the buyer.
   * @param {string} uid - Unique ID of the buyer (channelId).
   * @param {string} [source="manual"] - Origin of the order (manual, chat, ai).
   * @param {number|null} [price=null] - Price override if specified.
   * @param {string} [method="manual"] - Detection method (regex, ai, manual).
   */
  async function processOrder(
    num,
    owner,
    uid,
    source = "manual",
    price = null,
    method = "manual",
    isBackdated = false,
    targetVideoId = null,
  ) {
    const videoId = targetVideoId || systemStore.currentVideoId;
    if (!videoId) {
      return { success: false, action: "error", error: "No active videoId" };
    }
    const itemRef = dbRef(db, `stock/${videoId}/${num}`);

    try {
      let action = "unknown";
      let committedItem = undefined;

      const txResult = await runTransaction(itemRef, (currentData) => {
        action = "unknown";
        committedItem = undefined;
        const markBackdated = (isBackdated || systemStore.isLiveFinished) ? true : null;
        if (currentData === null) {
          // Create new item if not exists
          action = "claimed";
          committedItem = {
            owner,
            uid,
            time: Date.now(),
            queue: [],
            source: method,
            price: price || null,
            backdated: markBackdated,
          };
          return committedItem;
        } else if (!currentData.owner) {
          // Claim empty item
          action = "claimed";
          currentData.owner = owner;
          currentData.uid = uid;
          currentData.time = Date.now();
          currentData.source = method;
          if (price) currentData.price = price;
          if (!currentData.queue) currentData.queue = [];
          currentData.backdated = markBackdated;
          committedItem = { ...currentData };
          return currentData;
        } else {
          // Add to queue if occupied
          if (sameBuyer(currentData, uid, owner)) {
            action = "already_owned";
            return; // Already owns it
          }
          const queue = currentData.queue || [];
          if (queue.find((q) => sameBuyer(q, uid, owner))) {
            action = "already_queued";
            return; // Already in queue
          }
          action = "queued";
          queue.push({
            owner,
            uid,
            time: Date.now(),
            backdated: markBackdated,
          });
          currentData.queue = queue;
          committedItem = { ...currentData };
          return currentData;
        }
      });

      const isCommitted = txResult?.committed !== false;

      // ✅ Auto-sync customer to delivery_customers with post-transaction snapshot (only if committed)
      if (isCommitted && action === "queued" && systemStore.currentVideoId === videoId) {
        stockData.value = { ...stockData.value, [num]: txResult.snapshot?.val() || committedItem };
      }
      if (isCommitted && action === "claimed") {
        let syncSnapshot = null;
        if (systemStore.currentVideoId === videoId) {
          const nextStockSnapshot = { ...stockData.value };
          if (committedItem) {
            nextStockSnapshot[num] = committedItem;
          }
          stockData.value = nextStockSnapshot;
          syncSnapshot = nextStockSnapshot;
        }
        syncDeliveryCustomerForOwner(owner, uid, videoId, syncSnapshot).catch((e) =>
          console.warn("Auto sync delivery error:", e)
        );
      }

      if (!isCommitted && action !== "already_owned" && action !== "already_queued") {
        return { success: false, action: "aborted", error: "Transaction not committed" };
      }

      return { success: true, action, error: null };
    } catch (e) {
      console.error("Transaction failed: ", e);
      return { success: false, action: "error", error: e.message };
    }
  }

  const STRIP_HONORIFIC_REGEX = /^(?:คุณ|พี่|น้อง|ป้า|น้า|อา|แม่|ยาย)\s*/i;

  function isMatchingCancelOwner(actualName, targetName) {
    if (!actualName || !targetName) return false;
    const a = String(actualName).trim().toLowerCase();
    const b = String(targetName).trim().toLowerCase();
    if (a === b) return true;
    const normA = a.replace(STRIP_HONORIFIC_REGEX, "").replace(/\s+/g, " ").trim();
    const normB = b.replace(STRIP_HONORIFIC_REGEX, "").replace(/\s+/g, " ").trim();
    return Boolean(normA && normB && normA === normB);
  }

  /**
   * Cancels an order and promotes the next person in queue, or removes a user from the queue.
   *
   * @param {number} num - The item number to cancel.
   * @param {string|null} uid - Unique ID of the buyer to cancel.
   * @param {string|null} ownerName - Display name of the buyer to cancel.
   * @returns {Promise<{previousOwner: string|null, previousUid: string|null, nextOwner: string|null, nextUid: string|null, cancelledFromQueue: boolean}|null>} Info about the cancellation for TTS.
   */
  async function processCancel(num, uid = null, ownerName = null, targetVideoId = null) {
    const videoId = targetVideoId || systemStore.currentVideoId;
    if (!videoId) {
      return {
        success: false,
        previousOwner: null,
        previousUid: null,
        nextOwner: null,
        nextUid: null,
        cancelledFromQueue: false,
        error: "No active videoId",
      };
    }
    const itemRef = dbRef(db, `stock/${videoId}/${num}`);
    let previousOwner = null;
    let previousUid = null;
    let nextOwner = null;
    let nextUid = null;
    let cancelledFromQueue = false;
    let committedItem = undefined;

    try {
      const txResult = await runTransaction(itemRef, (currentData) => {
        previousOwner = null;
        previousUid = null;
        nextOwner = null;
        nextUid = null;
        cancelledFromQueue = false;
        committedItem = undefined;

        if (!currentData || !currentData.owner) return currentData; // Nothing to cancel (preserve existing price if any)

        if (!uid && ownerName && [currentData, ...(currentData.queue || [])]
          .filter(entry => isMatchingCancelOwner(entry.owner, ownerName)).length > 1) return;
        const isOwner = (!uid && !ownerName) || sameBuyer(currentData, uid, ownerName, isMatchingCancelOwner);

        if (isOwner) {
          previousOwner = currentData.owner;
          previousUid = currentData.uid || uid || null;

          if (currentData.queue && currentData.queue.length > 0) {
            // Promote next in queue
            const next = currentData.queue[0];
            const nextQ = currentData.queue.slice(1);

            nextOwner = next.owner;
            nextUid = next.uid || null;

            committedItem = {
              ...currentData,
              owner: next.owner,
              uid: next.uid,
              time: Date.now(),
              queue: nextQ,
              source: "queue",
              backdated: next.backdated || null,
            };
            return committedItem;
          } else {
            // No one in queue: preserve AI-synced price, details, and R2 product images if set
            const kept = extractPreservedProductFields(currentData);
            if (Object.keys(kept).length > 0) {
              committedItem = kept;
              return committedItem;
            }
            committedItem = null;
            return null;
          }
        } else {
          // The cancellation targets a user in the queue
          if (currentData.queue && currentData.queue.length > 0) {
            const initialLen = currentData.queue.length;
            currentData.queue = currentData.queue.filter((q) => {
              return !sameBuyer(q, uid, ownerName, isMatchingCancelOwner);
            });

            if (currentData.queue.length < initialLen) {
              cancelledFromQueue = true;
              committedItem = { ...currentData };
            }
          }
          return currentData;
        }
      });

      const isCommitted = txResult?.committed !== false;
      if (!isCommitted) {
        return {
          success: false,
          previousOwner: null,
          previousUid: null,
          nextOwner: null,
          nextUid: null,
          cancelledFromQueue: false,
          error: "Transaction not committed",
        };
      }

      // ✅ Update post-transaction stock snapshot and auto-sync delivery_customers
      let syncSnapshot = null;
      if (systemStore.currentVideoId === videoId) {
        const nextStockSnapshot = { ...stockData.value };
        if (committedItem === null) {
          delete nextStockSnapshot[num];
        } else if (committedItem !== undefined) {
          nextStockSnapshot[num] = committedItem;
        }
        if (committedItem !== undefined) {
          stockData.value = nextStockSnapshot;
        }
        syncSnapshot = nextStockSnapshot;
      }

      if (previousOwner) {
        syncDeliveryCustomerForOwner(
          previousOwner,
          previousUid || uid,
          videoId,
          syncSnapshot,
        ).catch((e) =>
          console.warn("Auto sync delivery error on cancel:", e)
        );
      }
      if (nextOwner) {
        syncDeliveryCustomerForOwner(
          nextOwner,
          nextUid,
          videoId,
          syncSnapshot,
        ).catch((e) =>
          console.warn("Auto sync delivery error on promote:", e)
        );
      }

      return {
        success: true,
        previousOwner,
        previousUid,
        nextOwner,
        nextUid,
        cancelledFromQueue,
        error: null,
      };
    } catch (e) {
      console.error("Cancel failed: ", e);
      return {
        success: false,
        previousOwner,
        previousUid: null,
        nextOwner: null,
        nextUid: null,
        cancelledFromQueue: false,
        error: e.message,
      };
    }
  }

  /**
   * Finds the most recent item number that the user (by uid or displayName)
   * has booked or is queued for.
   * Sorts by time descending, and defaults to item ID descending on collisions/missing values.
   * If maxAgeMs is provided, only items booked within maxAgeMs (relative to referenceTime) are considered.
   *
   * @param {string|null} uid
   * @param {string|null} displayName
   * @param {number|null} [maxAgeMs=null] - Maximum age in milliseconds (e.g., 60000 for 1 min)
   * @param {number} [referenceTime=Date.now()] - Reference timestamp to calculate age against
   * @returns {number|null} Item ID or null if no valid item found
   */
  function findMostRecentItemForUser(
    uid,
    displayName,
    maxAgeMs = null,
    referenceTime = Date.now(),
  ) {
    let mostRecentId = null;
    let maxTime = -2; // Start lower than missing (-1) or 0

    Object.entries(stockData.value || {}).forEach(([id, item]) => {
      if (!item) return;
      const num = parseInt(id);
      if (isNaN(num)) return;

      const isValidTime = (t) => {
        if (maxAgeMs !== null) {
          if (t === undefined || t === null || t <= 0) return false;
          const age = referenceTime - t;
          // Age must not exceed maxAgeMs (allow up to 10s future skew for local/server time differences)
          if (age > maxAgeMs || age < -10000) return false;
        }
        return true;
      };

      // 1. Check if owner
      const isOwner =
        sameBuyer(item, uid, displayName);
      if (isOwner) {
        const itemTime =
          item.time !== undefined && item.time !== null ? item.time : -1;
        if (isValidTime(itemTime)) {
          if (itemTime > maxTime) {
            maxTime = itemTime;
            mostRecentId = num;
          } else if (itemTime === maxTime && maxTime !== -2) {
            // Fallback: pick the higher item number
            if (mostRecentId === null || num > mostRecentId) {
              mostRecentId = num;
            }
          }
        }
      }

      // 2. Check if in queue
      if (item.queue && item.queue.length > 0) {
        item.queue.forEach((q) => {
          const isQueued =
            sameBuyer(q, uid, displayName);
          if (isQueued) {
            const qTime = q.time !== undefined && q.time !== null ? q.time : -1;
            if (isValidTime(qTime)) {
              if (qTime > maxTime) {
                maxTime = qTime;
                mostRecentId = num;
              } else if (qTime === maxTime && maxTime !== -2) {
                // Fallback: pick the higher item number
                if (mostRecentId === null || num > mostRecentId) {
                  mostRecentId = num;
                }
              }
            }
          }
        });
      }
    });

    return mostRecentId;
  }

  /**
   * Clears all stock for the current video.
   */
  async function clearAllStock() {
    const videoId = systemStore.currentVideoId;
    if (!videoId) return;

    const uniqueOwnersMap = new Map();
    Object.values(stockData.value || {}).forEach((item) => {
      if (item?.owner) {
        const key = String(item.owner).trim().toLowerCase();
        if (key && (!uniqueOwnersMap.has(key) || (!uniqueOwnersMap.get(key).uid && item.uid))) {
          uniqueOwnersMap.set(key, { owner: item.owner, uid: item.uid || null });
        }
      }
    });

    stockData.value = {};
    milestones.value = { fifty: false, eighty: false, hundred: false }; // ✅ Reset milestones for the next round

    await remove(dbRef(db, `stock/${videoId}`));

    const emptySnapshot = {};
    for (const { owner, uid } of uniqueOwnersMap.values()) {
      syncDeliveryCustomerForOwner(owner, uid, videoId, emptySnapshot).catch((e) =>
        console.warn("Auto sync delivery error on clear all stock:", e)
      );
    }
  }

  /**
   * Updates only the price of a stock item.
   * @param {number} num
   * @param {number} price
   * @param {boolean} [isAuto=false] - Whether this update was triggered by the auto voice detector
   */
  function updateStockPrice(num, price, isAuto = false) {
    const targetVideoId = systemStore.currentVideoId || "demo";
    const path = `stock/${targetVideoId}/${num}/price`;
    if (!isAuto) {
      const voiceLearningStore = useVoiceLearningStore();
      voiceLearningStore.triggerSelfLearning(num, price);
    }
    // Update local state immediately for instant UI response
    if (!stockData.value[num]) {
      stockData.value[num] = {};
    }
    stockData.value[num].price = price;
    stockData.value = { ...stockData.value };

    return update(dbRef(db), { [path]: price }).catch((err) => {
      console.warn(`[StockStore] Sync price to Firebase failed (${targetVideoId}/${num}):`, err);
    });
  }

  /**
   * Sets the total stock size (max items) and syncs across all connected devices.
   * Writes atomically to settings/{videoId}/stockSize (when active) AND settings/defaultStockSize
   * (unless updateDefault is false, e.g. temporary auto-expand from a high item number).
   * @param {number} newSize
   * @param {string|null} [targetVideoId=null]
   * @param {{ updateDefault?: boolean }} [options]
   * @returns {Promise<{ok: boolean, size?: number, error?: any}>}
   */
  async function updateStockSize(newSize, targetVideoId = null, options = {}) {
    const { updateDefault = true } = options || {};
    const parsedSize = parseInt(newSize, 10);
    if (!Number.isFinite(parsedSize) || parsedSize < 1) {
      return { ok: false, error: "invalid_size" };
    }
    // 🛡️ Safety cap: prevent absurd stock expansion (e.g. customer types "555555")
    const clampedSize = Math.min(parsedSize, MAX_STOCK_SIZE);
    if (parsedSize > MAX_STOCK_SIZE) {
      console.warn(
        `⚠️ Stock size ${parsedSize} exceeds max (${MAX_STOCK_SIZE}). Clamped.`,
      );
    }

    const prevSize = stockSize.value;
    const prevDefault = defaultStockSize.value;
    const prevHasRemote = hasRemoteStockSize.value;
    const rawVid = targetVideoId !== null ? targetVideoId : systemStore.currentVideoId;
    const videoId = typeof rawVid === "string"
      ? rawVid.trim()
      : "";

    // Optimistic local update so UI responds immediately
    stockSize.value = clampedSize;
    if (updateDefault) {
      defaultStockSize.value = clampedSize;
      try {
        localStorage.setItem("lastStockSize", String(clampedSize));
      } catch {
        /* Storage may be unavailable */
      }
    }
    if (videoId && videoId !== "demo") {
      hasRemoteStockSize.value = true;
    }

    const payload = {};
    if (updateDefault) {
      payload.defaultStockSize = clampedSize;
    }
    if (videoId && videoId !== "demo") {
      payload[`${videoId}/stockSize`] = clampedSize;
    }
    if (Object.keys(payload).length === 0) {
      return { ok: true, size: clampedSize };
    }

    try {
      await update(dbRef(db, "settings"), payload);
      return { ok: true, size: clampedSize };
    } catch (err) {
      stockSize.value = prevSize;
      defaultStockSize.value = prevDefault;
      hasRemoteStockSize.value = prevHasRemote;
      console.warn("[StockStore] updateStockSize failed:", err);
      return { ok: false, error: err };
    }
  }

  /**
   * Updates generic item data (Price, Size, etc.).
   * @param {number} num - Item ID
   * @param {Object} newData - Data to update (e.g. { price: 100, size: "XL" })
   * @param {boolean} [isAuto=false] - Whether this update was triggered by the auto voice detector
   */
  async function updateItemData(num, newData, isAuto = false, base = null) {
    const videoId = systemStore.currentVideoId;
    if (!videoId && base) throw new Error("ไม่มีไลฟ์ที่กำลังเปิด");
    if (!videoId) return;

    const oldOwner = stockData.value[num]?.owner;
    const oldUid = stockData.value[num]?.uid;

    if (base) {
      newData = await commitItemEdit(videoId, num, base, newData);
    } else {
      await update(dbRef(db, `stock/${videoId}/${num}`), newData);
    }
    if (!isAuto && systemStore.currentVideoId === videoId && newData.price !== undefined && (!base || base.original.price !== newData.price)) {
      useVoiceLearningStore().triggerSelfLearning(num, newData.price);
    }

    let syncSnapshot = null;
    if (systemStore.currentVideoId === videoId) {
      const mergedItem = base ? newData : { ...(stockData.value[num] || {}), ...(newData || {}) };
      const nextStockSnapshot = { ...stockData.value, [num]: mergedItem };
      stockData.value = nextStockSnapshot;
      syncSnapshot = nextStockSnapshot;
    }

    // 2. Auto-sync delivery_customers for previous owner and new owner
    if (oldOwner) {
      syncDeliveryCustomerForOwner(oldOwner, oldUid, videoId, syncSnapshot).catch((e) =>
        console.warn("Auto sync delivery error on item edit:", e)
      );
    }
    if (newData && newData.owner && newData.owner !== oldOwner) {
      syncDeliveryCustomerForOwner(newData.owner, newData.uid, videoId, syncSnapshot).catch((e) =>
        console.warn("Auto sync delivery error on item edit:", e)
      );
    }
  }

  function stopStockSync() {
    currentUnsubscribe?.();
    currentUnsubscribe = null;
    loadedVideoId.value = "";
    hasRemoteStockSize.value = false;
    stockData.value = {};
  }

  return {
    stopStockSync,
    initDefaultStockSizeListener,
    stockData,
    loadedVideoId,
    stockSize,
    defaultStockSize,
    hasRemoteStockSize,
    totalSales,
    soldCount,
    milestones,
    connectToStock,
    processOrder,
    processCancel,
    findMostRecentItemForUser,
    clearAllStock,
    updateStockPrice,
    updateStockSize,
    updateItemData,
  };
});
