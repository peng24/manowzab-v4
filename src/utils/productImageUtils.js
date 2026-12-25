/**
 * Safe Product Image URL & Metadata Preservation Helpers for Manowzab v4.
 *
 * Strictly enforces HTTPS-only external URLs (Cloudflare R2) — blocking Base64 data URIs,
 * mixed-content HTTP, and javascript: XSS URLs — and ensures image metadata is preserved
 * whenever a customer cancels or is cleared from a stock slot.
 */

import { matchesGalleryVisualSearch } from "./visualTagSearchUtils";

/**
 * Validates and returns a safe HTTPS image URL, or "" if invalid/unsafe.
 * @param {unknown} rawUrl
 * @returns {string}
 */
export function getSafeProductImageUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed || !trimmed.startsWith("https://")) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || !parsed.hostname) return "";
    return trimmed;
  } catch {
    return "";
  }
}

/**
 * Returns true if the stock item has at least one valid HTTPS product or try-on image.
 * @param {Record<string, any> | null | undefined} item
 * @returns {boolean}
 */
export function hasProductImage(item) {
  if (!item || typeof item !== "object") return false;
  return Boolean(
    getSafeProductImageUrl(item.imageUrl) ||
      getSafeProductImageUrl(item.tryonImageUrl)
  );
}

/**
 * Extracts non-owner product metadata (price, details, R2 image URLs) to preserve
 * when an order is cancelled or cleared without a replacement customer.
 * @param {Record<string, any> | null | undefined} item
 * @returns {Record<string, any>}
 */
export function extractPreservedProductFields(item) {
  const kept = {};
  if (!item || typeof item !== "object") return kept;

  const priceNum = Number(item.price);
  if (!Number.isNaN(priceNum) && priceNum > 0) {
    kept.price = priceNum;
  }
  if (typeof item.details === "string" && item.details.trim()) {
    kept.details = item.details.trim();
  }
  const safeImg = getSafeProductImageUrl(item.imageUrl);
  if (safeImg) {
    kept.imageUrl = safeImg;
  }
  const safeTryon = getSafeProductImageUrl(item.tryonImageUrl);
  if (safeTryon) {
    kept.tryonImageUrl = safeTryon;
  }
  const updatedAt = Number(item.imageUpdatedAt);
  if ((safeImg || safeTryon) && Number.isFinite(updatedAt) && updatedAt > 0) {
    kept.imageUpdatedAt = updatedAt;
  }
  if (Array.isArray(item.visualTags)) {
    const cleanTags = item.visualTags
      .filter((t) => typeof t === "string" && t.trim())
      .map((t) => t.trim())
      .slice(0, 8);
    if (cleanTags.length > 0) {
      kept.visualTags = cleanTags;
    }
  }
  return kept;
}

/**
 * Builds a normalized snapshot map of valid product image URLs keyed by positive integer itemId.
 * Used as a baseline when hydrating a live session so existing photos never trigger false popups.
 *
 * @param {Record<string, any> | null | undefined} stockData
 * @returns {Map<number, { imageUrl: string, tryonImageUrl: string, imageUpdatedAt: number }>}
 */
export function buildProductImageMap(stockData) {
  const map = new Map();
  if (!stockData || typeof stockData !== "object") return map;

  for (const [key, item] of Object.entries(stockData)) {
    const itemId = parseInt(key, 10);
    if (!Number.isFinite(itemId) || itemId < 1 || !item || typeof item !== "object") continue;

    const imageUrl = getSafeProductImageUrl(item.imageUrl);
    const tryonImageUrl = getSafeProductImageUrl(item.tryonImageUrl);
    if (!imageUrl && !tryonImageUrl) continue;

    const rawUpdatedAt = Number(item.imageUpdatedAt);
    map.set(itemId, {
      imageUrl,
      tryonImageUrl,
      imageUpdatedAt: Number.isFinite(rawUpdatedAt) && rawUpdatedAt > 0 ? rawUpdatedAt : 0,
    });
  }
  return map;
}

