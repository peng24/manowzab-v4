export const YOUTUBE_QUOTA_DAILY_LIMIT = 10_000;
export const YOUTUBE_QUOTA_WARN_RATIO = 0.7;
export const YOUTUBE_QUOTA_DANGER_RATIO = 0.9;
export const YOUTUBE_EST_UNITS_PER_MIN = 50; // ~6.5s chat poll (~46 u/min) + viewer/sub (~1.5 u/min)

export const YOUTUBE_API_COSTS = {
  liveChat: 5,
  videos: 1,
  channels: 1,
};

const PT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const THAI_DATE_FORMATTER = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  timeZone: "Asia/Bangkok",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const THAI_RESET_FORMATTER = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  timeZone: "Asia/Bangkok",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * YouTube Data API v3 daily quota resets at 00:00 US/Pacific Time
 * (America/Los_Angeles: 14:00 PDT or 15:00 PST in Thailand).
 */
export function getCurrentYoutubeQuotaDate(date = new Date()) {
  try {
    const parts = PT_DATE_FORMATTER.formatToParts(date);
    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    /* fallback below */
  }
  const pstDate = new Date(date.getTime() - 8 * 3600 * 1000);
  const year = pstDate.getUTCFullYear();
  const month = String(pstDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(pstDate.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getNextYoutubeResetTimestamp(date = new Date()) {
  const [y, m, d] = getCurrentYoutubeQuotaDate(date).split("-").map(Number);
  const nextDayUtc = new Date(Date.UTC(y, m - 1, d + 1));
  const ny = nextDayUtc.getUTCFullYear();
  const nm = nextDayUtc.getUTCMonth() + 1;
  const nd = nextDayUtc.getUTCDate();
  const targetDateKey = `${ny}-${String(nm).padStart(2, "0")}-${String(nd).padStart(2, "0")}`;

  // 00:00 PT is either 07:00 UTC (PDT) or 08:00 UTC (PST).
  const pdtCandidate = new Date(Date.UTC(ny, nm - 1, nd, 7, 0, 0));
  if (getCurrentYoutubeQuotaDate(pdtCandidate) === targetDateKey) {
    return pdtCandidate.getTime();
  }
  return Date.UTC(ny, nm - 1, nd, 8, 0, 0);
}

export function getNextYoutubeResetLabel(date = new Date()) {
  const ts = getNextYoutubeResetTimestamp(date);
  try {
    return `${THAI_RESET_FORMATTER.format(new Date(ts))} น. (เวลาไทย)`;
  } catch {
    return new Date(ts).toISOString();
  }
}

export function formatThaiQuotaDate(dateKey = "") {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey));
  if (!match) return String(dateKey);
  try {
    const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0));
    return THAI_DATE_FORMATTER.format(dt);
  } catch {
    return String(dateKey);
  }
}

export function normalizeYoutubeUsage(raw, currentDate = getCurrentYoutubeQuotaDate()) {
  if (!raw || typeof raw !== "object" || raw.date !== currentDate) {
    return {
      date: currentDate,
      used: 0,
      liveChatCalls: 0,
      videoCalls: 0,
      channelCalls: 0,
      updatedAt: 0,
    };
  }
  return {
    date: currentDate,
    used: Math.max(0, Math.round(Number(raw.used) || 0)),
    liveChatCalls: Math.max(0, Math.round(Number(raw.liveChatCalls) || 0)),
    videoCalls: Math.max(0, Math.round(Number(raw.videoCalls) || 0)),
    channelCalls: Math.max(0, Math.round(Number(raw.channelCalls) || 0)),
    updatedAt: Number(raw.updatedAt) || 0,
  };
}

export function getYoutubeQuotaStatus(rawUsage = null) {
  const usage = normalizeYoutubeUsage(rawUsage, rawUsage?.date || getCurrentYoutubeQuotaDate());
  const used = usage.used;
  const ratio = YOUTUBE_QUOTA_DAILY_LIMIT > 0 ? used / YOUTUBE_QUOTA_DAILY_LIMIT : 0;
  const percent = Math.min(100, Math.round(ratio * 1000) / 10);
  const isNearLimit = ratio >= YOUTUBE_QUOTA_DANGER_RATIO;
  const isWarning = !isNearLimit && ratio >= YOUTUBE_QUOTA_WARN_RATIO;
  const level = isNearLimit ? "danger" : isWarning ? "warn" : "ok";
  const remaining = Math.max(0, YOUTUBE_QUOTA_DAILY_LIMIT - used);
  const estimatedMinutesLeft = Math.floor(remaining / YOUTUBE_EST_UNITS_PER_MIN);

  return {
    date: usage.date,
    used,
    dailyLimit: YOUTUBE_QUOTA_DAILY_LIMIT,
    ratio,
    percent,
    level,
    isWarning,
    isNearLimit,
    remaining,
    estimatedMinutesLeft,
    liveChatCalls: usage.liveChatCalls,
    videoCalls: usage.videoCalls,
    channelCalls: usage.channelCalls,
  };
}

export function formatEstimatedLiveTime(minutes = 0) {
  const mins = Math.max(0, Math.floor(Number(minutes) || 0));
  if (mins <= 0) return "โควตาใกล้เต็ม";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `~${h} ชม. ${m} น.`;
  if (h > 0) return `~${h} ชม.`;
  return `~${m} น.`;
}
