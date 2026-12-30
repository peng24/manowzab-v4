const YOUTUBE_URL_ID_REGEX =
  /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/|shorts\/)([^#&?/\s]{11}).*/;

const FIREBASE_ILLEGAL_KEY_REGEX = /[.#$[\]/]/;

const THAI_SHORT_MONTHS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

/**
 * Extracts a clean YouTube Video ID from full URLs or trims a custom board ID.
 * Returns "" when empty or containing Firebase-illegal key characters.
 */
export function sanitizeManualVideoId(input) {
  if (!input) return "";
  const trimmed = String(input).trim();
  if (!trimmed) return "";

  const match = trimmed.match(YOUTUBE_URL_ID_REGEX);
  const candidate = match && match[2].length === 11 ? match[2] : trimmed;
  if (!candidate || FIREBASE_ILLEGAL_KEY_REGEX.test(candidate)) {
    return "";
  }
  return candidate;
}

/**
 * Generates a readable Thai live session title for Manual Board Mode.
 * Example: "ไลฟ์สด 30 ธ.ค. 69 (โหมดสำรอง)"
 */
export function buildDefaultManualLiveTitle(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const day = d.getDate();
  const month = THAI_SHORT_MONTHS[d.getMonth()] || "";
  const beShortYear = String((d.getFullYear() + 543) % 100).padStart(2, "0");
  return `ไลฟ์สด ${day} ${month} ${beShortYear} (โหมดสำรอง)`;
}

/**
 * Builds a non-destructive Firebase patch for `history/{videoId}` that preserves
 * any existing title, timestamp, or totalSales if re-opening an active board.
 */
export function buildManualHistoryPatch(
  existingHistory = null,
  { title = "", stockSize = 50, nowMs = Date.now() } = {},
) {
  const existing = existingHistory && typeof existingHistory === "object" ? existingHistory : {};
  const patch = {};

  if (!existing.title) {
    patch.title = title || buildDefaultManualLiveTitle(new Date(nowMs));
  }
  if (!existing.timestamp) {
    patch.timestamp = nowMs;
  }
  if (existing.stockSize === undefined || existing.stockSize === null) {
    patch.stockSize = Math.max(1, Number(stockSize) || 50);
  }
  if (existing.totalSales === undefined || existing.totalSales === null) {
    patch.totalSales = 0;
  }
  return patch;
}

/**
 * Constructs a YouTube-compatible Admin chat item from a quick command typed
 * directly into ChatPanel so useChatProcessor runs all booking/cancel/shipping
 * regex rules, stock transactions, Firebase chat sync, and TTS cleanly.
 */
export function buildAdminCommandChatItem(rawText, { id = null, nowMs = Date.now() } = {}) {
  const text = String(rawText || "").trim();
  if (!text) return null;
  const safeId = id || `manual_adm_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    id: safeId,
    snippet: {
      displayMessage: text,
      publishedAt: new Date(nowMs).toISOString(),
    },
    authorDetails: {
      channelId: "UC_ADMIN_MANUAL",
      displayName: "แอดมิน (คีย์ด่วน)",
      profileImageUrl: "",
      isChatOwner: true,
      isChatModerator: true,
    },
  };
}