/**
 * Compares a previously seen image snapshot map against the next stock snapshot and returns
 * newly added or updated product image events, sorted newest-first (imageUpdatedAt desc, itemId desc).
 *
 * Only genuine HTTPS URL additions or URL changes (e.g. cache-busted `?v=...` card regeneration)
 * produce events; owner/price/queue edits without an image URL change are ignored.
 *
 * @param {Map<number, { imageUrl: string, tryonImageUrl: string, imageUpdatedAt: number }>} prevImageMap
 * @param {Record<string, any> | null | undefined} nextStock
 * @returns {{ events: Array<{ itemId: number, displayUrl: string, imageUrl: string, tryonImageUrl: string, isTryon: boolean, isUpdated: boolean, imageUpdatedAt: number }>, nextImageMap: Map<number, { imageUrl: string, tryonImageUrl: string, imageUpdatedAt: number }> }}
 */
export function detectNewProductImages(prevImageMap, nextStock) {
  const nextImageMap = buildProductImageMap(nextStock);
  const events = [];

  if (!(prevImageMap instanceof Map)) {
    return { events, nextImageMap };
  }

  for (const [itemId, nextEntry] of nextImageMap.entries()) {
    const prevEntry = prevImageMap.get(itemId);
    const prevMain = prevEntry?.imageUrl || "";
    const prevTryon = prevEntry?.tryonImageUrl || "";

    const mainChanged = Boolean(nextEntry.imageUrl) && nextEntry.imageUrl !== prevMain;
    const tryonChanged = Boolean(nextEntry.tryonImageUrl) && nextEntry.tryonImageUrl !== prevTryon;

    if (!mainChanged && !tryonChanged) continue;

    const isTryon = !mainChanged && tryonChanged;
    const displayUrl = isTryon ? nextEntry.tryonImageUrl : nextEntry.imageUrl;
    const isUpdated = isTryon ? Boolean(prevTryon) : Boolean(prevMain);

    events.push({
      itemId,
      displayUrl,
      imageUrl: nextEntry.imageUrl,
      tryonImageUrl: nextEntry.tryonImageUrl,
      isTryon,
      isUpdated,
      imageUpdatedAt: nextEntry.imageUpdatedAt,
    });
  }

  events.sort((a, b) => {
    if (b.imageUpdatedAt !== a.imageUpdatedAt) {
      return b.imageUpdatedAt - a.imageUpdatedAt;
    }
    return b.itemId - a.itemId;
  });

  return { events, nextImageMap };
}

/**
 * Canonical 1-click photo issue reasons shared 1:1 with live-product-capture-ai
 * (capture_telemetry.py & scripts/analyze_capture_logs.py).
 */
export const CAPTURE_FEEDBACK_REASONS = Object.freeze([
  { code: "duplicate", label: "รูปซ้ำ", icon: "👯" },
  { code: "occluded", label: "คนบัง", icon: "🙋" },
  { code: "motion_blur", label: "ขยับ/เบลอ", icon: "🏃" },
  { code: "prev_garment", label: "ติดตัวเก่า", icon: "👕" },
  { code: "empty_rack", label: "ราวว่าง", icon: "🪵" },
  { code: "timing_drift", label: "เวลาคลาด", icon: "⏱️" },
  { code: "wrong_item", label: "ผิดตัว", icon: "❌" },
]);

const VALID_REASON_CODES = new Set(CAPTURE_FEEDBACK_REASONS.map((r) => r.code));
const REASON_BY_CODE = new Map(CAPTURE_FEEDBACK_REASONS.map((r) => [r.code, r]));
const SAFE_VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{3,64}$/;
const VALID_FEEDBACK_SOURCES = new Set(["web_toast", "web_viewer", "web_gallery"]);

/**
 * Returns the canonical Thai label metadata for a feedback reason code.
 * @param {string} code
 */
export function getCaptureFeedbackReasonMeta(code) {
  return REASON_BY_CODE.get(code) || { code: String(code || ""), label: String(code || ""), icon: "🚩" };
}

/**
 * Builds the session-level Firebase RTDB feedback path `settings/capture_feedback/{videoId}`.
 * Returns "" if videoId is invalid or demo.
 *
 * @param {unknown} videoId
 * @returns {string}
 */
