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
