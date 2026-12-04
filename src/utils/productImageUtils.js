/**
 * Safe Product Image URL & Metadata Preservation Helpers for Manowzab v4.
 *
 * Strictly enforces HTTPS-only external URLs (Cloudflare R2) — blocking Base64 data URIs,
 * mixed-content HTTP, and javascript: XSS URLs — and ensures image metadata is preserved
 * whenever a customer cancels or is cleared from a stock slot.
 */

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