export function buildSessionFeedbackPath(videoId) {
  const vid = typeof videoId === "string" ? videoId.trim() : "";
  if (!vid || vid === "demo" || !SAFE_VIDEO_ID_REGEX.test(vid)) return "";
  return `settings/capture_feedback/${vid}`;
}

/**
 * Builds a validated Firebase RTDB path under `settings/capture_feedback/{videoId}/{itemId}`
 * (inherits existing admin-only `settings` RTDB security rules without touching `stock/`).
 * Returns "" if videoId or itemId is invalid or demo.
 *
 * @param {unknown} videoId
 * @param {unknown} itemId
 * @returns {string}
 */
export function buildCaptureFeedbackPath(videoId, itemId) {
  const sessionPath = buildSessionFeedbackPath(videoId);
  if (!sessionPath) return "";
  const num = parseInt(itemId, 10);
  if (!Number.isFinite(num) || num < 1 || num > 300) return "";
  return `${sessionPath}/${num}`;
}

/**
 * Normalizes and validates a photo issue feedback payload before saving to Firebase RTDB.
 * Returns null if no valid reason codes remain (caller should delete/clear the node).
 *
 * @param {{ reasons?: unknown[], imageUrl?: string, source?: string, note?: string, duplicateOf?: number|string|null, itemId?: number|string, updatedAt?: number }} input
 * @returns {Record<string, any> | null}
 */
export function buildCaptureFeedbackPayload(input = {}) {
  const rawReasons = Array.isArray(input?.reasons) ? input.reasons : [];
  const reasons = [];
  for (const r of rawReasons) {
    const code = typeof r === "string" ? r.trim() : "";
    if (code && VALID_REASON_CODES.has(code) && !reasons.includes(code)) {
      reasons.push(code);
    }
  }

  const selfId = parseInt(input?.itemId, 10);
  const rawDup = parseInt(input?.duplicateOf, 10);
  const duplicateOf =
    Number.isFinite(rawDup) &&
    rawDup >= 1 &&
    rawDup <= 300 &&
    (!Number.isFinite(selfId) || rawDup !== selfId)
      ? rawDup
      : null;

  if (duplicateOf !== null && !reasons.includes("duplicate")) {
    reasons.unshift("duplicate");
  }
  if (reasons.length === 0) return null;

  const safeUrl = getSafeProductImageUrl(input?.imageUrl);
  const cleanSource = VALID_FEEDBACK_SOURCES.has(input?.source)
    ? input.source
    : "web_viewer";
  const cleanNote =
    typeof input?.note === "string" ? input.note.trim().slice(0, 160) : "";

  const payload = {
    status: "issue",
    reasons,
    source: cleanSource,
    updatedAt: Number.isFinite(Number(input?.updatedAt))
      ? Number(input.updatedAt)
      : Date.now(),
  };
  if (safeUrl) payload.imageUrl = safeUrl;
  if (duplicateOf !== null && reasons.includes("duplicate")) {
    payload.duplicateOf = duplicateOf;
  }
  if (cleanNote) payload.note = cleanNote;
  return payload;
}

/**
 * Normalizes a Firebase RTDB snapshot of `settings/capture_feedback/{videoId}`
 * (which RTDB may return as either an object or a sparse array `[null, ...]`)
 * into a clean dictionary keyed by string itemId (`"1"`, `"2"`, ...).
 *
 * @param {unknown} rawSnapshot
 * @returns {Record<string, { status: string, reasons: string[], duplicateOf: number | null, note: string, source: string, updatedAt: number, imageUrl: string }>}
 */
