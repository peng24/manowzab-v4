/**
 * Pure helpers for parsing, merging, and formatting YouTube Live viewer statistics.
 */

function toSafeNonNegInt(val) {
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Extracts live/replay viewer numbers from a YouTube Data API v3 videos.list item.
 * @param {object|null|undefined} item - YouTube video resource (snippet, liveStreamingDetails, statistics)
 * @returns {{ concurrent: number, totalViews: number, isLive: boolean, isEnded: boolean }}
 */
export function parseYouTubeViewerData(item) {
  if (!item || typeof item !== "object") {
    return { concurrent: 0, totalViews: 0, isLive: false, isEnded: false };
  }
  const details = item.liveStreamingDetails || {};
  const stats = item.statistics || {};

  const isEnded = Boolean(details.actualEndTime);
  const hasConcurrent =
    details.concurrentViewers !== undefined &&
    details.concurrentViewers !== null &&
    details.concurrentViewers !== "";
  const concurrent = !isEnded && hasConcurrent ? toSafeNonNegInt(details.concurrentViewers) : 0;
  const totalViews = toSafeNonNegInt(stats.viewCount);
  const isLive = !isEnded && Boolean(details.activeLiveChatId || hasConcurrent);

  return {
    concurrent,
    totalViews,
    isLive,
    isEnded,
  };
}

/**
 * Merges incoming viewer stats with existing state for the same videoId.
 * Always preserves the highest peak viewer count and total view count seen so far.
 */
export function mergeViewerStats(current = {}, incoming = {}) {
  const curConcurrent = toSafeNonNegInt(current.concurrent);
  const curPeak = toSafeNonNegInt(current.peak);
  const curTotal = toSafeNonNegInt(current.totalViews);

  const hasIncomingConcurrent =
    incoming.concurrent !== undefined && incoming.concurrent !== null;
  const nextConcurrent = hasIncomingConcurrent
    ? toSafeNonNegInt(incoming.concurrent)
    : curConcurrent;

  const incPeak = toSafeNonNegInt(incoming.peak);
  const incTotal = toSafeNonNegInt(incoming.totalViews);

  const nextPeak = Math.max(curPeak, incPeak, nextConcurrent);
  const nextTotal = Math.max(curTotal, incTotal);

  return {
    concurrent: nextConcurrent,
    peak: nextPeak,
    totalViews: nextTotal,
  };
}

/**
 * Formats viewer badge UI data for Header.vue across live, replay/finished, and idle states.
 */
export function formatViewerBadgeDisplay({
  isConnected = false,
  isLiveFinished = false,
  viewerCount = 0,
  peakViewerCount = 0,
  totalViewCount = 0,
  hasActiveVideo = false,
} = {}) {
  const live = toSafeNonNegInt(viewerCount);
  const peak = Math.max(toSafeNonNegInt(peakViewerCount), live);
  const total = toSafeNonNegInt(totalViewCount);

  // Active live state (connected or live viewer count actively streaming while not finished)
  if ((isConnected && !isLiveFinished) || (!isLiveFinished && live > 0)) {
    const showPeak = peak > live && peak > 0;
    const tooltipParts = [`กำลังดูสดตอนนี้: ${live.toLocaleString()} คน`];
    if (peak > 0) tooltipParts.push(`สูงสุดในไลฟ์นี้: ${peak.toLocaleString()} คน`);
    if (total > 0) tooltipParts.push(`ยอดรับชมรวม: ${total.toLocaleString()} ครั้ง`);

    return {
      mode: "live",
      primaryLabel: "คนดู",
      primaryValue: live.toLocaleString(),
      secondaryLabel: showPeak ? "สูงสุด" : "",
      secondaryValue: showPeak ? peak.toLocaleString() : "",
      tooltip: tooltipParts.join(" · "),
    };
  }

  // Finished live or loaded replay video with recorded stats
  if (hasActiveVideo && (peak > 0 || total > 0)) {
    const tooltipParts = [];
    if (peak > 0) tooltipParts.push(`คนดูพร้อมกันสูงสุดตอนไลฟ์: ${peak.toLocaleString()} คน`);
    if (total > 0) tooltipParts.push(`ยอดรับชมรวมบน YouTube: ${total.toLocaleString()} ครั้ง`);

    if (peak > 0 && total > 0) {
      return {
        mode: "replay",
        primaryLabel: "สูงสุด",
        primaryValue: peak.toLocaleString(),
        secondaryLabel: "ยอดดู",
        secondaryValue: total.toLocaleString(),
        tooltip: tooltipParts.join(" · "),
      };
    }

    if (peak > 0) {
      return {
        mode: "replay",
        primaryLabel: "สูงสุด",
        primaryValue: peak.toLocaleString(),
        secondaryLabel: "",
        secondaryValue: "",
        tooltip: tooltipParts.join(" · "),
      };
    }

    return {
      mode: "replay",
      primaryLabel: "ยอดดู",
      primaryValue: total.toLocaleString(),
      secondaryLabel: "",
      secondaryValue: "",
      tooltip: tooltipParts.join(" · "),
    };
  }

  // Idle / waiting for data
  return {
    mode: "idle",
    primaryLabel: "",
    primaryValue: "—",
    secondaryLabel: "",
    secondaryValue: "",
    tooltip: hasActiveVideo
      ? "ยังไม่มีข้อมูลจำนวนผู้ชมของไลฟ์นี้"
      : "รอเชื่อมต่อไลฟ์สด YouTube",
  };
}
