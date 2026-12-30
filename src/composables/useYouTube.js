import { ref, onUnmounted, watch } from "vue";
import { useSystemStore } from "../stores/system";
import { useChatStore } from "../stores/chat";
import { ref as dbRef, set, get, update } from "firebase/database";
import { db } from "./useFirebase";
import { YouTubeLiveChat } from "../services/YouTubeLiveChat";
import { useAudio } from "./useAudio";
import { useChatProcessor } from "./useChatProcessor";
import { CONSTANTS } from "../config/constants";
import { logger } from "../utils/logger";
import { parseYouTubeViewerData } from "../utils/viewerStatsUtils";
import Swal from "sweetalert2";

const rawKeys = import.meta.env.VITE_YOUTUBE_API_KEYS || "";
const API_KEYS = rawKeys
  .split(",")
  .map((k) => k.trim())
  .filter((k) => k);

if (API_KEYS.length === 0) {
  logger.error("Missing VITE_YOUTUBE_API_KEYS in .env — YouTube features disabled");
}

// ✅ โหลด key index (รองรับโหมด 1 โปรเจกต์หลักตามกฎ YouTube API Policy)
const STORAGE_KEY = "ytApiKeyIndex";
function getNextKeyIndex() {
  if (API_KEYS.length <= 1) {
    localStorage.setItem(STORAGE_KEY, "0");
    return 0;
  }
  const parsed = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  const lastIndex = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  const nextIndex = (lastIndex + 1) % API_KEYS.length;
  localStorage.setItem(STORAGE_KEY, String(nextIndex));
  logger.auth(
    `Key index: #${nextIndex + 1}/${API_KEYS.length} (previous #${lastIndex + 1})`,
  );
  return nextIndex;
}

function saveKeyIndex(index) {
  if (!Number.isFinite(index) || index < 0) return;
  localStorage.setItem(STORAGE_KEY, String(index));
}

/**
 * Composable for managing YouTube Live connection.
 * Handles API connection, chat polling, viewer counts, and disconnect logic.
 */