export function normalizeSessionFeedbackSnapshot(rawSnapshot) {
  const map = {};
  if (!rawSnapshot || typeof rawSnapshot !== "object") return map;

  // Use Object.entries directly: safely handles plain objects, dense arrays with null,
  // AND true JS sparse arrays with empty holes returned by Firebase RTDB (unlike .map()).
  for (const [key, val] of Object.entries(rawSnapshot)) {
    const itemId = parseInt(key, 10);
    if (!Number.isFinite(itemId) || itemId < 1 || itemId > 300) continue;
    if (!val || typeof val !== "object") continue;

    const reasons = Array.isArray(val.reasons)
      ? val.reasons
          .map((r) => (typeof r === "string" ? r.trim() : ""))
          .filter((r, i, arr) => r && VALID_REASON_CODES.has(r) && arr.indexOf(r) === i)
      : [];
    if (reasons.length === 0) continue;

    const rawDup = parseInt(val.duplicateOf, 10);
    const duplicateOf =
      reasons.includes("duplicate") &&
      Number.isFinite(rawDup) &&
      rawDup >= 1 &&
      rawDup <= 300 &&
      rawDup !== itemId
        ? rawDup
        : null;

    map[String(itemId)] = {
      status: "issue",
      reasons,
      duplicateOf,
      note: typeof val.note === "string" ? val.note.trim().slice(0, 160) : "",
      source: VALID_FEEDBACK_SOURCES.has(val.source) ? val.source : "web_viewer",
      updatedAt: Number.isFinite(Number(val.updatedAt)) ? Number(val.updatedAt) : 0,
      imageUrl: getSafeProductImageUrl(val.imageUrl),
    };
  }
  return map;
}

/**
 * Builds normalized gallery rows (1..effectiveSize) combining `stock/{videoId}` and
 * `settings/capture_feedback/{videoId}` plus summary counts for the Photo Audit Gallery.
 *
 * @param {Record<string, any> | any[] | null | undefined} stockData
 * @param {number} stockSize
 * @param {Record<string, any> | null | undefined} feedbackMap
 */
export function buildPhotoGalleryItems(stockData, stockSize = 50, feedbackMap = {}) {
  const normalizedStock = {};
  let maxKey = 0;

  if (stockData && typeof stockData === "object") {
    // Use Object.entries directly so Firebase RTDB sparse arrays with empty slots never yield undefined entries
    for (const [key, val] of Object.entries(stockData)) {
      const id = parseInt(key, 10);
      if (!Number.isFinite(id) || id < 1 || id > 300) continue;
      if (val && typeof val === "object") {
        normalizedStock[id] = val;
        if (id > maxKey) maxKey = id;
      }
    }
  }

  const fbMap = feedbackMap && typeof feedbackMap === "object" ? feedbackMap : {};
  for (const key of Object.keys(fbMap)) {
    const id = parseInt(key, 10);
    if (Number.isFinite(id) && id >= 1 && id <= 300 && id > maxKey) {
      maxKey = id;
    }
  }

  const parsedSize = parseInt(stockSize, 10);
  const clampedSize = Number.isFinite(parsedSize)
    ? Math.max(0, Math.min(300, parsedSize))
    : 0;
  const effectiveSize = Math.max(clampedSize, maxKey);

  const items = [];
  const stats = {
    total: effectiveSize,
    withPhoto: 0,
    missingPhoto: 0,
    flagged: 0,
    duplicate: 0,
    clean: 0,
    vacant: 0,
  };

  for (let id = 1; id <= effectiveSize; id++) {
    const raw = normalizedStock[id] || {};
    const imageUrl = getSafeProductImageUrl(raw.imageUrl);
    const tryonImageUrl = getSafeProductImageUrl(raw.tryonImageUrl);
    const hasPhoto = Boolean(imageUrl || tryonImageUrl);
    const owner = typeof raw.owner === "string" ? raw.owner.trim() : "";
    const fb = fbMap[String(id)] || null;
    const isFlagged = Boolean(fb && Array.isArray(fb.reasons) && fb.reasons.length > 0);
    const isDuplicate = Boolean(isFlagged && fb.reasons.includes("duplicate"));

    if (hasPhoto) stats.withPhoto++;
    else stats.missingPhoto++;
    if (isFlagged) stats.flagged++;
    else if (hasPhoto) stats.clean++;
    if (isDuplicate) stats.duplicate++;
    if (!owner) stats.vacant++;

    const priceNum = Number(raw.price);
    const updatedNum = Number(raw.imageUpdatedAt);
    const visualTags = Array.isArray(raw.visualTags)
      ? raw.visualTags.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim())
      : [];
    items.push({
      itemId: id,
      imageUrl,
      tryonImageUrl,
      hasPhoto,
      owner,
      price: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : 0,
      details: typeof raw.details === "string" ? raw.details.trim() : "",
      visualTags,
      queueCount: Array.isArray(raw.queue) ? raw.queue.length : 0,
      imageUpdatedAt: Number.isFinite(updatedNum) && updatedNum > 0 ? updatedNum : 0,
      feedback: fb,
      isFlagged,
      isDuplicate,
    });
  }

  return { items, stats };
}

