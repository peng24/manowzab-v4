/**
 * Pure helper utilities for Manowzab PWA App Update System.
 * Keeps version comparison, changelog summary extraction, and update copy
 * deterministic and unit-testable without DOM or Service Worker globals.
 */

export function normalizeVersion(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().replace(/^[vV]/, "");
}

/**
 * Compare two semver-like strings (e.g. "5.14.8" vs "5.14.7").
 * Returns 1 if a > b, -1 if a < b, 0 if equal or unparseable.
 */
export function compareSemver(a, b) {
  const normA = normalizeVersion(a);
  const normB = normalizeVersion(b);
  if (!normA || !normB) return 0;

  const partsA = normA.split("-")[0].split(".").map((n) => Number.parseInt(n, 10));
  const partsB = normB.split("-")[0].split(".").map((n) => Number.parseInt(n, 10));

  if (partsA.some((n) => !Number.isFinite(n)) || partsB.some((n) => !Number.isFinite(n))) {
    return 0;
  }

  const maxLen = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < maxLen; i += 1) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

export function isNewerVersion(remoteVersion, currentVersion) {
  return compareSemver(remoteVersion, currentVersion) > 0;
}

/**
 * Strip inline markdown (**bold**, `code`, links) and trim to a clean one-line summary.
 */
export function cleanChangelogLine(text, maxLen = 110) {
  if (typeof text !== "string") return "";
  const cleaned = text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s*\([^)]*\.(?:js|vue|py|css)[^)]*\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Extract the best single-line highlight from a changelog entry.
 */
export function extractChangelogHeadline(entry, maxLen = 110) {
  if (!entry || typeof entry !== "object") return "";
  const changes = entry.changes || {};
  const priorityBuckets = ["added", "improved", "fixed", "removed"];
  for (const key of priorityBuckets) {
    const list = changes[key];
    if (Array.isArray(list) && list.length > 0 && typeof list[0] === "string") {
      const headline = cleanChangelogLine(list[0], maxLen);
      if (headline) return headline;
    }
  }
  return "";
}

/**
 * Build cache-busted URL for version.json respecting Vite's BASE_URL (/ or /manowzab-v4/).
 */
export function buildVersionJsonUrl(baseUrl = "/", cacheBust = Date.now()) {
  const safeBase = typeof baseUrl === "string" && baseUrl.trim() ? baseUrl.trim() : "/";
  const normalizedBase = safeBase.endsWith("/") ? safeBase : `${safeBase}/`;
  return `${normalizedBase}version.json?t=${encodeURIComponent(String(cacheBust))}`;
}

/**
 * Parse and validate remote version.json payload against current app version.
 */
export function parseRemoteVersionMeta(payload, currentVersion) {
  if (!payload || typeof payload !== "object") return null;
  const version = normalizeVersion(payload.version);
  if (!version) return null;

  const date = typeof payload.date === "string" ? payload.date.trim() : "";
  const summary =
    typeof payload.summary === "string" ? cleanChangelogLine(payload.summary, 110) : "";

  return {
    version,
    date,
    summary,
    isNewer: isNewerVersion(version, currentVersion),
  };
}

/**
 * Build user-facing Thai labels for the UpdatePrompt bar and Header pill.
 */
export function formatUpdateBannerCopy({
  currentVersion = "",
  remoteMeta = null,
  isConnected = false,
  isUpdating = false,
} = {}) {
  const curNorm = normalizeVersion(currentVersion);
  const nextNorm = normalizeVersion(remoteMeta?.version || "");
  const hasDistinctNext = Boolean(nextNorm && nextNorm !== curNorm);

  const versionTag = hasDistinctNext
    ? curNorm
      ? `v${curNorm} → v${nextNorm}`
      : `v${nextNorm}`
    : "เวอร์ชันใหม่";

  const pillLabel = hasDistinctNext ? `อัปเดต v${nextNorm}` : "มีอัปเดต";

  const title = isUpdating ? "กำลังติดตั้งเวอร์ชันใหม่..." : "มีเวอร์ชันใหม่พร้อมใช้งาน";
  const buttonLabel = isUpdating ? "กำลังอัปเดต..." : "อัปเดตเลย";
  const liveNotice = isConnected ? "กำลังไลฟ์อยู่ • อัปเดตหลังจบไลฟ์ได้" : "";

  return {
    title,
    versionTag,
    pillLabel,
    buttonLabel,
    liveNotice,
    summary: remoteMeta?.summary || "",
  };
}
