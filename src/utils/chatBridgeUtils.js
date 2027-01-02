export const BRIDGE_EXT_SOURCE = "manowzab-chat-bridge-ext";
export const BRIDGE_WEB_SOURCE = "manowzab-webapp";

function normalizePublishedIso(rawTs, fallbackNowMs = Date.now()) {
  if (typeof rawTs === "number" && Number.isFinite(rawTs) && rawTs > 0) {
    // Handle YouTube microsecond timestamps (16 digits) vs milliseconds (13 digits)
    const ms = rawTs > 1e14 ? Math.floor(rawTs / 1000) : rawTs;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof rawTs === "string" && rawTs.trim()) {
    const numeric = Number(rawTs.trim());
    if (Number.isFinite(numeric) && numeric > 0) {
      const ms = numeric > 1e14 ? Math.floor(numeric / 1000) : numeric;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
    const parsed = new Date(rawTs.trim());
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return new Date(fallbackNowMs).toISOString();
}

function sanitizeAvatarUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (s.startsWith("https://") || s.startsWith("http://")) return s;
  return "";
}

/**
 * Decides whether the web app should accept a chat message sent by the Chrome Extension Bridge.
 * Prevents duplicate ingestion when native YouTube Data API polling is actively running.
 */
export function shouldAcceptBridgeMessage({
  payload,
  currentVideoId = "",
  isYouTubeApiConnected = false,
  isAuthenticated = false,
} = {}) {
  if (!isAuthenticated) return { ok: false, reason: "unauthenticated" };
  const vid = String(currentVideoId || "").trim();
  if (!vid || vid === "demo") return { ok: false, reason: "no_active_board" };
  if (!payload || typeof payload !== "object") return { ok: false, reason: "invalid_payload" };
  const text = String(payload.text || "").trim();
  if (!text) return { ok: false, reason: "empty_text" };

  // When official YouTube API polling is running, skip auto-relay to prevent double-ingestion
  // (manual click-to-send still works if Admin explicitly clicks a row).
  if (isYouTubeApiConnected && payload.mode === "auto") {
    return { ok: false, reason: "youtube_api_active" };
  }
  return { ok: true, reason: "ok" };
}

/**
 * Converts a Chrome Extension Live Chat Bridge payload into the exact YouTube Live Chat API
 * item structure consumed by useChatProcessor().processMessage().
 */
export function normalizeBridgeChatPayload(payload, { nowMs = Date.now() } = {}) {
  if (!payload || typeof payload !== "object") return null;
  const text = String(payload.text || "").trim();
  if (!text) return null;

  const authorName = String(payload.authorName || "").trim() || "ลูกค้า YouTube";
  const rawChannelId = String(payload.channelId || "").trim();
  const channelId = rawChannelId.startsWith("UC")
    ? rawChannelId
    : authorName.startsWith("@")
      ? authorName
      : rawChannelId || authorName;

  const rawId = String(payload.id || "").trim();
  const safeId = rawId || `bridge_${nowMs}_${Math.random().toString(36).slice(2, 8)}`;
  const publishedAt = normalizePublishedIso(payload.publishedAt, nowMs);
  const avatar = sanitizeAvatarUrl(payload.avatar);

  const messageRuns = Array.isArray(payload.runs)
    ? payload.runs
        .filter((r) => r && (typeof r.text === "string" || r.emoji))
        .slice(0, 60)
    : undefined;

  const snippet = {
    displayMessage: text,
    publishedAt,
    textMessageDetails: { messageText: text },
  };
  if (messageRuns && messageRuns.length > 0) {
    snippet.messageRuns = messageRuns;
  }

  return {
    id: safeId,
    snippet,
    authorDetails: {
      channelId,
      displayName: authorName,
      profileImageUrl: avatar,
      isChatOwner: payload.isChatOwner === true,
      isChatModerator: payload.isChatModerator === true,
    },
  };
}

const YT_ELEVEN_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const GENERIC_TITLES = new Set(["youtube", "youtube studio", "รอกระแสข้อมูล..."]);

/**
 * Parses Thai/English viewer count text (e.g. "กำลังดูอยู่ 92 คน", "1,234 watching now",
 * "1.5K watching", "1.2 พัน คนกำลังดู") into a non-negative integer. Returns null if unparseable.
 */
export function parseViewerCountText(raw) {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  const text = String(raw || "").trim();
  if (!text) return null;

  const match = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|m|พัน|หมื่น|แสน|ล้าน)?/i);
  if (!match) return null;
  const num = parseFloat(match[1].replace(/,/g, ""));
  if (!Number.isFinite(num) || num < 0) return null;

  const unit = (match[2] || "").toLowerCase();
  const multipliers = {
    k: 1000,
    พัน: 1000,
    หมื่น: 10000,
    แสน: 100000,
    m: 1000000,
    ล้าน: 1000000,
  };
  const mult = multipliers[unit] || 1;
  return Math.round(num * mult);
}

/**
 * Validates incoming YouTube DOM live metadata (title + concurrent viewers).
 * Strictly defers to official YouTube API whenever `isYouTubeApiConnected === true`.
 */
export function shouldAcceptBridgeMeta({
  payload,
  currentVideoId = "",
  isYouTubeApiConnected = false,
  isAuthenticated = false,
} = {}) {
  if (!isAuthenticated) return { ok: false, reason: "unauthenticated" };
  // Keep official YouTube API as primary whenever connected!
  if (isYouTubeApiConnected) return { ok: false, reason: "youtube_api_active" };

  const boardId = String(currentVideoId || "").trim();
  if (!boardId || boardId === "demo") return { ok: false, reason: "no_active_board" };
  if (!payload || typeof payload !== "object") return { ok: false, reason: "invalid_payload" };

  const metaVid = String(payload.videoId || "").trim();
  if (YT_ELEVEN_ID_REGEX.test(metaVid) && YT_ELEVEN_ID_REGEX.test(boardId) && metaVid !== boardId) {
    return { ok: false, reason: "video_id_mismatch" };
  }
  return { ok: true, reason: "ok" };
}

/**
 * Decides if a real YouTube title from Extension DOM should replace the current board title.
 * Replaces auto-generated fallback titles (e.g. "... (โหมดสำรอง)") without clobbering custom titles.
 */
export function shouldApplyBridgeLiveTitle(currentTitle, incomingTitle, currentVideoId = "") {
  const next = String(incomingTitle || "").trim();
  if (!next || GENERIC_TITLES.has(next.toLowerCase())) return false;
  const cur = String(currentTitle || "").trim();
  if (!cur || cur === currentVideoId || GENERIC_TITLES.has(cur.toLowerCase())) return true;
  if (cur.includes("(โหมดสำรอง)")) return true;
  return false;
}
