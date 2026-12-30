import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { ref as dbRef, onValue, get, update, runTransaction } from "firebase/database";
import { db } from "../composables/useFirebase";
import pkg from "../../package.json";
import { logger } from "../utils/logger";
import { isGoogleCloudTtsEnabled } from "../utils/ttsConfig";
import {
  getCurrentTtsQuotaMonth,
  getVoiceQuotaTier,
  normalizeUsageCounts,
  getTierStatus,
} from "../utils/ttsQuota";
import {
  YOUTUBE_API_COSTS,
  getCurrentYoutubeQuotaDate,
  normalizeYoutubeUsage,
  getYoutubeQuotaStatus,
} from "../utils/youtubeQuota";
import { mergeViewerStats } from "../utils/viewerStatsUtils";

export const useSystemStore = defineStore("system", () => {
  // State
  const isConnected = ref(false);
  const currentVideoId = ref("");
  const viewerCount = ref(0);
  const peakViewerCount = ref(0);
  const totalViewCount = ref(0);
  const viewerStatsVideoId = ref("");
  const subscriberCount = ref(0); // ✅ ยอดผู้ติดตามช่อง YouTube
  const liveTitle = ref("รอกระแสข้อมูล...");
  const isLiveFinished = ref(false);
  const isAway = ref(false); // สถานะโหมดพาลูกนอน
  const isSoundOn = ref(true); // ✅ เปิด/ปิดเสียง
  const isHost = ref(false); // ✅ สถานะเครื่องแม่ข่าย (Host)
  const activeHostId = ref(""); // ✅ Device ID ของเครื่องที่เป็น Host ปัจจุบัน (sync จาก system/hostId)
  const hostTakeoverEvent = ref(null); // ✅ แจ้งเตือนเมื่อเครื่องอื่นรับช่วง Host แทน
  let activeHostDisconnectHandle = null;
  const activePriceDetectorId = ref(""); // ✅ เครื่องที่ตรวจจับราคาปัจจุบัน
  const isPriceDetector = ref(false); // ✅ เครื่องเราจับราคาอยู่หรือไม่

  const googleCloudTtsEnabled = isGoogleCloudTtsEnabled();
  // Free builds neither load Cloud keys nor allow saved preferences to enable them.
  const googleApiKey = ref(googleCloudTtsEnabled ? (import.meta.env.VITE_GOOGLE_API_KEYS || "") : "");

  // Free builds use native speech; approved Cloud builds default to Chirp 3: HD Achernar once.
  const savedMode = localStorage.getItem("manowzab_tts_voice_mode");
  const validModes = googleCloudTtsEnabled ? ["achernar", "chirp3", "standard", "native"] : ["native"];
  const cloudPolicy = "cloud-achernar-2026-11-16";
  const restoreCloud = googleCloudTtsEnabled && localStorage.getItem("manowzab_tts_cloud_policy") !== cloudPolicy;
  const defaultMode = googleCloudTtsEnabled ? "achernar" : "native";
  const ttsVoiceMode = ref(restoreCloud ? "achernar" : validModes.includes(savedMode) ? savedMode : defaultMode);
  if (restoreCloud) localStorage.setItem("manowzab_tts_cloud_policy", cloudPolicy);
  if (savedMode !== ttsVoiceMode.value) {
    localStorage.setItem("manowzab_tts_voice_mode", ttsVoiceMode.value);
  }

  const useOnlineTts = computed({
    get: () => googleCloudTtsEnabled && ttsVoiceMode.value !== "native",
    set: (val) => {
      ttsVoiceMode.value = val && googleCloudTtsEnabled
        ? (ttsVoiceMode.value !== "native" ? ttsVoiceMode.value : "achernar")
        : "native";
      localStorage.setItem("manowzab_tts_voice_mode", ttsVoiceMode.value);
      try { localStorage.removeItem("manowzab_tts_auto_switched_from"); } catch { /* ignore */ }
    },
  });
  const CLOUD_VOICE_MAP = {
    achernar: "th-TH-Chirp3-HD-Achernar",
    chirp3: "th-TH-Chirp3-HD-Aoede",
    standard: "th-TH-Standard-A",
  };
  const googleVoiceName = computed(() => {
    return CLOUD_VOICE_MAP[ttsVoiceMode.value] || "th-TH-Chirp3-HD-Achernar";
  });

  function cycleTtsMode() {
    if (!googleCloudTtsEnabled) {
      ttsVoiceMode.value = "native";
    } else {
      const idx = validModes.indexOf(ttsVoiceMode.value);
      ttsVoiceMode.value = validModes[(idx + 1) % validModes.length];
    }
    localStorage.setItem("manowzab_tts_voice_mode", ttsVoiceMode.value);
    try { localStorage.removeItem("manowzab_tts_auto_switched_from"); } catch { /* ignore */ }
    return ttsVoiceMode.value;
  }

  const activeKeyIndex = ref(1); // ✅ Track which Google Cloud API key is currently active
  const shippingCycle = ref("today"); // ✅ รอบจัดส่งเริ่มต้น ('today' | 'tomorrow' | 'พฤหัส' etc. | 'YYYY-MM-DD')

  // ✅ Live Chat Panel Collapsible State (Saved to localStorage)
  const isChatCollapsed = ref(localStorage.getItem("manowzab_chat_collapsed") === "true");

  // 🔌 Chrome Extension Live Chat Bridge State (Local-only, zero Firebase writes)
  const chatBridge = ref({
    connected: false,
    mode: "auto", // 'auto' | 'click' | 'paused'
    ytTabCount: 0,
    receivedCount: 0,
    lastSeenAt: 0,
  });

  function updateChatBridgeStatus(patch = {}) {
    chatBridge.value = {
      ...chatBridge.value,
      ...patch,
      lastSeenAt: Date.now(),
    };
  }

  function toggleChatCollapse() {
    isChatCollapsed.value = !isChatCollapsed.value;
    localStorage.setItem("manowzab_chat_collapsed", isChatCollapsed.value ? "true" : "false");
    logger.log(`💬 Chat panel ${isChatCollapsed.value ? "collapsed" : "expanded"}`);
    return isChatCollapsed.value;
  }

  function setChatCollapsed(val) {
    isChatCollapsed.value = Boolean(val);
    localStorage.setItem("manowzab_chat_collapsed", isChatCollapsed.value ? "true" : "false");
  }

  // Status Indicators (ok, warn, err, working)
  const statusDb = ref("err");
  const statusApi = ref("ok");
  const statusChat = ref("ok");


  // API Key Management
  const currentKeyIndex = ref(0);

  // Device Identity
  const myDeviceId = ref(
    localStorage.getItem("device_id") || `device-${Date.now()}`,
  );
  if (!localStorage.getItem("device_id")) {
    localStorage.setItem("device_id", myDeviceId.value);
  }

  const version = ref("v" + pkg.version);

  // Actions
  function applyViewerStats(videoId, incoming = {}) {
    const cleanVid = typeof videoId === "string" ? videoId.trim() : "";
    if (!cleanVid || cleanVid === "demo") return;

    const isSameVideo = viewerStatsVideoId.value === cleanVid;
    const base = isSameVideo
      ? {
          concurrent: viewerCount.value,
          peak: peakViewerCount.value,
          totalViews: totalViewCount.value,
        }
      : { concurrent: 0, peak: 0, totalViews: 0 };

    const merged = mergeViewerStats(base, incoming);
    viewerStatsVideoId.value = cleanVid;
    viewerCount.value = merged.concurrent;
    peakViewerCount.value = merged.peak;
    totalViewCount.value = merged.totalViews;
  }

  function resetViewerStats() {
    viewerStatsVideoId.value = "";
    viewerCount.value = 0;
    peakViewerCount.value = 0;
    totalViewCount.value = 0;
  }

  function setStatus(type, status) {
    if (type === "db") statusDb.value = status;
    if (type === "api") statusApi.value = status;
    if (type === "chat") statusChat.value = status;

  }

  // ✅ Host Listener (Take Over Logic)
  function initHostListener() {
    const hostRef = dbRef(db, "system/hostId");
    return onValue(hostRef, (snapshot) => {
      const currentHostId = snapshot.val() || "";
      activeHostId.value = currentHostId;

      // ถ้ามีคนอื่นยึด Host ไปแล้วขณะที่เราเป็น Host อยู่ -> ปลดสิทธิ์และยกเลิก onDisconnect ของเราทันที
      if (currentHostId && currentHostId !== myDeviceId.value && isHost.value) {
        isHost.value = false;
        const staleHandle = activeHostDisconnectHandle;
        activeHostDisconnectHandle = null;
        try {
          staleHandle?.cancel?.();
        } catch {
          /* ignore */
        }
        hostTakeoverEvent.value = {
          newHostId: currentHostId,
          timestamp: Date.now(),
        };
        logger.warn("Host role taken by another device:", currentHostId);
      } else if (!currentHostId && isHost.value && !isConnected.value) {
        isHost.value = false;
      }
    });
  }

  // ✅ Claim Host role on Firebase (+ optional onDisconnect auto-cleanup)
  async function claimHost(onDisconnectFactory = null) {
    const hostRef = dbRef(db, "system/hostId");
    isHost.value = true;
    activeHostId.value = myDeviceId.value;
    try {
      await update(dbRef(db), { "system/hostId": myDeviceId.value });
      if (typeof onDisconnectFactory === "function") {
        const handle = onDisconnectFactory(hostRef);
        activeHostDisconnectHandle = handle || null;
        await handle?.remove?.();
      }
    } catch (e) {
      logger.warn("Failed to claim Host role on Firebase:", e);
    }
  }

  // ✅ Release Host role atomically (only if this device still owns system/hostId)
  async function releaseHost() {
    const wasHost = isHost.value;
    isHost.value = false;
    if (activeHostId.value === myDeviceId.value) {
      activeHostId.value = "";
    }
    const handle = activeHostDisconnectHandle;
    activeHostDisconnectHandle = null;
    try {
      await handle?.cancel?.();
    } catch {
      /* ignore */
    }
    if (!wasHost) return;
    try {
      const hostRef = dbRef(db, "system/hostId");
      await runTransaction(hostRef, (currentValue) => {
        if (currentValue === myDeviceId.value) {
          return "";
        }
        return; // Abort — another device already took over Host
      });
    } catch (e) {
      logger.warn("Failed to release Host role on Firebase:", e);
    }
  }

  // ✅ Price Detector Listener (Take Over Logic)
  function initPriceDetectorListener() {
    const detectorRef = dbRef(db, "system/activePriceDetectorId");
    return onValue(detectorRef, (snapshot) => {
      const activeId = snapshot.val();
      activePriceDetectorId.value = activeId || "";

      // ถ้ามีเครื่องอื่นแย่งสิทธิ์จับราคาไปแล้ว -> เครื่องเราต้องปิด
      if (activeId && activeId !== myDeviceId.value && isPriceDetector.value) {
        isPriceDetector.value = false;
        logger.warn("Price detector role taken by another device:", activeId);
      }
    });
  }

  // ✅ Take over or release price detector role (atomic)
  async function setPriceDetectorState(enabled) {
    isPriceDetector.value = enabled;
    const detectorRef = dbRef(db, "system/activePriceDetectorId");
    if (enabled) {
      await update(dbRef(db), { "system/activePriceDetectorId": myDeviceId.value });
    } else {
      // ✅ Use runTransaction to atomically check-and-clear
      await runTransaction(detectorRef, (currentValue) => {
        if (currentValue === myDeviceId.value) {
          return ""; // Clear only if we own it
        }
        return; // Abort — someone else took over
      });
    }
  }

  // ✅ Auto distribute TTS Keys across machines to balance quota
  async function assignOptimalTtsKey() {
    if (!googleCloudTtsEnabled) return;
    try {
      const keysCount = googleApiKey.value.split(",").filter(k => k.trim()).length;
      if (keysCount <= 1) return; // Nothing to distribute

      const presenceRef = dbRef(db, "presence");
      const snapshot = await get(presenceRef);
      if (!snapshot.exists()) return;

      const presenceData = snapshot.val();
      const keyUsage = {};
      for (let i = 1; i <= keysCount; i++) keyUsage[i] = 0;

      // Count key usage from OTHER online devices
      Object.entries(presenceData).forEach(([deviceId, device]) => {
        if (device.online && device.ttsKey && deviceId !== myDeviceId.value) {
           if (keyUsage[device.ttsKey] !== undefined) {
              keyUsage[device.ttsKey]++;
           }
        }
      });

      // Find the key with minimum usage
      let minUsage = Infinity;
      let selectedKey = activeKeyIndex.value;
      for (let i = 1; i <= keysCount; i++) {
         if (keyUsage[i] < minUsage) {
            minUsage = keyUsage[i];
            selectedKey = i;
         }
      }

      activeKeyIndex.value = selectedKey;
      logger.tts(`Optimal TTS Key Assigned: Key #${selectedKey} (Usage: ${JSON.stringify(keyUsage)})`);
      updatePresenceTtsKey(); // ✅ Always sync key to Firebase presence (fixes initial boot)
    } catch(e) {
      logger.warn("Failed to assign optimal TTS key", e);
    }
  }

  // ✅ Sync current TTS Key so other devices can see our usage
  function updatePresenceTtsKey() {
      if (!googleCloudTtsEnabled) return;
      const myConnectionRef = dbRef(db, `presence/${myDeviceId.value}`);
      update(myConnectionRef, { ttsKey: activeKeyIndex.value }).catch(()=> {});
  }

  // ✅ Shipping Cycle Listener (Real-Time Sync)
  function initShippingCycleListener() {
    const cycleRef = dbRef(db, "settings/shippingCycle");
    return onValue(cycleRef, (snapshot) => {
      const val = snapshot.val();
      shippingCycle.value = val || "today";
      logger.log(`🚚 Shipping Cycle updated: ${shippingCycle.value}`);
    });
  }

  // ✅ Set and Sync Shipping Cycle to Firebase
  async function setShippingCycle(cycle) {
    const val = cycle || "today";
    shippingCycle.value = val;
    await update(dbRef(db), { "settings/shippingCycle": val });
    logger.success(`🚚 Shipping Cycle saved to Firebase: ${val}`);
  }

  // ✅ Monthly TTS Character Quota Counter & Auto-Switch (Cloud-enabled builds only)
  const TTS_USAGE_STORAGE_KEY = "manowzab_tts_usage";
  const TTS_AUTO_SWITCH_KEY = "manowzab_tts_auto_switch";
  const TTS_AUTO_SWITCHED_FROM_KEY = "manowzab_tts_auto_switched_from";

  function loadStoredTtsUsage() {
    if (!googleCloudTtsEnabled) return normalizeUsageCounts(null);
    try {
      const raw = localStorage.getItem(TTS_USAGE_STORAGE_KEY);
      return normalizeUsageCounts(raw ? JSON.parse(raw) : null);
    } catch {
      return normalizeUsageCounts(null);
    }
  }

  function saveStoredTtsUsage(usage) {
    if (!googleCloudTtsEnabled) return;
    try {
      localStorage.setItem(TTS_USAGE_STORAGE_KEY, JSON.stringify(usage));
    } catch {
      /* ignore storage quota errors */
    }
  }

  const ttsUsage = ref(loadStoredTtsUsage());
  const ttsAutoSwitchEnabled = ref(
    googleCloudTtsEnabled ? localStorage.getItem(TTS_AUTO_SWITCH_KEY) !== "false" : false
  );
  const ttsAutoSwitchEvent = ref(null);
  const pendingUsageDelta = { month: getCurrentTtsQuotaMonth(), chirp3: 0, standard: 0 };
  let usageFlushTimer = null;
  let activeUsageUnsub = null;
  let activeUsageBoundMonth = null;

  const chirp3QuotaStatus = computed(() => getTierStatus("chirp3", ttsUsage.value.chirp3));
  const standardQuotaStatus = computed(() => getTierStatus("standard", ttsUsage.value.standard));
  const activeQuotaStatus = computed(() => {
    if (!googleCloudTtsEnabled || ttsVoiceMode.value === "native") return null;
    return ttsVoiceMode.value === "standard" ? standardQuotaStatus.value : chirp3QuotaStatus.value;
  });

  function bindUsageMonthListener(month) {
    if (activeUsageUnsub) {
      activeUsageUnsub();
      activeUsageUnsub = null;
    }
    activeUsageBoundMonth = month;
    const usageRef = dbRef(db, `settings/ttsUsage/${month}`);
    activeUsageUnsub = onValue(usageRef, (snapshot) => {
      const remote = normalizeUsageCounts(snapshot.val(), month);
      const pendingC = pendingUsageDelta.month === month ? pendingUsageDelta.chirp3 : 0;
      const pendingS = pendingUsageDelta.month === month ? pendingUsageDelta.standard : 0;
      const merged = {
        month,
        chirp3: Math.max(remote.chirp3 + pendingC, ttsUsage.value.month === month ? ttsUsage.value.chirp3 : 0),
        standard: Math.max(remote.standard + pendingS, ttsUsage.value.month === month ? ttsUsage.value.standard : 0),
        updatedAt: Math.max(remote.updatedAt, ttsUsage.value.updatedAt || 0),
      };
      // Honor explicit reset/calibration when remote timestamp is newer than local
      if (snapshot.exists() && remote.updatedAt >= (ttsUsage.value.updatedAt || 0) && pendingC === 0 && pendingS === 0) {
        merged.chirp3 = remote.chirp3;
        merged.standard = remote.standard;
      }
      ttsUsage.value = merged;
      saveStoredTtsUsage(merged);
      evaluateTtsQuotaAutoSwitch();
    });
  }

  function ensureCurrentQuotaMonth(date = new Date()) {
    if (!googleCloudTtsEnabled) return false;
    const currentMonth = getCurrentTtsQuotaMonth(date);
    if (ttsUsage.value.month === currentMonth) {
      if (activeUsageUnsub && activeUsageBoundMonth !== currentMonth) {
        bindUsageMonthListener(currentMonth);
      }
      return false;
    }

    const prevMonth = ttsUsage.value.month;
    ttsUsage.value = normalizeUsageCounts(null, currentMonth);
    saveStoredTtsUsage(ttsUsage.value);
    pendingUsageDelta.month = currentMonth;
    pendingUsageDelta.chirp3 = 0;
    pendingUsageDelta.standard = 0;
    if (usageFlushTimer) {
      clearTimeout(usageFlushTimer);
      usageFlushTimer = null;
    }

    // Restore original voice mode automatically if last month auto-switched due to quota
    try {
      const switchedFrom = localStorage.getItem(TTS_AUTO_SWITCHED_FROM_KEY);
      if (switchedFrom && validModes.includes(switchedFrom) && switchedFrom !== "native") {
        const fromMode = ttsVoiceMode.value;
        ttsVoiceMode.value = switchedFrom;
        localStorage.setItem("manowzab_tts_voice_mode", switchedFrom);
        localStorage.removeItem(TTS_AUTO_SWITCHED_FROM_KEY);
        if (fromMode !== switchedFrom) {
          ttsAutoSwitchEvent.value = {
            fromMode,
            toMode: switchedFrom,
            reason: "monthly_quota_reset",
            timestamp: Date.now(),
          };
        }
      }
    } catch {
      /* ignore */
    }

    if (activeUsageUnsub) {
      bindUsageMonthListener(currentMonth);
    }
    logger.log(`🗓️ TTS Quota Month rolled over: ${prevMonth} -> ${currentMonth} (00:00 PT)`);
    return true;
  }

  function evaluateTtsQuotaAutoSwitch() {
    if (!googleCloudTtsEnabled || !ttsAutoSwitchEnabled.value) return null;
    const current = ttsVoiceMode.value;
    let nextMode = null;
    let reason = "";

    if ((current === "achernar" || current === "chirp3") && chirp3QuotaStatus.value.isNearLimit) {
      if (!standardQuotaStatus.value.isNearLimit) {
        nextMode = "standard";
        reason = "chirp3_near_limit";
      } else {
        nextMode = "native";
        reason = "all_cloud_near_limit";
      }
    } else if (current === "standard" && standardQuotaStatus.value.isNearLimit) {
      nextMode = "native";
      reason = "standard_near_limit";
    }

    if (nextMode && nextMode !== current) {
      try {
        if (!localStorage.getItem(TTS_AUTO_SWITCHED_FROM_KEY)) {
          localStorage.setItem(TTS_AUTO_SWITCHED_FROM_KEY, current);
        }
        localStorage.setItem("manowzab_tts_voice_mode", nextMode);
      } catch {
        /* ignore */
      }
      ttsVoiceMode.value = nextMode;
      const evt = { fromMode: current, toMode: nextMode, reason, timestamp: Date.now() };
      ttsAutoSwitchEvent.value = evt;
      logger.warn(`⚠️ TTS Auto-Switch: ${current} -> ${nextMode} (${reason})`);
      return evt;
    }
    return null;
  }

  async function flushTtsUsage() {
    if (!googleCloudTtsEnabled) return;
    if (usageFlushTimer) {
      clearTimeout(usageFlushTimer);
      usageFlushTimer = null;
    }
    const deltaChirp3 = pendingUsageDelta.chirp3;
    const deltaStandard = pendingUsageDelta.standard;
    const month = pendingUsageDelta.month;
    if (deltaChirp3 <= 0 && deltaStandard <= 0) return;

    pendingUsageDelta.chirp3 = 0;
    pendingUsageDelta.standard = 0;
    try {
      await runTransaction(dbRef(db, `settings/ttsUsage/${month}`), (current) => {
        const base = normalizeUsageCounts(current, month);
        return {
          month,
          chirp3: base.chirp3 + deltaChirp3,
          standard: base.standard + deltaStandard,
          updatedAt: Date.now(),
        };
      });
    } catch (e) {
      // Restore delta if offline/failed so it will retry on next flush
      if (pendingUsageDelta.month === month) {
        pendingUsageDelta.chirp3 += deltaChirp3;
        pendingUsageDelta.standard += deltaStandard;
      }
      logger.warn("Failed to sync TTS usage to Firebase:", e);
    }
  }

  function recordTtsUsage(voiceName, chars) {
    if (!googleCloudTtsEnabled) return;
    const count = Math.max(0, Number(chars) || 0);
    if (count === 0) return;

    ensureCurrentQuotaMonth();
    const currentMonth = getCurrentTtsQuotaMonth();
    const tier = getVoiceQuotaTier(voiceName);
    const current = normalizeUsageCounts(ttsUsage.value, currentMonth);
    current[tier] += count;
    current.updatedAt = Date.now();
    ttsUsage.value = current;
    saveStoredTtsUsage(current);

    if (pendingUsageDelta.month !== currentMonth) {
      pendingUsageDelta.month = currentMonth;
      pendingUsageDelta.chirp3 = 0;
      pendingUsageDelta.standard = 0;
    }
    pendingUsageDelta[tier] += count;

    evaluateTtsQuotaAutoSwitch();

    if (!usageFlushTimer) {
      usageFlushTimer = setTimeout(() => {
        flushTtsUsage();
      }, 5000);
    }
  }

  let activeRolloverTimer = null;

  function initTtsUsageListener() {
    if (!googleCloudTtsEnabled) return null;
    ensureCurrentQuotaMonth();
    const currentMonth = getCurrentTtsQuotaMonth();
    bindUsageMonthListener(currentMonth);
    if (activeRolloverTimer) {
      clearInterval(activeRolloverTimer);
    }
    const timer = setInterval(() => {
      ensureCurrentQuotaMonth();
    }, 60000);
    activeRolloverTimer = timer;
    return () => {
      clearInterval(timer);
      if (activeRolloverTimer === timer) {
        activeRolloverTimer = null;
      }
      if (usageFlushTimer) {
        clearTimeout(usageFlushTimer);
        usageFlushTimer = null;
      }
      if (activeUsageUnsub) {
        activeUsageUnsub();
        activeUsageUnsub = null;
      }
      activeUsageBoundMonth = null;
    };
  }

  async function setTtsUsageCalibration({ chirp3, standard }) {
    if (!googleCloudTtsEnabled) return;
    const currentMonth = getCurrentTtsQuotaMonth();
    pendingUsageDelta.month = currentMonth;
    pendingUsageDelta.chirp3 = 0;
    pendingUsageDelta.standard = 0;
    if (usageFlushTimer) {
      clearTimeout(usageFlushTimer);
      usageFlushTimer = null;
    }
    const next = {
      month: currentMonth,
      chirp3: Math.max(0, Math.round(Number(chirp3) || 0)),
      standard: Math.max(0, Math.round(Number(standard) || 0)),
      updatedAt: Date.now(),
    };
    ttsUsage.value = next;
    saveStoredTtsUsage(next);
    evaluateTtsQuotaAutoSwitch();
    try {
      await update(dbRef(db), { [`settings/ttsUsage/${currentMonth}`]: next });
    } catch (e) {
      logger.warn("Failed to save TTS usage calibration:", e);
    }
  }

  async function resetTtsUsageMonth() {
    await setTtsUsageCalibration({ chirp3: 0, standard: 0 });
  }

  function setTtsAutoSwitchEnabled(enabled) {
    ttsAutoSwitchEnabled.value = Boolean(enabled) && googleCloudTtsEnabled;
    try {
      localStorage.setItem(TTS_AUTO_SWITCH_KEY, ttsAutoSwitchEnabled.value ? "true" : "false");
    } catch {
      /* ignore */
    }
    if (ttsAutoSwitchEnabled.value) {
      evaluateTtsQuotaAutoSwitch();
    }
  }

  // ✅ Daily YouTube Data API v3 Quota Counter (10,000 units/day — single project MyChatApp, resets 00:00 PT)
  const YT_USAGE_STORAGE_KEY = "manowzab_yt_quota_usage";

  function loadStoredYoutubeUsage() {
    try {
      const raw = localStorage.getItem(YT_USAGE_STORAGE_KEY);
      return normalizeYoutubeUsage(raw ? JSON.parse(raw) : null);
    } catch {
      return normalizeYoutubeUsage(null);
    }
  }

  function saveStoredYoutubeUsage(usage) {
    try {
      localStorage.setItem(YT_USAGE_STORAGE_KEY, JSON.stringify(usage));
    } catch {
      /* ignore storage errors */
    }
  }

  const youtubeUsage = ref(loadStoredYoutubeUsage());
  const youtubeQuotaStatus = computed(() => getYoutubeQuotaStatus(youtubeUsage.value));
  const pendingYtDelta = {
    date: getCurrentYoutubeQuotaDate(),
    used: 0,
    liveChatCalls: 0,
    videoCalls: 0,
    channelCalls: 0,
  };
  let ytFlushTimer = null;
  let activeYtUnsub = null;
  let activeYtBoundDate = null;
  let activeYtRolloverTimer = null;

  function bindYoutubeDateListener(dateKey) {
    if (activeYtUnsub) {
      activeYtUnsub();
      activeYtUnsub = null;
    }
    activeYtBoundDate = dateKey;
    const usageRef = dbRef(db, `settings/youtubeUsage/${dateKey}`);
    activeYtUnsub = onValue(usageRef, (snapshot) => {
      const remote = normalizeYoutubeUsage(snapshot.val(), dateKey);
      const isPendingSameDate = pendingYtDelta.date === dateKey;
      const pUsed = isPendingSameDate ? pendingYtDelta.used : 0;
      const pChat = isPendingSameDate ? pendingYtDelta.liveChatCalls : 0;
      const pVid = isPendingSameDate ? pendingYtDelta.videoCalls : 0;
      const pChan = isPendingSameDate ? pendingYtDelta.channelCalls : 0;

      const localSameDate = youtubeUsage.value.date === dateKey;
      const merged = {
        date: dateKey,
        used: Math.max(remote.used + pUsed, localSameDate ? youtubeUsage.value.used : 0),
        liveChatCalls: Math.max(remote.liveChatCalls + pChat, localSameDate ? youtubeUsage.value.liveChatCalls : 0),
        videoCalls: Math.max(remote.videoCalls + pVid, localSameDate ? youtubeUsage.value.videoCalls : 0),
        channelCalls: Math.max(remote.channelCalls + pChan, localSameDate ? youtubeUsage.value.channelCalls : 0),
        updatedAt: Math.max(remote.updatedAt, youtubeUsage.value.updatedAt || 0),
      };

      // Honor explicit reset/calibration when remote timestamp is newer and no local delta is pending
      if (snapshot.exists() && remote.updatedAt >= (youtubeUsage.value.updatedAt || 0) && pUsed === 0) {
        merged.used = remote.used;
        merged.liveChatCalls = remote.liveChatCalls;
        merged.videoCalls = remote.videoCalls;
        merged.channelCalls = remote.channelCalls;
      }

      youtubeUsage.value = merged;
      saveStoredYoutubeUsage(merged);
    });
  }

  function ensureCurrentYoutubeQuotaDate(date = new Date()) {
    const currentDate = getCurrentYoutubeQuotaDate(date);
    if (youtubeUsage.value.date === currentDate) {
      if (activeYtUnsub && activeYtBoundDate !== currentDate) {
        bindYoutubeDateListener(currentDate);
      }
      return false;
    }

    const prevDate = youtubeUsage.value.date;
    youtubeUsage.value = normalizeYoutubeUsage(null, currentDate);
    saveStoredYoutubeUsage(youtubeUsage.value);
    pendingYtDelta.date = currentDate;
    pendingYtDelta.used = 0;
    pendingYtDelta.liveChatCalls = 0;
    pendingYtDelta.videoCalls = 0;
    pendingYtDelta.channelCalls = 0;
    if (ytFlushTimer) {
      clearTimeout(ytFlushTimer);
      ytFlushTimer = null;
    }
    if (activeYtUnsub) {
      bindYoutubeDateListener(currentDate);
    }
    logger.log(`🗓️ YouTube Quota Date rolled over: ${prevDate} -> ${currentDate} (00:00 PT)`);
    return true;
  }

  async function flushYoutubeUsage() {
    if (ytFlushTimer) {
      clearTimeout(ytFlushTimer);
      ytFlushTimer = null;
    }
    const dUsed = pendingYtDelta.used;
    const dChat = pendingYtDelta.liveChatCalls;
    const dVid = pendingYtDelta.videoCalls;
    const dChan = pendingYtDelta.channelCalls;
    const dateKey = pendingYtDelta.date;
    if (dUsed <= 0 && dChat <= 0 && dVid <= 0 && dChan <= 0) return;

    pendingYtDelta.used = 0;
    pendingYtDelta.liveChatCalls = 0;
    pendingYtDelta.videoCalls = 0;
    pendingYtDelta.channelCalls = 0;

    try {
      await runTransaction(dbRef(db, `settings/youtubeUsage/${dateKey}`), (current) => {
        const base = normalizeYoutubeUsage(current, dateKey);
        return {
          date: dateKey,
          used: base.used + dUsed,
          liveChatCalls: base.liveChatCalls + dChat,
          videoCalls: base.videoCalls + dVid,
          channelCalls: base.channelCalls + dChan,
          updatedAt: Date.now(),
        };
      });
    } catch (e) {
      if (pendingYtDelta.date === dateKey) {
        pendingYtDelta.used += dUsed;
        pendingYtDelta.liveChatCalls += dChat;
        pendingYtDelta.videoCalls += dVid;
        pendingYtDelta.channelCalls += dChan;
      }
      logger.warn("Failed to sync YouTube quota usage to Firebase:", e);
    }
  }

  function recordYoutubeUsage(type = "videos", customUnits = null) {
    const units = Math.max(
      0,
      Math.round(Number(customUnits !== null ? customUnits : YOUTUBE_API_COSTS[type] ?? 1) || 0)
    );
    if (units === 0) return;

    ensureCurrentYoutubeQuotaDate();
    const currentDate = getCurrentYoutubeQuotaDate();
    const current = normalizeYoutubeUsage(youtubeUsage.value, currentDate);
    current.used += units;
    if (type === "liveChat") current.liveChatCalls += 1;
    else if (type === "channels") current.channelCalls += 1;
    else current.videoCalls += 1;
    current.updatedAt = Date.now();
    youtubeUsage.value = current;
    saveStoredYoutubeUsage(current);

    if (pendingYtDelta.date !== currentDate) {
      pendingYtDelta.date = currentDate;
      pendingYtDelta.used = 0;
      pendingYtDelta.liveChatCalls = 0;
      pendingYtDelta.videoCalls = 0;
      pendingYtDelta.channelCalls = 0;
    }
    pendingYtDelta.used += units;
    if (type === "liveChat") pendingYtDelta.liveChatCalls += 1;
    else if (type === "channels") pendingYtDelta.channelCalls += 1;
    else pendingYtDelta.videoCalls += 1;

    if (!ytFlushTimer) {
      ytFlushTimer = setTimeout(() => {
        flushYoutubeUsage();
      }, 5000);
    }
  }

  function initYoutubeUsageListener() {
    ensureCurrentYoutubeQuotaDate();
    const currentDate = getCurrentYoutubeQuotaDate();
    bindYoutubeDateListener(currentDate);
    if (activeYtRolloverTimer) {
      clearInterval(activeYtRolloverTimer);
    }
    const timer = setInterval(() => {
      ensureCurrentYoutubeQuotaDate();
    }, 60000);
    activeYtRolloverTimer = timer;
    return () => {
      clearInterval(timer);
      if (activeYtRolloverTimer === timer) {
        activeYtRolloverTimer = null;
      }
      if (ytFlushTimer) {
        clearTimeout(ytFlushTimer);
        ytFlushTimer = null;
      }
      if (activeYtUnsub) {
        activeYtUnsub();
        activeYtUnsub = null;
      }
      activeYtBoundDate = null;
    };
  }

  async function setYoutubeUsageCalibration(usedUnits) {
    const currentDate = getCurrentYoutubeQuotaDate();
    pendingYtDelta.date = currentDate;
    pendingYtDelta.used = 0;
    pendingYtDelta.liveChatCalls = 0;
    pendingYtDelta.videoCalls = 0;
    pendingYtDelta.channelCalls = 0;
    if (ytFlushTimer) {
      clearTimeout(ytFlushTimer);
      ytFlushTimer = null;
    }
    const prev = normalizeYoutubeUsage(youtubeUsage.value, currentDate);
    const nextUsed = Math.max(0, Math.round(Number(usedUnits) || 0));
    const next = {
      date: currentDate,
      used: nextUsed,
      liveChatCalls: nextUsed === 0 ? 0 : prev.liveChatCalls,
      videoCalls: nextUsed === 0 ? 0 : prev.videoCalls,
      channelCalls: nextUsed === 0 ? 0 : prev.channelCalls,
      updatedAt: Date.now(),
    };
    youtubeUsage.value = next;
    saveStoredYoutubeUsage(next);
    try {
      await update(dbRef(db), { [`settings/youtubeUsage/${currentDate}`]: next });
    } catch (e) {
      logger.warn("Failed to save YouTube usage calibration:", e);
    }
  }

  async function resetYoutubeUsageDay() {
    await setYoutubeUsageCalibration(0);
  }

  return {
    isConnected,
    currentVideoId,
    viewerCount,
    peakViewerCount,
    totalViewCount,
    viewerStatsVideoId,
    applyViewerStats,
    resetViewerStats,
    subscriberCount, // ✅ Export
    liveTitle,
    isLiveFinished,
    isAway,
    isSoundOn, // ✅ Export
    isHost, // ✅ Export
    activeHostId, // ✅ Export
    hostTakeoverEvent, // ✅ Export
    activePriceDetectorId, // ✅ Export
    isPriceDetector, // ✅ Export
    statusDb,
    statusApi,
    statusChat,

    currentKeyIndex,
    myDeviceId,
    version,
    setStatus,
    initHostListener, // ✅ Export
    claimHost, // ✅ Export
    releaseHost, // ✅ Export
    initPriceDetectorListener, // ✅ Export
    setPriceDetectorState, // ✅ Export
    assignOptimalTtsKey, // ✅ Export
    updatePresenceTtsKey, // ✅ Export
    googleApiKey, // ✅ Export (only in Cloud-enabled builds)
    googleCloudTtsEnabled,
    useOnlineTts, // ✅ Export
    ttsVoiceMode, // ✅ Export
    googleVoiceName, // ✅ Export
    cycleTtsMode, // ✅ Export
    activeKeyIndex, // ✅ Export
    ttsUsage,
    ttsAutoSwitchEnabled,
    ttsAutoSwitchEvent,
    chirp3QuotaStatus,
    standardQuotaStatus,
    activeQuotaStatus,
    recordTtsUsage,
    flushTtsUsage,
    initTtsUsageListener,
    setTtsUsageCalibration,
    resetTtsUsageMonth,
    setTtsAutoSwitchEnabled,
    evaluateTtsQuotaAutoSwitch,
    ensureCurrentQuotaMonth,
    youtubeUsage,
    youtubeQuotaStatus,
    recordYoutubeUsage,
    flushYoutubeUsage,
    initYoutubeUsageListener,
    ensureCurrentYoutubeQuotaDate,
    setYoutubeUsageCalibration,
    resetYoutubeUsageDay,
    shippingCycle, // ✅ Export
    initShippingCycleListener, // ✅ Export
    setShippingCycle, // ✅ Export
    isChatCollapsed, // ✅ Export
    toggleChatCollapse, // ✅ Export
    setChatCollapsed, // ✅ Export
    chatBridge, // ✅ Export
    updateChatBridgeStatus, // ✅ Export
  };
});

