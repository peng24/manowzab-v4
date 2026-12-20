import { parseISODateLocal, parseDDMMYYYYToISO } from "./thaiDateUtils.js";

export const THAI_MONTHS_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

/**
 * Extract Thailand (Asia/Bangkok) calendar date parts safely.
 * Falls back to local Date parts if the host WebView lacks IANA timezone support.
 */
export function getCalendarPartsInTimeZone(date = new Date(), timeZone = "Asia/Bangkok") {
  const target = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const parts = formatter.formatToParts(target);
    const year = Number(parts.find((p) => p.type === "year")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);
    if (Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12) {
      return { year, month, day };
    }
  } catch {
    // Fallback for restricted Android WebView ICU builds
  }
  return {
    year: target.getFullYear(),
    month: target.getMonth() + 1,
    day: target.getDate(),
  };
}

/**
 * Format a Date into Thai full Buddhist Era string, e.g. "20 ธันวาคม 2569".
 */
export function formatThaiBannerDate(date = new Date(), timeZone = "Asia/Bangkok") {
  const { year, month, day } = getCalendarPartsInTimeZone(date, timeZone);
  const monthName = THAI_MONTHS_FULL[month - 1] || "";
  const beYear = year + 543;
  return `${day} ${monthName} ${beYear}`;
}

/**
 * Format a local Date object directly into Thai full Buddhist Era string without timezone shifting.
 */
function formatLocalDateObjectThaiBE(d) {
  const monthName = THAI_MONTHS_FULL[d.getMonth()] || "";
  return `${d.getDate()} ${monthName} ${d.getFullYear() + 543}`;
}

/**
 * Resolve the banner date display text.
 * - Default (no queryDate): today's date in Asia/Bangkok in Thai BE format.
 * - Supports ISO ("2026-12-25"), Thai/CE slash ("25/12/69", "25/12/2569", "25/12/2026"),
 *   or custom Thai text override (trimmed, max 40 chars).
 */
export function resolveBannerDateLabel(queryDate, now = new Date(), timeZone = "Asia/Bangkok") {
  if (typeof queryDate !== "string" || !queryDate.trim()) {
    return formatThaiBannerDate(now, timeZone);
  }

  const raw = queryDate.trim();

  const isoParsed = parseISODateLocal(raw);
  if (isoParsed) {
    return formatLocalDateObjectThaiBE(isoParsed);
  }

  const slashIso = parseDDMMYYYYToISO(raw);
  if (slashIso) {
    const slashParsed = parseISODateLocal(slashIso);
    if (slashParsed) {
      return formatLocalDateObjectThaiBE(slashParsed);
    }
  }

  return raw.replace(/[\r\n\t]+/g, " ").slice(0, 40);
}

/**
 * Compute proportional fit scale for a fixed-aspect broadcast overlay canvas
 * inside any CameraFi Live / OBS WebView viewport size.
 */
export function computeOverlayScale(viewportW, viewportH, canvasW, canvasH, padding = 20) {
  if (!Number.isFinite(viewportW) || !Number.isFinite(viewportH) || viewportW <= 0 || viewportH <= 0) {
    return 1;
  }
  if (!Number.isFinite(canvasW) || !Number.isFinite(canvasH) || canvasW <= 0 || canvasH <= 0) {
    return 1;
  }
  const availW = Math.max(80, viewportW - padding * 2);
  const availH = Math.max(40, viewportH - padding * 2);
  const scale = Math.min(availW / canvasW, availH / canvasH);
  return Math.max(0.2, Math.min(scale, 3));
}
