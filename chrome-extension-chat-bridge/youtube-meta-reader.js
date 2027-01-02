/**
 * Runs on top-level YouTube Watch / Live / Studio tabs ONLY (`all_frames: false`).
 * Ultra-lightweight (ZERO MutationObserver, 10s gentle poll skipped when tab is hidden):
 * reads the real YouTube Live Title and Concurrent Viewer Count and relays them to
 * Manowzab Command Center whenever official YouTube API is NOT connected.
 */
(function () {
  if (window.__manowzabMetaReaderLoaded) return;
  window.__manowzabMetaReaderLoaded = true;

  const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
  const LIVE_VIEWER_KEYWORD_REGEX = /(กำลังดู|watching|ผู้ชมพร้อมกัน|คนดูพร้อมกัน|concurrent\s+viewers)/i;
  const STUDIO_METRIC_LABEL_REGEX = /(ผู้ชมพร้อมกัน|คนดูพร้อมกัน|กำลังดู|concurrent\s+viewers)/i;

  let lastSentSig = "";
  let lastSentAt = 0;
  let pollTimer = null;

  function isContextValid() {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

  function extractVideoIdFromLocation() {
    try {
      const url = new URL(window.location.href);
      const qv = url.searchParams.get("v");
      if (qv && YT_ID_REGEX.test(qv)) return qv;

      const liveMatch = url.pathname.match(/\/live\/([a-zA-Z0-9_-]{11})/);
      if (liveMatch) return liveMatch[1];

      const studioMatch = url.pathname.match(/\/video\/([a-zA-Z0-9_-]{11})\/livestreaming/i);
      if (studioMatch) return studioMatch[1];

      // YouTube Studio default Live Control Room URL (/channel/UC.../livestreaming) embeds chat iframe with ?v=ID
      if (url.hostname === "studio.youtube.com" && /\/livestreaming/i.test(url.pathname)) {
        const chatIframe = document.querySelector('iframe[src*="live_chat"]');
        if (chatIframe?.src) {
          const iframeUrl = new URL(chatIframe.src, window.location.origin);
          const iv = iframeUrl.searchParams.get("v");
          if (iv && YT_ID_REGEX.test(iv)) return iv;
        }
        const shareLink = document.querySelector('a[href*="youtu.be/"], a[href*="watch?v="]');
        if (shareLink?.href) {
          const sm = shareLink.href.match(/(?:youtu\.be\/|watch\?v=)([a-zA-Z0-9_-]{11})/);
          if (sm) return sm[1];
        }
      }
    } catch {
      // ignore
    }
    return "";
  }

  function parseViewerCount(raw) {
    const text = String(raw || "").trim();
    if (!text) return null;
    const m = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|m|พัน|หมื่น|แสน|ล้าน)?/i);
    if (!m) return null;
    const num = parseFloat(m[1].replace(/,/g, ""));
    if (!Number.isFinite(num) || num < 0) return null;
    const unit = (m[2] || "").toLowerCase();
    const mult =
      unit === "k" || unit === "พัน"
        ? 1000
        : unit === "หมื่น"
          ? 10000
          : unit === "แสน"
            ? 100000
            : unit === "m" || unit === "ล้าน"
              ? 1000000
              : 1;
    return Math.round(num * mult);
  }

  function readWatchMetadata() {
    const titleEl =
      document.querySelector("ytd-watch-metadata h1 yt-formatted-string") ||
      document.querySelector("#title h1 yt-formatted-string") ||
      document.querySelector("h1.ytd-video-primary-info-renderer");

    let title = titleEl?.textContent?.trim() || "";
    if (!title) {
      title = (document.title || "").replace(/\s*-\s*YouTube$/i, "").trim();
    }

    let concurrent = null;
    const candidateSelectors = [
      "ytd-watch-metadata #count yt-view-count-renderer",
      "ytd-watch-metadata #view-count",
      "ytd-video-primary-info-renderer #count",
      ".view-count",
    ];
    for (const sel of candidateSelectors) {
      const el = document.querySelector(sel);
      const txt = el?.textContent?.trim() || "";
      if (txt && LIVE_VIEWER_KEYWORD_REGEX.test(txt)) {
        const parsed = parseViewerCount(txt);
        if (parsed !== null) {
          concurrent = parsed;
          break;
        }
      }
    }

    return { title, concurrent, source: "youtube-watch" };
  }

  function readStudioMetadata() {
    const titleSelectors = [
      "#stream-title",
      "ytls-broadcast-header #title",
      "[id*='broadcast-title']",
      "ytls-header #title",
    ];
    let title = "";
    for (const sel of titleSelectors) {
      const txt = document.querySelector(sel)?.textContent?.trim() || "";
      if (txt && txt.toLowerCase() !== "youtube studio") {
        title = txt;
        break;
      }
    }

    let concurrent = null;
    const directMetric =
      document.querySelector("[id*='concurrent-viewers']") ||
      document.querySelector("[data-testid*='concurrent']");
    if (directMetric) {
      const parsed = parseViewerCount(directMetric.textContent);
      if (parsed !== null) concurrent = parsed;
    }

    if (concurrent === null) {
      // Scan lightweight Studio header metric blocks only (typically 3-5 elements)
      const metricBlocks = document.querySelectorAll(
        "ytls-header-metric, ytls-metric-item, .metric-container, .header-metric",
      );
      for (let i = 0; i < metricBlocks.length; i++) {
        const txt = metricBlocks[i].textContent?.trim() || "";
        if (txt && STUDIO_METRIC_LABEL_REGEX.test(txt)) {
          const parsed = parseViewerCount(txt);
          if (parsed !== null) {
            concurrent = parsed;
            break;
          }
        }
      }
    }

    return { title, concurrent, source: "youtube-studio" };
  }

  function tick() {
    if (!isContextValid()) {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      return;
    }
    if (document.hidden) return;

    const videoId = extractVideoIdFromLocation();
    if (!videoId) return;

    const isStudio = window.location.hostname === "studio.youtube.com";
    const meta = isStudio ? readStudioMetadata() : readWatchMetadata();
    if (!meta.title && meta.concurrent === null) return;

    const sig = `${videoId}|${meta.title}|${meta.concurrent ?? ""}`;
    const now = Date.now();
    // Send on change, or gentle 30s heartbeat
    if (sig === lastSentSig && now - lastSentAt < 30000) return;

    lastSentSig = sig;
    lastSentAt = now;

    try {
      chrome.runtime.sendMessage(
        {
          type: "YT_LIVE_META",
          payload: {
            videoId,
            title: meta.title,
            concurrent: meta.concurrent,
            isLive: meta.concurrent !== null,
            source: meta.source,
          },
        },
        () => {
          void chrome.runtime.lastError;
        },
      );
    } catch {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }
  }

  setTimeout(tick, 2500);
  pollTimer = setInterval(tick, 10000);
})();