/**
 * Filters gallery items by status chip and free-text query (#number, owner, size, note, reason).
 *
 * @param {Array<Record<string, any>>} items
 * @param {{ filter?: string, query?: string }} options
 */
export function filterPhotoGalleryItems(items, { filter = "all", query = "", visualTag = "" } = {}) {
  if (!Array.isArray(items)) return [];
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  const numOnly = q.replace(/^#/, "");
  const activeTag = typeof visualTag === "string" ? visualTag.trim() : "";

  return items.filter((item) => {
    if (filter === "with_photo" && !item.hasPhoto) return false;
    if (filter === "missing" && item.hasPhoto) return false;
    if (filter === "flagged" && !item.isFlagged) return false;
    if (filter === "duplicate" && !item.isDuplicate) return false;
    if (filter === "clean" && (!item.hasPhoto || item.isFlagged)) return false;
    if (filter === "vacant" && Boolean(item.owner)) return false;

    if (activeTag) {
      const tags = Array.isArray(item.visualTags) ? item.visualTags : [];
      const hasTag =
        tags.includes(activeTag) ||
        (activeTag === "ฉลุ" && tags.includes("ลายลูกไม้")) ||
        (activeTag === "ลายลูกไม้" && tags.includes("ฉลุ")) ||
        Boolean(item.details && item.details.includes(activeTag));
      if (!hasTag) return false;
    }

    if (!q) return true;
    const idStr = String(item.itemId);
    const isHashNumQuery = /^#\d+$/.test(q);
    if (isHashNumQuery) {
      if (idStr === numOnly) return true;
      if (item.feedback?.duplicateOf && String(item.feedback.duplicateOf) === numOnly) return true;
      return false;
    }

    if (matchesGalleryVisualSearch(item, q)) return true;

    const fb = item.feedback;
    if (fb) {
      if (fb.note && fb.note.toLowerCase().includes(q)) return true;
      if (fb.duplicateOf && (String(fb.duplicateOf) === numOnly || `#${fb.duplicateOf}` === q)) {
        return true;
      }
      if (Array.isArray(fb.reasons)) {
        for (const code of fb.reasons) {
          const meta = getCaptureFeedbackReasonMeta(code);
          if (code.includes(q) || meta.label.toLowerCase().includes(q)) return true;
        }
      }
    }
    return false;
  });
}

/**
 * Builds a clean copy-ready Thai report summarizing all flagged/duplicate photos in a session.
 *
 * @param {{ videoId?: string, title?: string, dateLabel?: string, items?: Array<Record<string, any>> }} input
 * @returns {string}
 */
export function formatCaptureFeedbackReport({ videoId = "", title = "", dateLabel = "", items = [] } = {}) {
  const flagged = (Array.isArray(items) ? items : []).filter((it) => it?.isFlagged);
  const headerParts = ["📋 สรุปแจ้งรูปสินค้าเพี้ยน/ซ้ำ"];
  if (dateLabel) headerParts.push(`(${dateLabel})`);
  if (videoId) headerParts.push(`[${videoId}]`);

  const lines = [headerParts.join(" ")];
  if (title) lines.push(`ไลฟ์: ${title}`);

  if (flagged.length === 0) {
    lines.push("✅ ยังไม่มีรายการที่แจ้งปัญหา");
    return lines.join("\n");
  }

  lines.push(`พบแจ้งปัญหาทั้งหมด ${flagged.length} รายการ:`);
  for (const item of flagged) {
    const fb = item.feedback || {};
    const reasonText = (fb.reasons || [])
      .map((code) => {
        const meta = getCaptureFeedbackReasonMeta(code);
        if (code === "duplicate" && fb.duplicateOf) {
          return `${meta.icon} ${meta.label}กับ #${fb.duplicateOf}`;
        }
        return `${meta.icon} ${meta.label}`;
      })
      .join(", ");
    const extra = fb.note ? ` — "${fb.note}"` : "";
    lines.push(`• #${item.itemId}: ${reasonText}${extra}`);
  }
  return lines.join("\n");
}

/**
 * Race-free per-item countdown controller for ProductPhotoToast.
 *
 * Guarantees that whichever timer fires first when the deadline elapses
 * (`setTimeout`, `setInterval` tick, or a visibility/clock catch-up check),
 * timers are cleared AND `onExpire(itemId)` is invoked exactly once —
 * preventing toasts from ever freezing at "1วิ".
 *
 * @param {{
 *   onTick?: (itemId: number, remainingMs: number) => void,
 *   onExpire?: (itemId: number) => void,
 *   isPaused?: (itemId: number) => boolean,
 *   tickMs?: number,
 *   now?: () => number,
 * }} options
 */
export function createPhotoToastCountdown({
  onTick,
  onExpire,
  isPaused = () => false,
  tickMs = 250,
  now = () => Date.now(),
} = {}) {
  /** @type {Map<number, { baseMs: number, startedAt: number, closeTimer: any, tickTimer: any }>} */
  const handles = new Map();

  function clear(itemId) {
    const h = handles.get(itemId);
    if (!h) return;
    if (h.closeTimer !== null) {
      clearTimeout(h.closeTimer);
      h.closeTimer = null;
    }
    if (h.tickTimer !== null) {
      clearInterval(h.tickTimer);
      h.tickTimer = null;
    }
    handles.delete(itemId);
  }

  function clearAll() {
    for (const itemId of Array.from(handles.keys())) {
      clear(itemId);
    }
  }

  function expire(itemId) {
    clear(itemId);
    onExpire?.(itemId);
  }

  function pause(itemId) {
    const h = handles.get(itemId);
    if (!h) return null;
    const elapsed = Math.max(0, now() - h.startedAt);
    const left = Math.max(0, h.baseMs - elapsed);
    clear(itemId);
    onTick?.(itemId, left);
    return left;
  }

  function start(itemId, durationMs) {
    clear(itemId);
    const safeMs = Math.max(0, Number(durationMs) || 0);
    onTick?.(itemId, safeMs);

    if (isPaused(itemId)) {
      return;
    }
    if (safeMs <= 0) {
      expire(itemId);
      return;
    }

    const h = {
      baseMs: safeMs,
      startedAt: now(),
      closeTimer: null,
      tickTimer: null,
    };
    handles.set(itemId, h);

    h.closeTimer = setTimeout(() => {
      if (handles.get(itemId) !== h) return;
      if (isPaused(itemId)) {
        pause(itemId);
        return;
      }
      expire(itemId);
    }, safeMs);

    h.tickTimer = setInterval(() => {
      if (handles.get(itemId) !== h) return;
      if (isPaused(itemId)) {
        pause(itemId);
        return;
      }
      const elapsed = Math.max(0, now() - h.startedAt);
      const left = Math.max(0, h.baseMs - elapsed);
      onTick?.(itemId, left);
      if (left <= 0) {
        expire(itemId);
      }
    }, tickMs);
  }

  function syncActive() {
    for (const [itemId, h] of Array.from(handles.entries())) {
      if (handles.get(itemId) !== h) continue;
      if (isPaused(itemId)) {
        pause(itemId);
        continue;
      }
      const elapsed = Math.max(0, now() - h.startedAt);
      const left = Math.max(0, h.baseMs - elapsed);
      onTick?.(itemId, left);
      if (left <= 0) {
        expire(itemId);
      }
    }
  }

  return {
    start,
    pause,
    clear,
    clearAll,
    syncActive,
    hasActive: (itemId) => handles.has(itemId),
  };
}

const THAI_MONTH_MAP_FOR_FILENAME = Object.freeze({
  มค: 1,
  มกราคม: 1,
  กพ: 2,
  กุมภาพันธ์: 2,
  มีค: 3,
  มีนาคม: 3,
  เมย: 4,
  เมษายน: 4,
  พค: 5,
  พฤษภาคม: 5,
  มิย: 6,
  มิถุนายน: 6,
  กค: 7,
  กรกฎาคม: 7,
  สค: 8,
  สิงหาคม: 8,
  กย: 9,
  กันยายน: 9,
  ตค: 10,
  ตุลาคม: 10,
  พย: 11,
  พฤศจิกายน: 11,
  ธค: 12,
  ธันวาคม: 12,
});

function toTwoDigitThaiBeYear(rawYear) {
  const y = Number(rawYear);
  if (!Number.isFinite(y) || y <= 0) return "";
  let beYear;
  if (y >= 2400) beYear = Math.trunc(y);
  else if (y >= 1900) beYear = Math.trunc(y) + 543;
  else if (y >= 40 && y < 100) beYear = 2500 + Math.trunc(y);
  else beYear = 2000 + Math.trunc(y) + 543;
  return String(beYear % 100).padStart(2, "0");
}

/**
 * Formats a Thai date label, livestream title, ISO date, or timestamp into `DD-MM-YY` (BE)
 * for product download filenames (e.g. "24 ธ.ค. 69" -> "24-12-69").
 *
 * @param {string|number|Date|null|undefined} input
 * @param {Date} [fallbackDate]
 * @returns {string}
 */
export function formatProductDateSlug(input, fallbackDate = null) {
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    const dd = String(input.getDate()).padStart(2, "0");
    const mm = String(input.getMonth() + 1).padStart(2, "0");
    const yy = String((input.getFullYear() + 543) % 100).padStart(2, "0");
    return `${dd}-${mm}-${yy}`;
  }

  if (typeof input === "number" && Number.isFinite(input) && input > 0) {
    const d = new Date(input);
    if (!Number.isNaN(d.getTime())) {
      return formatProductDateSlug(d);
    }
  }

  if (typeof input === "string" && input.trim()) {
    const str = input.trim();

    // 1) Thai date inside label or live title: "24 ธ.ค. 69", "24 ธันวาคม 2569", "🔴ไลฟ์สด 24 ธันวาคม 69 ..."
    const thaiMatch = str.match(
      /(\d{1,2})\s*(ม\.?ค\.?|มกราคม|ก\.?พ\.?|กุมภาพันธ์|มี\.?ค\.?|มีนาคม|เม\.?ย\.?|เมษายน|พ\.?ค\.?|พฤษภาคม|มิ\.?ย\.?|มิถุนายน|ก\.?ค\.?|กรกฎาคม|ส\.?ค\.?|สิงหาคม|ก\.?ย\.?|กันยายน|ต\.?ค\.?|ตุลาคม|พ\.?ย\.?|พฤศจิกายน|ธ\.?ค\.?|ธันวาคม)\s*(\d{2,4})/
    );
    if (thaiMatch) {
      const day = Number(thaiMatch[1]);
      const monthKey = thaiMatch[2].replace(/\./g, "");
      const month = THAI_MONTH_MAP_FOR_FILENAME[monthKey];
      const yy = toTwoDigitThaiBeYear(thaiMatch[3]);
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && yy) {
        return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${yy}`;
      }
    }

    // 2) ISO date: "2026-12-24"
    const isoMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const yy = toTwoDigitThaiBeYear(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && yy) {
        return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${yy}`;
      }
    }

    // 3) Numeric DD/MM/YY(YY) or DD-MM-YY(YY): "24/12/69", "24-12-2569"
    const dmyMatch = str.match(/(?:^|\D)(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\D|$)/);
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const month = Number(dmyMatch[2]);
      const yy = toTwoDigitThaiBeYear(dmyMatch[3]);
      if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && yy) {
        return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${yy}`;
      }
    }
  }

  if (fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime())) {
    return formatProductDateSlug(fallbackDate);
  }
  return "";
}

/**
 * Builds a clean `.jpg` download filename for a product image card:
 * `manowzab_<DD-MM-YY>_<itemId>[_tryon].jpg` (e.g. `manowzab_24-12-69_22.jpg`).
 *
 * @param {number|string} itemId
 * @param {{ isTryon?: boolean, prefix?: string, dateLabel?: string, sessionTitle?: string, timestamp?: number|Date|null, fallbackNow?: Date }} [options]
 * @returns {string}
 */
export function buildProductJpgFilename(
  itemId,
  {
    isTryon = false,
    prefix = "manowzab",
    dateLabel = "",
    sessionTitle = "",
    timestamp = null,
    fallbackNow = new Date(),
  } = {}
) {
  const safePrefix = String(prefix || "manowzab")
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "_") || "manowzab";
  const num = parseInt(itemId, 10);
  const safeId = Number.isFinite(num) && num > 0
    ? String(num)
    : String(itemId || "photo").trim().replace(/[^A-Za-z0-9_-]+/g, "_") || "photo";

  const dateSlug =
    formatProductDateSlug(dateLabel) ||
    formatProductDateSlug(sessionTitle) ||
    formatProductDateSlug(timestamp) ||
    formatProductDateSlug(fallbackNow);

  const datePart = dateSlug ? `_${dateSlug}` : "";
  return `${safePrefix}${datePart}_${safeId}${isTryon ? "_tryon" : ""}.jpg`;
}

/**
 * Draws an image Blob (e.g. WebP/PNG) onto a white-backed canvas and encodes as JPEG (`image/jpeg`).
 * @param {Blob} blob
 * @param {number} [quality=0.92]
 * @returns {Promise<Blob>}
 */
async function convertBlobToJpegBlob(blob, quality = 0.92) {
  if (blob?.type === "image/jpeg") return blob;
  const clampedQuality = Math.min(1, Math.max(0.5, Number(quality) || 0.92));

  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(blob);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width || 600;
      canvas.height = bmp.height || 800;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bmp, 0, 0);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (out) => (out ? resolve(out) : reject(new Error("JPEG encode failed"))),
          "image/jpeg",
          clampedQuality
        );
      });
    } finally {
      if (typeof bmp.close === "function") bmp.close();
    }
  }

  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 600;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          reject(new Error("Canvas 2D context unavailable"));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          (out) => {
            URL.revokeObjectURL(objUrl);
            if (out) resolve(out);
            else reject(new Error("JPEG encode failed"));
          },
          "image/jpeg",
          clampedQuality
        );
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objUrl);
      reject(err);
    };
    img.src = objUrl;
  });
}

/**
 * Fetches a Cloudflare R2 HTTPS product image (usually `.webp`), converts it client-side
 * to a standard `.jpg` (`image/jpeg`), and triggers an immediate file download.
 * Falls back cleanly to opening the safe URL in a new tab if CORS/canvas is unavailable.
 *
 * @param {string} rawUrl
 * @param {{ itemId?: number|string, isTryon?: boolean, filename?: string, quality?: number }} [options]
 * @returns {Promise<{ ok: boolean, filename: string, fallback?: boolean, error?: string }>}
 */
export async function downloadProductImageAsJpg(
  rawUrl,
  {
    itemId = "photo",
    isTryon = false,
    dateLabel = "",
    sessionTitle = "",
    timestamp = null,
    filename = "",
    quality = 0.92,
  } = {}
) {
  const safeUrl = getSafeProductImageUrl(rawUrl);
  const rawName = typeof filename === "string" && filename.trim()
    ? filename.trim()
    : buildProductJpgFilename(itemId, { isTryon, dateLabel, sessionTitle, timestamp });
  const finalFilename = /\.jpe?g$/i.test(rawName)
    ? rawName.replace(/\.jpeg$/i, ".jpg")
    : `${rawName.replace(/\.[a-z0-9]+$/i, "")}.jpg`;

  if (!safeUrl) {
    return { ok: false, filename: finalFilename, error: "invalid_url" };
  }

  try {
    const resp = await fetch(safeUrl, { mode: "cors" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const srcBlob = await resp.blob();
    const jpgBlob = await convertBlobToJpegBlob(srcBlob, quality);

    const downloadUrl = URL.createObjectURL(jpgBlob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = finalFilename;
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      try {
        URL.revokeObjectURL(downloadUrl);
      } catch {
        // Ignore revoke errors
      }
    }, 2500);

    return { ok: true, filename: finalFilename };
  } catch (err) {
    try {
      if (typeof window !== "undefined" && typeof window.open === "function") {
        window.open(safeUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      // Ignore popup blocker
    }
    return {
      ok: false,
      filename: finalFilename,
      fallback: true,
      error: err instanceof Error ? err.message : String(err || "download_failed"),
    };
  }
}