export function useYouTube() {
  const systemStore = useSystemStore();
  const { queueAudio } = useAudio();

  const activeChatId = ref("");
  const viewerIntervalId = ref(null);
  const subscriberIntervalId = ref(null);
  let autoDisconnectTimer = null;
  let streamEndCheckTimer = null;


  // ✅ เริ่มจาก key ถัดจากครั้งก่อน (Round-Robin)
  const initialKeyIndex = getNextKeyIndex();
  const chatService = new YouTubeLiveChat(API_KEYS, initialKeyIndex);
  systemStore.currentKeyIndex = initialKeyIndex;

  // ✅ Sync key index: when chat polling rotates keys, update the store + localStorage
  chatService.onKeyRotate = (newIndex) => {
    systemStore.currentKeyIndex = newIndex;
    saveKeyIndex(newIndex);
  };

  // Link Service Status to Store
  chatService.onStatusChange = (status) => {
    systemStore.statusChat = status;
  };

  // 📊 Record YouTube Data API v3 daily quota usage (5 units per liveChatMessages.list poll)
  chatService.onApiUsage = (type, units) => {
    systemStore.recordYoutubeUsage?.(type, units);
  };

  let processMessageFunc = null;

  /**
   * Helper to fetch YouTube API with key rotation.
   * @param {string} url - The API URL (without key).
   * @returns {Promise<Object>} JSON response from API.
   * @throws Will throw error if all keys are exhausted.
   */
  async function smartFetch(url, _depth = 0) {
    try {
      systemStore.statusApi = "ok";

      // ✅ Sync store key index → chatService before fetching
      chatService.currentKeyIndex = systemStore.currentKeyIndex;

      let res = await fetch(
        url + "&key=" + API_KEYS[systemStore.currentKeyIndex],
      );
      systemStore.recordYoutubeUsage?.(url.includes("/channels") ? "channels" : "videos", 1);
      let data = await res.json();

      if (data.error) {
        console.error("❌ API Error:", data.error.message);
        systemStore.statusApi = "warn";

        // ✅ Rotate Key with wrap-around and depth limit
        if (_depth < API_KEYS.length - 1) {
          systemStore.currentKeyIndex =
            (systemStore.currentKeyIndex + 1) % API_KEYS.length;
          chatService.currentKeyIndex = systemStore.currentKeyIndex;
          saveKeyIndex(systemStore.currentKeyIndex);
          console.warn(
            `🔑 smartFetch: Rotated to key #${systemStore.currentKeyIndex + 1} (attempt ${_depth + 2}/${API_KEYS.length})`,
          );
          return smartFetch(url, _depth + 1);
        } else {
          systemStore.statusApi = "err";
          throw new Error("All API keys exhausted");
        }
      }
      return data;
    } catch (e) {
      systemStore.statusApi = "err";
      throw e;
    }
  }

  let connectGeneration = 0;
  let pollingVideoId = "";
  let lastSyncedViewerSig = "";
  let lastSavedHistoryPeak = { videoId: "", peak: 0, totalViews: 0 };

  function syncViewerStatsToFirebase(videoId, { isLive = false, forceHistory = false } = {}) {
    if (!videoId || videoId === "demo") return;
    const concurrent = isLive ? systemStore.viewerCount : 0;
    const peak = systemStore.peakViewerCount;
    const totalViews = systemStore.totalViewCount;

    const sig = `${videoId}|${concurrent}|${peak}|${totalViews}|${isLive ? 1 : 0}`;
    if (sig !== lastSyncedViewerSig) {
      lastSyncedViewerSig = sig;
      set(dbRef(db, "system/viewerStats"), {
        videoId,
        concurrent,
        peak,
        totalViews,
        isLive: Boolean(isLive),
        updatedAt: Date.now(),
      }).catch((err) => logger.warn("Error syncing system/viewerStats:", err));
    }

    const prev = lastSavedHistoryPeak.videoId === videoId
      ? lastSavedHistoryPeak
      : { videoId, peak: 0, totalViews: 0 };
    const shouldWriteHistory =
      forceHistory ||
      (peak > 0 && peak > prev.peak) ||
      (totalViews > 0 && totalViews > prev.totalViews);

    if (shouldWriteHistory && (peak > 0 || totalViews > 0)) {
      lastSavedHistoryPeak = {
        videoId,
        peak: Math.max(prev.peak, peak),
        totalViews: Math.max(prev.totalViews, totalViews),
      };
      const historyPayload = {};
      if (peak > 0) historyPayload.peakViewers = peak;
      if (concurrent > 0) historyPayload.lastViewers = concurrent;
      if (totalViews > 0) historyPayload.viewCount = totalViews;
      update(dbRef(db, `history/${videoId}`), historyPayload).catch((err) =>
        logger.warn("Error saving viewer stats to history:", err),
      );
    }
  }
  watch(() => systemStore.currentVideoId, next => {
    if (pollingVideoId && pollingVideoId !== next) {
      disconnect();
      systemStore.statusChat = "idle";
      systemStore.statusApi = "idle";
    }
  }, { flush: "sync" });

  // ✅ Auto-stop YouTube API polling immediately when another device takes over Host
  watch(
    () => systemStore.hostTakeoverEvent,
    (evt) => {
      if (!evt) return;
      if (systemStore.isConnected || pollingVideoId) {
        logger.warn("Stopping YouTube polling because another device became Host:", evt.newHostId);
        disconnect();
        systemStore.statusChat = "idle";
        systemStore.statusApi = "idle";
      }
    }
  );

  /**
   * Connects to a YouTube Video.
   * Fetches metadata, initializes chat polling, and starts viewer tracking.
   *
   * @param {string} videoId - The YouTube Video ID.
   * @returns {Promise<boolean|null>} True for live chat, false for replay, null for superseded attempts.
   */
  async function connectVideo(videoId) {
    const gen = ++connectGeneration;
    const originalBoard = systemStore.currentVideoId;
    try {
      logger.youtube("Connecting to video:", videoId);
      logger.youtube("Direct Mode: Fetching YouTube API...");

      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails,statistics&id=${encodeURIComponent(videoId)}`;
      const data = await smartFetch(url);
      if (gen !== connectGeneration || originalBoard !== systemStore.currentVideoId) return null;

      if (!data.items || data.items.length === 0) {
        throw new Error("Invalid Video ID");
      }

      const item = data.items[0];
      systemStore.liveTitle = item.snippet.title;
      logger.youtube("Video title:", item.snippet.title);

      // ✅ Apply viewer stats immediately from initial video metadata (works for both live & replay)
      const initialViewerData = parseYouTubeViewerData(item);
      systemStore.applyViewerStats(videoId, {
        concurrent: initialViewerData.concurrent,
        peak: initialViewerData.concurrent,
        totalViews: initialViewerData.totalViews,
      });
      syncViewerStatsToFirebase(videoId, {
        isLive: initialViewerData.isLive,
        forceHistory: initialViewerData.isEnded || initialViewerData.totalViews > 0 || initialViewerData.concurrent > 0,
      });

      // Save History metadata non-destructively to Firebase (preserve totals & original timestamp)
      if (videoId && videoId !== "demo") {
        const liveTitle = (item.snippet?.title || "").trim();
        const actualStartMs = item.liveStreamingDetails?.actualStartTime
          ? new Date(item.liveStreamingDetails.actualStartTime).getTime()
          : NaN;
        const publishedMs = item.snippet?.publishedAt
          ? new Date(item.snippet.publishedAt).getTime()
          : NaN;
        const fallbackTimestamp = Number.isFinite(actualStartMs) && actualStartMs > 0
          ? actualStartMs
          : (Number.isFinite(publishedMs) && publishedMs > 0 ? publishedMs : Date.now());

        const historyRef = dbRef(db, `history/${videoId}`);
        get(historyRef)
          .then((snap) => {
            const existing = snap.exists() ? snap.val() : null;
            const payload = {
              title: liveTitle || existing?.title || videoId,
              lastUpdated: Date.now(),
            };
            if (!existing || !existing.timestamp) {
              payload.timestamp = fallbackTimestamp;
            }
            return update(historyRef, payload);
          })
          .catch((error) => {
            logger.warn("Error reading history before update, falling back:", error);
            return update(historyRef, {
              title: liveTitle || videoId,
              lastUpdated: Date.now(),
            });
          })
          .catch((error) => logger.error("Error saving history:", error));

        // Save active video title and finished status to Firebase system node
        set(dbRef(db, "system/activeVideoTitle"), item.snippet.title).catch(
          (err) => logger.error("Error setting activeVideoTitle:", err),
        );
        const isEnded = !!item.liveStreamingDetails?.actualEndTime;
        set(dbRef(db, "system/isLiveFinished"), isEnded).catch(
          (err) => logger.error("Error setting isLiveFinished:", err),
        );
      }

      // Initialize Chat Store
      const chatStore = useChatStore();
      if (item.liveStreamingDetails?.actualStartTime) {
        chatStore.streamStartTime = new Date(
          item.liveStreamingDetails.actualStartTime,
        ).getTime();
      } else {
        chatStore.streamStartTime = Date.now();
      }

      chatStore.streamVideoId = videoId;
      // Check for Live Chat ID
      if (item.liveStreamingDetails?.activeLiveChatId) {
        activeChatId.value = item.liveStreamingDetails.activeLiveChatId;
        logger.youtube("Live Chat ID:", activeChatId.value);

        // Message Processor
        const { processMessage } = useChatProcessor();
        processMessageFunc = processMessage;

        // Clear any leftover polling/timers from a previous session
        chatService.stopPolling();
        if (viewerIntervalId.value) {
          clearInterval(viewerIntervalId.value);
          viewerIntervalId.value = null;
        }
        if (subscriberIntervalId.value) {
          clearInterval(subscriberIntervalId.value);
          subscriberIntervalId.value = null;
        }
        if (autoDisconnectTimer) {
          clearTimeout(autoDisconnectTimer);
          autoDisconnectTimer = null;
        }
        if (streamEndCheckTimer) {
          clearTimeout(streamEndCheckTimer);
          streamEndCheckTimer = null;
        }

        // ⚡ Trigger immediate stream-end check when live chat reports offlineAt / liveChatEnded
        chatService.onChatEnded = (info) => {
          logger.youtube("⚡ Chat ended signal received, verifying stream end immediately:", info);
          triggerFastStreamEndCheck(videoId, gen, 3);
        };

        // Start Chat Service
        chatService.liveChatId = activeChatId.value;
        pollingVideoId = videoId;
        const isCurrent = () => gen === connectGeneration && videoId === systemStore.currentVideoId;
        chatService.startPolling(videoId, async (msg) => {
          if (!isCurrent()) return;
          try {
            await processMessageFunc(msg, videoId, isCurrent);
          } catch (error) {
            // An order may already have committed. Never replay that business action.
            logger.error("Chat processing failed", videoId, msg.id, error);
            if (isCurrent()) {
              systemStore.statusChat = "warn";
              Swal.fire({ icon: "warning", title: "แชทบางรายการไม่สำเร็จ", text: "กรุณาตรวจสอบออเดอร์บนกระดานก่อนทำรายการซ้ำ" });
            }
          }
        });

        // Start Viewer Count Loop (initial metadata already applied above; schedule periodic polling)
        viewerIntervalId.value = setInterval(
          () => updateViewerCount(videoId, gen),
          CONSTANTS.YOUTUBE.VIEWER_POLL_INTERVAL_MS,
        );

        // Start Subscriber Count Tracking Loop
        const channelId = item.snippet?.channelId;
        if (channelId) {
          updateSubscriberCount(channelId, gen);
          subscriberIntervalId.value = setInterval(
            () => updateSubscriberCount(channelId, gen),
            CONSTANTS.YOUTUBE.SUBSCRIBER_POLL_INTERVAL_MS,
          );
        }

        return true;
      } else {
        logger.warn("No active live chat found");
        return false;
      }
    } catch (e) {
      if (gen !== connectGeneration || originalBoard !== systemStore.currentVideoId) return null;
      logger.error("Connect video error:", e);
      systemStore.statusApi = "err";
      throw e;
    }
  }

  /**
   * Polls Channel Subscriber Count and Triggers Voice + Toast Notification when count increases.
   * @param {string} channelId
   */
  async function updateSubscriberCount(channelId, expectedGen = connectGeneration) {
    if (!channelId) return;
    try {
      const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(channelId)}`;
      const data = await smartFetch(url);
      if (expectedGen !== connectGeneration) return;
      const stats = data.items?.[0]?.statistics;

      if (stats && !stats.hiddenSubscriberCount && stats.subscriberCount) {
        const newCount = parseInt(stats.subscriberCount, 10);
        if (!isNaN(newCount) && newCount > 0) {
          const prevCount = systemStore.subscriberCount;

          // ✅ Trigger voice announcement + popup alert if sub count increases
          if (prevCount > 0 && newCount > prevCount) {
            const diff = newCount - prevCount;
            logger.youtube(`🎉 New subscribers detected: +${diff} (total: ${newCount})`);

            // 🔊 Voice Announcement
            queueAudio("success", "", "ยินดีต้อนรับผู้ติดตามใหม่ค่ะ!");

            // 🔔 Popup Alert (Toast)
            Swal.fire({
              toast: true,
              position: "top-end",
              icon: "success",
              title: "🎉 มีผู้ติดตามใหม่!",
              text: `ยินดีต้อนรับผู้ติดตามใหม่ค่ะ! (ยอดรวม ${newCount.toLocaleString()} คน)`,
              showConfirmButton: false,
              timer: 4000,
              timerProgressBar: true,
            });
          }

          systemStore.subscriberCount = newCount;
        }
      }
    } catch (e) {
      logger.error("Subscriber Count Error:", e);
    }
  }

  /**
   * Runs an immediate stream-end verification when live chat signals offlineAt / liveChatEnded,
   * retrying briefly (up to 3 checks spaced 5s apart) in case YouTube videos.list lags behind chat.
   */
  function triggerFastStreamEndCheck(videoId, expectedGen, attemptsLeft = 3) {
    if (!videoId || expectedGen !== connectGeneration || !viewerIntervalId.value) return;
    if (streamEndCheckTimer) {
      clearTimeout(streamEndCheckTimer);
      streamEndCheckTimer = null;
    }

    const runCheck = async (remaining) => {
      if (expectedGen !== connectGeneration || !viewerIntervalId.value) return;
      const ended = await updateViewerCount(videoId, expectedGen);
      if (ended || remaining <= 1 || expectedGen !== connectGeneration || !viewerIntervalId.value) {
        return;
      }
      streamEndCheckTimer = setTimeout(() => {
        streamEndCheckTimer = null;
        runCheck(remaining - 1);
      }, 5000);
    };

    runCheck(attemptsLeft);
  }

  /**
   * Updates Concurrent Viewers and Detects Stream End.
   * @param {string} videoId
   * @returns {Promise<boolean>} True if stream end (actualEndTime) was confirmed.
   */
  async function updateViewerCount(videoId, expectedGen = connectGeneration) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,statistics&id=${encodeURIComponent(videoId)}`;
      const data = await smartFetch(url);
      const isExpectedVideo =
        pollingVideoId === videoId ||
        !systemStore.currentVideoId ||
        systemStore.currentVideoId === videoId;
      if (expectedGen !== connectGeneration || !isExpectedVideo) {
        return false;
      }
      const videoItem = data.items?.[0];
      const details = videoItem?.liveStreamingDetails;
      const parsed = parseYouTubeViewerData(videoItem);

      if (videoItem) {
        systemStore.applyViewerStats(videoId, {
          concurrent: parsed.concurrent,
          peak: parsed.concurrent,
          totalViews: parsed.totalViews,
        });
        syncViewerStatsToFirebase(videoId, {
          isLive: parsed.isLive,
          forceHistory: parsed.isEnded,
        });
      }

      if (details) {
        // Check if Stream Ended
        if (details.actualEndTime) {
          logger.youtube("Stream Finished:", details.actualEndTime);

          if (streamEndCheckTimer) {
            clearTimeout(streamEndCheckTimer);
            streamEndCheckTimer = null;
          }

          // Update Firebase status
          set(dbRef(db, "system/isLiveFinished"), true).catch(
            (err) => logger.error("Error setting isLiveFinished on stream end:", err),
          );

          if (viewerIntervalId.value) {
            clearInterval(viewerIntervalId.value);
            viewerIntervalId.value = null;

            // Note: Live-finish shipping & sales voice announcement is triggered once
            // via the Firebase `system/isLiveFinished` watcher in Header.vue (avoiding dual-trigger).
            const delaySec = CONSTANTS.YOUTUBE.DISCONNECT_DELAY_MS / 1000;
            logger.youtube(`Disconnecting in ${delaySec} seconds...`);
            if (autoDisconnectTimer) clearTimeout(autoDisconnectTimer);
            const endedVideoId = videoId;
            autoDisconnectTimer = setTimeout(() => {
              autoDisconnectTimer = null;
              if (systemStore.isConnected && systemStore.currentVideoId === endedVideoId) {
                queueAudio(null, "", "กำลังตัดการเชื่อมต่อครับ");
                disconnect();
              }
            }, CONSTANTS.YOUTUBE.DISCONNECT_DELAY_MS);
          }
          return true;
        }
      }
      return false;
    } catch (e) {
      logger.error("Viewer Count Error:", e);
      return false;
    }
  }

  /**
   * Disconnects from YouTube, stops polling, and resets state.
   */
  function disconnect() {
    pollingVideoId = "";
    connectGeneration++;
    logger.youtube("Disconnecting...");
    systemStore.isConnected = false;
    if (systemStore.isHost) {
      systemStore.releaseHost().catch((err) => logger.warn("Release host error:", err));
    }

    chatService.stopPolling();

    if (viewerIntervalId.value) {
      clearInterval(viewerIntervalId.value);
      viewerIntervalId.value = null;
    }

    if (subscriberIntervalId.value) {
      clearInterval(subscriberIntervalId.value);
      subscriberIntervalId.value = null;
    }

    if (autoDisconnectTimer) {
      clearTimeout(autoDisconnectTimer);
      autoDisconnectTimer = null;
    }

    if (streamEndCheckTimer) {
      clearTimeout(streamEndCheckTimer);
      streamEndCheckTimer = null;
    }

    chatService.onChatEnded = null;



    activeChatId.value = "";
    processMessageFunc = null;
  }

  onUnmounted(() => {
    disconnect();
  });

  return {
    activeChatId,
    connectVideo,
    disconnect,
  };
}

/**
 * Lightweight one-shot YouTube API lookup for a video's viewer stats (concurrentViewers / viewCount).
 * Used as a silent fallback when loading an ended/active video whose history node has no stats yet.
 * Does not mutate connection/API status indicators.
 */
export async function fetchYouTubeVideoViewerStats(videoId) {
  const cleanVid = typeof videoId === "string" ? videoId.trim() : "";
  if (!cleanVid || cleanVid === "demo" || API_KEYS.length === 0) return null;

  const baseUrl = `https://www.googleapis.com/youtube/v3/videos?part=liveStreamingDetails,statistics&id=${encodeURIComponent(cleanVid)}`;
  const startIdx = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  const safeStart = Number.isFinite(startIdx) && startIdx >= 0 ? startIdx % API_KEYS.length : 0;

  for (let attempt = 0; attempt < API_KEYS.length; attempt++) {
    const keyIdx = (safeStart + attempt) % API_KEYS.length;
    try {
      const res = await fetch(`${baseUrl}&key=${API_KEYS[keyIdx]}`);
      const data = await res.json();
      if (data?.error) continue;
      const videoItem = data?.items?.[0];
      if (!videoItem) return null;
      return parseYouTubeViewerData(videoItem);
    } catch {
      return null;
    }
  }
  return null;
}
