/**
 * 3-Layer Auto-Updating Store & Sync for Official Flash Express Special Areas
 * ("พื้นที่ห่างไกล" + "พื้นที่ท่องเที่ยวพิเศษ").
 *
 * Layer 1: Bundled official snapshot (`src/data/flashSpecialAreas.json`) — instant, 100% offline-safe.
 * Layer 2: Browser `localStorage` + shared Firebase RTDB cache (`settings/flash_special_areas`) —
 *          inherits existing admin-only RTDB rules; avoids redundant API calls across devices.
 * Layer 3: Direct CORS-enabled browser fetch from official Flash Express endpoints every 24h
 *          (`getUpcountryAddress` + `getTourism`, `Access-Control-Allow-Origin: *`), validated against
 *          minimum sanity row counts so empty/broken responses can NEVER wipe out valid area lists.
 */

import { ref as dbRef, get, set, update } from "firebase/database";
import { db } from "../composables/useFirebase";
import {
  AUTO_UPDATE_TTL_MS,
  ERROR_BACKOFF_TTL_MS,
  FLASH_LOCAL_STORAGE_KEY,
  FLASH_SOURCE_PAGE,
  FLASH_SPECIAL_AREAS_RTDB_PATH,
  FLASH_TOURISM_API,
  FLASH_UPCOUNTRY_API,
  diffFlashSpecialAreaDatasets,
  getBestLocalFlashSpecialAreaDataset,
  parseSpecialShippingFee,
  serializeFlashAreaLines,
  validateFlashSpecialAreaDataset,
} from "./flashSpecialAreas";
import { normalizeName } from "./addressParser";

export const LOCAL_STORAGE_KEY = FLASH_LOCAL_STORAGE_KEY;
export const LAST_ERROR_STORAGE_KEY = "manowzab_flash_special_areas_last_err";
const LIVE_FETCH_TIMEOUT_MS = 8000;

let inFlightSyncPromise = null;
let cachedDataset = null;

function safeGetStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadLocalCachedFlashDataset(customStorage = null) {
  const storage = safeGetStorage(customStorage);
  if (!storage) return null;
  try {
    const raw = storage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateFlashSpecialAreaDataset(parsed);
  } catch {
    return null;
  }
}

export function saveLocalCachedFlashDataset(dataset, customStorage = null) {
  const storage = safeGetStorage(customStorage);
  if (!storage || !dataset) return;
  try {
    const compact = toCompactStoragePayload(dataset);
    storage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(compact));
  } catch (err) {
    console.warn("[FlashSpecialAreas] localStorage save skipped:", err?.message || err);
  }
}

export function toCompactStoragePayload(dataset) {
  return {
    version: 1,
    source: dataset.source || FLASH_SOURCE_PAGE,
    origin: dataset.origin || "flash-api",
    updatedAt: dataset.updatedAt,
    checkedAt: dataset.checkedAt,
    contentHash: dataset.contentHash,
    upcountryCount: dataset.upcountry.length,
    tourismCount: dataset.tourism.length,
    upcountryText: serializeFlashAreaLines(dataset.upcountry),
    tourismText: serializeFlashAreaLines(dataset.tourism),
    lastDiff: dataset.lastDiff || null,
  };
}

/**
 * Picks the freshest valid dataset between two candidates (comparing updatedAtMs, then checkedAtMs).
 */
export function pickNewerFlashDataset(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  if (b.updatedAtMs !== a.updatedAtMs) {
    return b.updatedAtMs > a.updatedAtMs ? b : a;
  }
  return b.checkedAtMs > a.checkedAtMs ? b : a;
}

/**
 * Synchronously returns the best locally available dataset (memory -> localStorage -> bundled snapshot).
 * Always returns a valid dataset immediately on first render without waiting for network I/O.
 */
export function getInitialFlashSpecialAreaDataset(customStorage = null) {
  const best = getBestLocalFlashSpecialAreaDataset(customStorage);
  if (!customStorage) {
    cachedDataset = pickNewerFlashDataset(cachedDataset, best);
    return cachedDataset;
  }
  return best;
}

/**
 * Fetches official Flash Express upcountry & tourism JSON endpoints with timeout protection.
 * Uses simple CORS GET (no custom non-safelisted headers) to avoid unnecessary preflight overhead.
 */
export async function fetchOfficialFlashSpecialAreas({
  fetchFn = typeof fetch === "function" ? fetch : null,
  timeoutMs = LIVE_FETCH_TIMEOUT_MS,
  nowFn = () => Date.now(),
} = {}) {
  if (typeof fetchFn !== "function") {
    throw new Error("fetch_unavailable");
  }

  const fetchOne = async (url, label) => {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetchFn(url, {
        method: "GET",
        cache: "no-store",
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!res || !res.ok) {
        throw new Error(`${label}: HTTP ${res?.status || "unknown"}`);
      }
      const json = await res.json();
      if (!json || Number(json.code) !== 1 || !Array.isArray(json.data)) {
        throw new Error(`${label}: invalid payload code=${json?.code}`);
      }
      return json.data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const [upcountryRaw, tourismRaw] = await Promise.all([
    fetchOne(FLASH_UPCOUNTRY_API, "upcountry"),
    fetchOne(FLASH_TOURISM_API, "tourism"),
  ]);

  const nowIso = new Date(nowFn()).toISOString();
  const validated = validateFlashSpecialAreaDataset({
    version: 1,
    source: FLASH_SOURCE_PAGE,
    origin: "flash-api",
    updatedAt: nowIso,
    checkedAt: nowIso,
    upcountry: upcountryRaw,
    tourism: tourismRaw,
  });

  if (!validated) {
    throw new Error("sanity_check_failed");
  }

  return validated;
}

async function defaultFirebaseRead() {
  const snap = await get(dbRef(db, FLASH_SPECIAL_AREAS_RTDB_PATH));
  return snap.val();
}

async function defaultFirebaseWrite(payload, onlyCheckedAt = false) {
  if (onlyCheckedAt) {
    await update(dbRef(db, FLASH_SPECIAL_AREAS_RTDB_PATH), {
      checkedAt: payload.checkedAt,
    });
    return;
  }
  await set(dbRef(db, FLASH_SPECIAL_AREAS_RTDB_PATH), payload);
}

/**
 * Synchronizes the Flash Express special areas list:
 * 1. Checks shared Firebase RTDB cache (`settings/flash_special_areas`).
 * 2. If `force` is true or newest `checkedAt` is older than `ttlMs` (default 24h)
 *    and outside error backoff cooldown, fetches directly from `flashexpress.co.th`.
 * 3. Validates sanity bounds, computes exact added/removed diff, caches in `localStorage` & RTDB.
 * 4. On any network/CORS failure, gracefully falls back to the freshest cached/bundled snapshot.
 *
 * @param {object} [options]
 * @returns {Promise<{ dataset: object, status: 'cached' | 'firebase-updated' | 'up-to-date' | 'updated' | 'fallback', changed: boolean, diff: object | null, error?: string }>}
 */
export async function syncFlashSpecialAreas(options = {}) {
  const useSingleton =
    !options.fetchFn && !options.storage && !options.firebaseRead && !options.firebaseWrite && !options.nowFn;

  if (useSingleton && inFlightSyncPromise) {
    return inFlightSyncPromise;
  }

  const run = async () => {
    const {
      force = false,
      ttlMs = AUTO_UPDATE_TTL_MS,
      errorBackoffMs = ERROR_BACKOFF_TTL_MS,
      timeoutMs = LIVE_FETCH_TIMEOUT_MS,
      fetchFn = typeof fetch === "function" ? fetch : null,
      storage = null,
      firebaseRead = defaultFirebaseRead,
      firebaseWrite = defaultFirebaseWrite,
      nowFn = () => Date.now(),
    } = options;

    const now = nowFn();
    const store = safeGetStorage(storage);
    let current = getInitialFlashSpecialAreaDataset(storage);
    const baselineBeforeSync = current;
    let updatedFromFirebase = false;
    let remoteHash = null;

    // Step 1: Check shared Firebase RTDB cache (1 single read, zero persistent listener)
    try {
      const remoteVal = await firebaseRead();
      const remoteDataset = validateFlashSpecialAreaDataset(
        remoteVal ? { ...remoteVal, origin: remoteVal.origin || "firebase" } : null
      );
      if (remoteDataset) {
        remoteHash = remoteDataset.contentHash;
        const picked = pickNewerFlashDataset(current, remoteDataset);
        if (picked === remoteDataset && remoteDataset.contentHash !== current.contentHash) {
          updatedFromFirebase = true;
        }
        current = picked;
        saveLocalCachedFlashDataset(current, store);
        if (useSingleton) cachedDataset = current;
      }
    } catch (err) {
      console.warn("[FlashSpecialAreas] Firebase cache read skipped:", err?.message || err);
    }

    // Step 2: Check whether live refresh from Flash Express is due
    const ageMs = now - (current.checkedAtMs || 0);
    if (!force && ageMs >= 0 && ageMs < ttlMs) {
      const fbDiff = updatedFromFirebase
        ? diffFlashSpecialAreaDatasets(baselineBeforeSync, current)
        : null;
      return {
        dataset: current,
        status: updatedFromFirebase ? "firebase-updated" : "cached",
        changed: Boolean(fbDiff?.changed),
        diff: fbDiff,
      };
    }

    // Respect short error backoff for silent background checks so we don't spam Flash Express
    if (!force && store) {
      try {
        const lastErrAt = Number(store.getItem(LAST_ERROR_STORAGE_KEY) || 0);
        if (lastErrAt > 0 && now - lastErrAt < errorBackoffMs) {
          return {
            dataset: current,
            status: updatedFromFirebase ? "firebase-updated" : "cached",
            changed: false,
            diff: null,
          };
        }
      } catch {}
    }

    // Step 3: Live fetch from official Flash Express CORS-enabled endpoints
    try {
      const live = await fetchOfficialFlashSpecialAreas({ fetchFn, timeoutMs, nowFn });
      const diff = diffFlashSpecialAreaDatasets(current, live);
      const nowIso = new Date(now).toISOString();

      const nextDataset = diff.changed
        ? {
            ...live,
            updatedAt: nowIso,
            updatedAtMs: now,
            checkedAt: nowIso,
            checkedAtMs: now,
            lastDiff: {
              at: nowIso,
              addedCount: diff.addedCount,
              removedCount: diff.removedCount,
              sampleAdded: [...diff.upcountryAdded, ...diff.tourismAdded]
                .slice(0, 10)
                .map((a) => `${a.postalCode} ต.${a.district} จ.${a.province}`),
              sampleRemoved: [...diff.upcountryRemoved, ...diff.tourismRemoved]
                .slice(0, 10)
                .map((a) => `${a.postalCode} ต.${a.district} จ.${a.province}`),
            },
          }
        : {
            ...current,
            origin: current.origin === "bundled" ? "flash-api" : current.origin,
            checkedAt: nowIso,
            checkedAtMs: now,
          };

      saveLocalCachedFlashDataset(nextDataset, store);
      if (store) {
        try {
          store.removeItem(LAST_ERROR_STORAGE_KEY);
        } catch {}
      }
      if (useSingleton) cachedDataset = nextDataset;

      // Persist to shared Firebase RTDB cache so all devices get the update immediately
      try {
        const compact = toCompactStoragePayload(nextDataset);
        const shouldWriteFull = diff.changed || !remoteHash || remoteHash !== nextDataset.contentHash;
        await firebaseWrite(compact, !shouldWriteFull);
      } catch (fbErr) {
        console.warn("[FlashSpecialAreas] Firebase cache write skipped:", fbErr?.message || fbErr);
      }

      return {
        dataset: nextDataset,
        status: diff.changed ? "updated" : "up-to-date",
        changed: diff.changed,
        diff,
      };
    } catch (err) {
      if (store) {
        try {
          store.setItem(LAST_ERROR_STORAGE_KEY, String(now));
        } catch {}
      }
      console.warn("[FlashSpecialAreas] Live update fallback:", err?.message || err);
      return {
        dataset: current,
        status: "fallback",
        changed: false,
        diff: null,
        error: err?.message || String(err),
      };
    }
  };

  if (!useSingleton) {
    return run();
  }

  inFlightSyncPromise = run().finally(() => {
    inFlightSyncPromise = null;
  });
  return inFlightSyncPromise;
}

export function __resetFlashSpecialAreasMemoryCacheForTest() {
  cachedDataset = null;
  inFlightSyncPromise = null;
}

const INVALID_FIREBASE_KEY_REGEX = /[.#$[\]/\u0000-\u001F\u007F]/;

function isSafeRtdbKey(key) {
  return typeof key === "string" && key.trim().length > 0 && !INVALID_FIREBASE_KEY_REGEX.test(key);
}

function normalizeSavedAddresses(raw) {
  if (Array.isArray(raw)) return raw.filter((a) => a && typeof a === "object");
  if (raw && typeof raw === "object") {
    return Object.values(raw).filter((a) => a && typeof a === "object");
  }
  return [];
}

/**
 * Builds an atomic multi-path Firebase RTDB update map to persist an individual
 * customer's special-area shipping fee (in Baht, or `null` to reset to default)
 * across `delivery_customers/{id}`, `address_book/{normKey}`, and the active address
 * entry inside `addresses[]` (preserving other saved addresses untouched).
 *
 * @param {object} customer
 * @param {number|string|null} feeValue
 * @param {Record<string, any>|null} [addressBook]
 * @param {number} [now]
 * @returns {{ fee: number|null, updates: Record<string, any>, normKey: string }}
 */
export function buildCustomerSpecialShippingFeeUpdates(
  customer,
  feeValue,
  addressBook = null,
  now = Date.now()
) {
  const fee = parseSpecialShippingFee(feeValue);
  const updates = {};
  if (!customer || typeof customer !== "object") {
    return { fee, updates, normKey: "" };
  }

  const custId = typeof customer.id === "string" ? customer.id.trim() : "";
  const rawName = typeof customer.name === "string" ? customer.name.trim() : "";
  const normKey = rawName ? normalizeName(rawName).replace(/[.#$[\]/]/g, "_") : "";

  if (isSafeRtdbKey(custId)) {
    updates[`delivery_customers/${custId}/specialShippingFee`] = fee;
    updates[`delivery_customers/${custId}/updatedAt`] = now;
  }

  if (isSafeRtdbKey(normKey)) {
    updates[`address_book/${normKey}/specialShippingFee`] = fee;
    if (rawName) {
      updates[`address_book/${normKey}/name`] = rawName;
    }
    updates[`address_book/${normKey}/updatedAt`] = now;
  }

  // Update only the active address inside `addresses[]` so multi-address customers keep distinct fees per address
  const custAddrs = normalizeSavedAddresses(customer.addresses);
  const bookAddrs =
    normKey && addressBook && addressBook[normKey]
      ? normalizeSavedAddresses(addressBook[normKey].addresses)
      : [];
  const savedAddrs = custAddrs.length > 0 ? custAddrs : bookAddrs;

  if (savedAddrs.length > 0) {
    const activeId = customer.selectedAddressId || addressBook?.[normKey]?.selectedAddressId || "";
    const activeAddrText = String(customer.address || addressBook?.[normKey]?.address || "").trim();
    let matchedAny = false;

    const updatedAddrs = savedAddrs.map((addr, idx) => {
      const isMatch =
        (activeId && addr.id === activeId) ||
        (!activeId && activeAddrText && String(addr.address || "").trim() === activeAddrText) ||
        (savedAddrs.length === 1 && idx === 0);
      if (!isMatch) return { ...addr };
      matchedAny = true;
      const next = { ...addr };
      if (fee === null) {
        delete next.specialShippingFee;
      } else {
        next.specialShippingFee = fee;
      }
      return next;
    });

    if (matchedAny) {
      if (isSafeRtdbKey(custId)) {
        updates[`delivery_customers/${custId}/addresses`] = updatedAddrs;
      }
      if (isSafeRtdbKey(normKey)) {
        updates[`address_book/${normKey}/addresses`] = updatedAddrs;
      }
    }
  }

  return { fee, updates, normKey };
}

/**
 * Persists an individual customer's special-area shipping fee atomically in Firebase RTDB
 * and applies optimistic local state updates on `customer` and `addressBook`.
 *
 * @param {object} customer
 * @param {number|string|null} feeValue
 * @param {Record<string, any>|null} [addressBook]
 * @returns {Promise<{ ok: boolean, fee: number|null, updates: Record<string, any>, error?: any }>}
 */
export async function saveCustomerSpecialShippingFee(customer, feeValue, addressBook = null) {
  const { fee, updates, normKey } = buildCustomerSpecialShippingFeeUpdates(
    customer,
    feeValue,
    addressBook
  );
  if (Object.keys(updates).length === 0) {
    return { ok: false, fee, updates, error: "invalid_customer" };
  }

  const prevCustFee = customer.specialShippingFee ?? null;
  const prevCustAddrs = customer.addresses;
  const prevBookFee =
    normKey && addressBook?.[normKey] ? addressBook[normKey].specialShippingFee ?? null : null;
  const prevBookAddrs = normKey && addressBook?.[normKey] ? addressBook[normKey].addresses : undefined;

  const custId = typeof customer.id === "string" ? customer.id.trim() : "";
  const nextCustAddrs = custId ? updates[`delivery_customers/${custId}/addresses`] : undefined;
  const nextBookAddrs = normKey ? updates[`address_book/${normKey}/addresses`] : undefined;

  // Optimistic update
  customer.specialShippingFee = fee;
  if (nextCustAddrs) {
    customer.addresses = nextCustAddrs;
  }
  if (normKey && addressBook && addressBook[normKey]) {
    addressBook[normKey].specialShippingFee = fee;
    if (nextBookAddrs) {
      addressBook[normKey].addresses = nextBookAddrs;
    }
  }

  try {
    await update(dbRef(db), updates);
    return { ok: true, fee, updates };
  } catch (error) {
    // Rollback optimistic mutation on write failure
    customer.specialShippingFee = prevCustFee;
    if (nextCustAddrs) {
      customer.addresses = prevCustAddrs;
    }
    if (normKey && addressBook && addressBook[normKey]) {
      addressBook[normKey].specialShippingFee = prevBookFee;
      if (nextBookAddrs) {
        addressBook[normKey].addresses = prevBookAddrs;
      }
    }
    console.error("[FlashSpecialAreas] Error saving customer specialShippingFee:", error);
    return { ok: false, fee: prevCustFee, updates, error };
  }
}
