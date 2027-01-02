<template>
  <div class="app-container">
    <!-- 🍋 Minimalist Splash while checking Firebase auth session -->
    <AuthSplash v-if="!authStore.authReady" />

    <!-- 🔒 High-Security Authentication Gate -->
    <AuthGate v-else-if="!authStore.isAuthenticated" />

    <!-- Protected Application Views -->
    <template v-else>
      <Header />
      <UpdatePrompt />

      <div v-if="systemStore.isAway" class="away-banner">
        <div class="away-content">
          <div class="away-icon">🌙</div>
          <div class="away-text">
            <div class="away-title">แอดมินพาลูกนอน</div>
            <div class="away-subtitle">
              กรุณารอสักครู่ หรือส่งข้อความทักทายไว้ค่ะ
            </div>
          </div>
          <span class="away-timer">{{ awayTimer }}</span>
          <button class="away-btn" @click="closeAwayMode">
            <i class="fa-solid fa-check"></i> ลูกหลับแล้ว
          </button>
        </div>
      </div>

      <!-- 📱 Mobile Monitor Switcher (<= 900px: Full-width readable Stock vs Live Chat) -->
      <div class="mobile-pane-tabs" role="tablist" aria-label="สลับหน้าจอแสดงผล">
        <button
          type="button"
          role="tab"
          :aria-selected="mobilePane === 'stock'"
          class="mobile-pane-tab"
          :class="{ active: mobilePane === 'stock' }"
          @click="mobilePane = 'stock'"
        >
          <i class="fa-solid fa-table-cells"></i>
          <span>สินค้า ({{ stockStore.soldCount }}/{{ stockStore.stockSize }})</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="mobilePane === 'chat'"
          class="mobile-pane-tab"
          :class="{ active: mobilePane === 'chat' }"
          @click="mobilePane = 'chat'"
        >
          <i class="fa-solid fa-comments"></i>
          <span>แชทสด</span>
          <span v-if="systemStore.isConnected" class="mobile-live-dot" aria-hidden="true"></span>
        </button>
      </div>

      <div
        class="app-layout"
        :class="{
          'chat-collapsed': systemStore.isChatCollapsed,
          'mobile-show-chat': mobilePane === 'chat',
        }"
      >
        <div class="left-column">
          <div class="main-container">
            <StockGrid />
            <Dashboard v-if="showDashboard" @close="showDashboard = false" />
            <HistoryModal v-if="showHistory" @close="showHistory = false" />
            <ShippingManager v-if="showShippingManager" @close="showShippingManager = false" />
            <PhoneticManager v-if="showPhoneticManager" @close="showPhoneticManager = false" />
          </div>
          <NoteBanner />
          <ProductPhotoToast />
        </div>
        <ChatPanel />

        <!-- 🚀 Floating Modern Expand Tab (Visible when Chat is Collapsed) -->
        <button
          v-if="systemStore.isChatCollapsed"
          type="button"
          class="chat-expand-floating-tab"
          @click="systemStore.toggleChatCollapse"
          title="คลิกเพื่อเปิดช่องแชทสด (Live Chat) หรือกด Alt + C"
        >
          <div class="floating-tab-glow"></div>
          <div class="floating-tab-inner">
            <i class="fa-solid fa-angles-left arrow-icon"></i>
            <i class="fa-solid fa-comments chat-bubble-icon"></i>
            <span class="floating-tab-text">แชทสด</span>
            <span
              v-if="chatStore.unreadCollapsedCount > 0"
              class="floating-tab-badge"
              :title="`มี ${chatStore.unreadCollapsedCount} ข้อความใหม่ขณะซ่อนแชท`"
            >
              {{ chatStore.unreadCollapsedCount > 99 ? '99+' : chatStore.unreadCollapsedCount }}
            </span>
          </div>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, provide, watch, defineAsyncComponent } from "vue";
import { useAuthStore } from "./stores/auth";
import Swal from "sweetalert2";
import { useSystemStore } from "./stores/system";
import { useStockStore } from "./stores/stock";
import { useChatStore } from "./stores/chat";
import { useNicknameStore } from "./stores/nickname";
import { ref as dbRef, onValue, onDisconnect, set, remove, get, update } from "firebase/database";
import { db } from "./composables/useFirebase";
import { fetchYouTubeVideoViewerStats } from "./composables/useYouTube";
import { logger } from "./utils/logger"; // ✅ Import Logger
import { useAwayMode } from "./composables/useAwayMode";
import { useAutoCleanup } from "./composables/useAutoCleanup"; // ✅ Import Auto Cleanup

import { usePullToRefresh } from "./composables/usePullToRefresh"; // ✅ Import Pull to Refresh
import { ttsService } from "./services/TextToSpeech"; // ✅ Import TTS Service
import {
  BRIDGE_EXT_SOURCE,
  BRIDGE_WEB_SOURCE,
  shouldAcceptBridgeMessage,
  normalizeBridgeChatPayload,
  parseViewerCountText,
  shouldAcceptBridgeMeta,
  shouldApplyBridgeLiveTitle,
} from "./utils/chatBridgeUtils";
import { useAudio } from "./composables/useAudio"; // ✅ Import useAudio
import Header from "./components/Header.vue";
import StockGrid from "./components/StockGrid.vue";
import ChatPanel from "./components/ChatPanel.vue";
import UpdatePrompt from "./components/UpdatePrompt.vue"; // ✅ Import PWA Update Prompt
import NoteBanner from "./components/NoteBanner.vue"; // ✅ Import Note Banner
import ProductPhotoToast from "./components/ProductPhotoToast.vue"; // 📸 Bottom-left live product photo popup
import AuthSplash from "./components/AuthSplash.vue"; // 🍋 Lightweight synchronous splash while authReady is false
import { useVoiceLearningStore } from "./stores/voiceLearning";
import { useCustomerStore } from "./stores/customer";
import { syncDeliveryCustomerForOwner } from "./utils/deliverySync";
import { useDeliveryReconciliation } from "./composables/useDeliveryReconciliation";
import { useBlacklistStore } from "./stores/blacklist";
import { useChatProcessor } from "./composables/useChatProcessor";

// 🚀 Performance: Lazy load AuthGate & heavy modals on demand via defineAsyncComponent
const AuthGate = defineAsyncComponent(() => import("./components/AuthGate.vue"));
const Dashboard = defineAsyncComponent(() => import("./components/Dashboard.vue"));
const HistoryModal = defineAsyncComponent(() => import("./components/HistoryModal.vue"));
const ShippingManager = defineAsyncComponent(() => import("./components/ShippingManager.vue"));
const PhoneticManager = defineAsyncComponent(() => import("./components/PhoneticManager.vue"));

const authStore = useAuthStore();
const systemStore = useSystemStore();
const stockStore = useStockStore();
const chatStore = useChatStore();
const nicknameStore = useNicknameStore();
const voiceLearningStore = useVoiceLearningStore();
const customerStore = useCustomerStore();
const blacklistStore = useBlacklistStore();

// ✅ Global Watcher: Silence immediately when Sound is toggled OFF
watch(
  () => systemStore.isSoundOn,
  (isOn) => {
    if (!isOn) {
      logger.info(
        "🔇 Sound turned OFF - Silencing immediately (App Singleton).",
      );
      const { resetVoice } = useAudio();
      resetVoice();
    }
  },
);

// ✅ Use Away Mode Composable
const { awayTimer, closeAwayMode, initAwayListener } = useAwayMode();

// ✅ Use Auto Cleanup Composable
const { initAutoCleanup } = useAutoCleanup();

// ✅ Enable Pull to Refresh for PWA (must be at setup scope for lifecycle hooks)
usePullToRefresh();

const showDashboard = ref(false);
const mobilePane = ref("stock");
const showHistory = ref(false);
const showShippingManager = ref(false);
const showPhoneticManager = ref(false);

// ✅ Top-level cleanup array for reliable lifecycle management (Vue 3 safe)
const cleanupFns = [];

// Provide functions for child components
provide("openDashboard", () => (showDashboard.value = true));
provide("openHistory", () => (showHistory.value = true));
provide("openShippingManager", () => (showShippingManager.value = true));
provide("openPhoneticManager", () => (showPhoneticManager.value = true));

// ✅ Active Price Detector Voice Listener Watcher
const { initManowPriceVoiceListener, processMessage } = useChatProcessor();
let voiceListenerUnsub = null;

watch(
  () => [systemStore.currentVideoId, systemStore.isPriceDetector, authStore.isAuthenticated],
  ([vid, isDetector, isAuth]) => {
    if (voiceListenerUnsub) {
      voiceListenerUnsub();
      voiceListenerUnsub = null;
    }
    if (isAuth && isDetector && vid && vid !== "demo") {
      logger.info(`🎙️ [Active Price Detector] Starting voice listener for video: ${vid}`);
      voiceListenerUnsub = initManowPriceVoiceListener(vid);
    }
  },
  { immediate: true }
);

let listenerGeneration = 0;
function stopAppListeners() {
  ++listenerGeneration;
  cleanupFns.splice(0).forEach(fn => fn?.());
  stockStore.stopStockSync();
}

function startAppListeners() {
  stopAppListeners();
  const version = listenerGeneration;
  // ✅ Initialize Listeners (Capture cleanup functions)
  const unsubNick = nicknameStore.initNicknameListener();
  if (unsubNick) cleanupFns.push(unsubNick);

  const unsubStock = stockStore.connectToStock("demo");
  if (unsubStock) cleanupFns.push(unsubStock);

  const unsubAway = initAwayListener(); // ✅ Init Away Mode Listener
  if (unsubAway) cleanupFns.push(unsubAway);

  // ✅ Auto Cleanup (Async initialization)
  initAutoCleanup().then((cleanup) => {
    if (version !== listenerGeneration) cleanup?.();
    else if (cleanup) cleanupFns.push(cleanup);
  });

  const unsubHost = systemStore.initHostListener(); // ✅ Init Host Listener
  if (unsubHost) cleanupFns.push(unsubHost);

  const unsubDetector = systemStore.initPriceDetectorListener(); // ✅ Init Price Detector Listener
  if (unsubDetector) cleanupFns.push(unsubDetector);

  const unsubShippingCycle = systemStore.initShippingCycleListener(); // ✅ Init Shipping Cycle Listener
  if (unsubShippingCycle) cleanupFns.push(unsubShippingCycle);

  const unsubVoiceLearning = voiceLearningStore.initVoicePatterns(); // ✅ Init Voice Patterns Self-Learning
  if (unsubVoiceLearning) cleanupFns.push(unsubVoiceLearning);

  const unsubCustomers = customerStore.initCustomerListeners(); // ✅ Init Shared Customer & Address Book Store
  if (unsubCustomers) cleanupFns.push(unsubCustomers);

  const unsubBlacklist = blacklistStore.initBlacklistListener(); // ✅ Init Shared Blacklist Store
  if (unsubBlacklist) cleanupFns.push(unsubBlacklist);

  const unsubTtsUsage = systemStore.initTtsUsageListener(); // ✅ Init Shared Monthly TTS Quota Sync
  if (unsubTtsUsage) cleanupFns.push(unsubTtsUsage);

  const unsubYtUsage = systemStore.initYoutubeUsageListener(); // ✅ Init Shared Daily YouTube API Quota Sync
  if (unsubYtUsage) cleanupFns.push(unsubYtUsage);


  // ✅ Reset Connection State (Ensure YouTube starts disconnected)
  systemStore.isConnected = false;
  systemStore.statusApi = "idle";
  systemStore.statusChat = "idle";

  // ✅ Track connection and auth state separately
  const isDbConnected = ref(false);
  let presenceCleanup = null;

  // ✅ Setup presence only when BOTH conditions are met (single active cleanup handle)
  function setupPresence() {
    if (isDbConnected.value && authStore.isAuthenticated) {
      if (presenceCleanup) {
        presenceCleanup();
        presenceCleanup = null;
      }
      const myConnectionRef = dbRef(db, `presence/${systemStore.myDeviceId}`);
      set(myConnectionRef, {
        online: true,
        lastSeen: Date.now(),
        ttsKey: systemStore.activeKeyIndex, // ✅ Set initial TTS key status
      }).then(() => {
        // ✅ After presence is registered, balance the TTS keys among active devices
        systemStore.assignOptimalTtsKey();
      }).catch((err) => console.error("Presence error:", err));

      const disconnect = onDisconnect(myConnectionRef);
      disconnect.remove().catch(err => logger.warn('Presence disconnect setup failed:', err));
      presenceCleanup = () => {
        disconnect.cancel().catch(() => {});
        remove(myConnectionRef).catch(() => {});
      };
      logger.info("✅ Presence setup complete");
    }
  }
  cleanupFns.push(() => {
    if (presenceCleanup) {
      presenceCleanup();
      presenceCleanup = null;
    }
  });

  // ✅ Firebase Connection Status
  let hasConnectedOnce = false;
  const connectedRef = dbRef(db, ".info/connected");
  const unsubConnected = onValue(connectedRef, (snap) => {
    const isOnline = snap.val() === true;

    if (isOnline) {
      hasConnectedOnce = true;
      systemStore.statusDb = "ok";
      logger.log("✅ Firebase Connected");
      isDbConnected.value = true;
      setupPresence();
    } else {
      systemStore.statusDb = "err";
      isDbConnected.value = false;

      // Only log warning if we were previously connected
      if (hasConnectedOnce) {
        logger.warn("❌ Firebase Disconnected");
      } else {
        // Silent debug log for initial connecting state
        console.debug("⏳ Connecting to Firebase...");
      }
    }
  });
  cleanupFns.push(unsubConnected);

  // System Listeners
  let viewerFallbackGeneration = 0;
  const loadSavedViewerStatsForVideo = async (vid) => {
    const reqGen = ++viewerFallbackGeneration;
    try {
      const snap = await get(dbRef(db, `history/${vid}`));
      if (reqGen !== viewerFallbackGeneration || systemStore.currentVideoId !== vid) return;

      const hist = snap.exists() ? snap.val() : null;
      const savedPeak = Number(hist?.peakViewers) || 0;
      const savedLast = Number(hist?.lastViewers) || 0;
      const savedViews = Number(hist?.viewCount) || 0;

      if (savedPeak > 0 || savedViews > 0) {
        systemStore.applyViewerStats(vid, {
          concurrent: systemStore.isLiveFinished ? 0 : (systemStore.isConnected ? systemStore.viewerCount : savedLast),
          peak: savedPeak,
          totalViews: savedViews,
        });
      }

      // If this video has no saved YouTube viewCount yet (e.g. a live that ended before tracking),
      // do a single lightweight YouTube API lookup and cache it in history/{vid}.
      if (savedViews === 0 && !systemStore.isConnected) {
        const fetched = await fetchYouTubeVideoViewerStats(vid);
        if (!fetched || reqGen !== viewerFallbackGeneration || systemStore.currentVideoId !== vid) return;
        if (fetched.concurrent > 0 || fetched.totalViews > 0) {
          systemStore.applyViewerStats(vid, {
            concurrent: fetched.isLive ? fetched.concurrent : 0,
            peak: fetched.concurrent,
            totalViews: fetched.totalViews,
          });
          const payload = {};
          if (fetched.totalViews > 0) payload.viewCount = fetched.totalViews;
          if (fetched.concurrent > 0 && fetched.concurrent > savedPeak) {
            payload.peakViewers = fetched.concurrent;
            payload.lastViewers = fetched.concurrent;
          }
          if (Object.keys(payload).length > 0) {
            update(dbRef(db, `history/${vid}`), payload).catch(() => {});
          }
        }
      }
    } catch (err) {
      logger.warn("Error loading viewer stats for video:", vid, err);
    }
  };

  const unsubActiveVideo = onValue(dbRef(db, "system/activeVideo"), (snap) => {
    const vid = snap.val();
    if (vid && vid !== "demo") {
      const changed = systemStore.currentVideoId !== vid;
      systemStore.currentVideoId = vid;
      stockStore.connectToStock(vid);
      if (changed || systemStore.viewerStatsVideoId !== vid) {
        loadSavedViewerStatsForVideo(vid);
      }
    } else {
      systemStore.currentVideoId = "";
      systemStore.liveTitle = "รอกระแสข้อมูล...";
      systemStore.isLiveFinished = false;
      systemStore.resetViewerStats();
      stockStore.stopStockSync();
    }
  });
  cleanupFns.push(unsubActiveVideo);

  const unsubViewerStats = onValue(dbRef(db, "system/viewerStats"), (snap) => {
    const stats = snap.val();
    if (!stats || !stats.videoId) return;
    if (systemStore.currentVideoId && stats.videoId === systemStore.currentVideoId) {
      systemStore.applyViewerStats(stats.videoId, {
        concurrent: stats.isLive && !systemStore.isLiveFinished ? stats.concurrent : 0,
        peak: stats.peak,
        totalViews: stats.totalViews,
      });
    }
  });
  cleanupFns.push(unsubViewerStats);

  const unsubActiveVideoTitle = onValue(dbRef(db, "system/activeVideoTitle"), (snap) => {
    const title = snap.val();
    if (title && systemStore.currentVideoId && systemStore.currentVideoId !== "demo") {
      systemStore.liveTitle = title;
    } else if (!systemStore.currentVideoId || systemStore.currentVideoId === "demo") {
      systemStore.liveTitle = "รอกระแสข้อมูล...";
    }
  });
  cleanupFns.push(unsubActiveVideoTitle);

  const unsubIsLiveFinished = onValue(dbRef(db, "system/isLiveFinished"), (snap) => {
    if (systemStore.currentVideoId && systemStore.currentVideoId !== "demo") {
      systemStore.isLiveFinished = snap.val() === true;
    } else {
      systemStore.isLiveFinished = false;
    }
  });
  cleanupFns.push(unsubIsLiveFinished);

  // ✅ Global defaultStockSize listener keeps all devices synced even before a live connects
  const unsubDefaultStockSize = stockStore.initDefaultStockSizeListener();
  if (unsubDefaultStockSize) cleanupFns.push(unsubDefaultStockSize);

  // ✅ Per-video stockSize listener is handled inside connectToStock()

}

let lastBridgeMetaWriteSig = "";

function postBridgeAck(extra = {}) {
  try {
    window.postMessage(
      {
        source: BRIDGE_WEB_SOURCE,
        type: "BRIDGE_ACK",
        payload: {
          currentVideoId: systemStore.currentVideoId || "",
          liveTitle: systemStore.liveTitle || "",
          isConnected: systemStore.isConnected === true,
          isAuthenticated: authStore.isAuthenticated === true,
          needsBoard: !systemStore.currentVideoId || systemStore.currentVideoId === "demo",
          supportsBatch: true,
          ...extra,
        },
      },
      window.location.origin,
    );
  } catch {
    // ignore postMessage restrictions
  }
}

async function handleChatBridgeMessage(event) {
  if (event.source !== window) return;
  const msg = event.data;
  if (!msg || msg.source !== BRIDGE_EXT_SOURCE) return;

  if (msg.type === "BRIDGE_STATUS" || msg.type === "BRIDGE_PING") {
    const p = msg.payload || {};
    systemStore.updateChatBridgeStatus({
      connected: p.connected !== false,
      mode: p.mode || systemStore.chatBridge.mode || "auto",
      ytTabCount: Number(p.ytTabCount) || 0,
    });
    postBridgeAck();
    return;
  }

  if (msg.type === "YT_LIVE_META") {
    const payload = msg.payload || {};
    const targetVideoId = systemStore.currentVideoId;
    const decision = shouldAcceptBridgeMeta({
      payload,
      currentVideoId: targetVideoId,
      isYouTubeApiConnected: systemStore.isConnected,
      isAuthenticated: authStore.isAuthenticated,
    });
    if (!decision.ok) return;

    const fbUpdates = {};
    const cleanTitle = String(payload.title || "").trim();
    if (shouldApplyBridgeLiveTitle(systemStore.liveTitle, cleanTitle, targetVideoId)) {
      systemStore.liveTitle = cleanTitle;
      fbUpdates["system/activeVideoTitle"] = cleanTitle;
      fbUpdates[`history/${targetVideoId}/title`] = cleanTitle;
    }

    const parsedConcurrent = parseViewerCountText(payload.concurrent);
    if (parsedConcurrent !== null && !systemStore.isLiveFinished) {
      const prevPeak = systemStore.viewerStatsVideoId === targetVideoId ? systemStore.peakViewerCount : 0;
      const nextPeak = Math.max(prevPeak, parsedConcurrent);
      const prevViews = systemStore.viewerStatsVideoId === targetVideoId ? systemStore.totalViewCount : 0;

      systemStore.applyViewerStats(targetVideoId, {
        concurrent: parsedConcurrent,
        peak: nextPeak,
        totalViews: prevViews,
      });

      fbUpdates["system/viewerStats"] = {
        videoId: targetVideoId,
        concurrent: parsedConcurrent,
        peak: nextPeak,
        totalViews: prevViews,
        isLive: true,
        source: "extension-bridge",
        updatedAt: Date.now(),
      };
      if (nextPeak > 0) {
        fbUpdates[`history/${targetVideoId}/peakViewers`] = nextPeak;
        fbUpdates[`history/${targetVideoId}/lastViewers`] = parsedConcurrent;
      }
    }

    if (Object.keys(fbUpdates).length > 0) {
      const writeSig = `${targetVideoId}|${fbUpdates["system/activeVideoTitle"] || ""}|${parsedConcurrent ?? ""}|${fbUpdates[`history/${targetVideoId}/peakViewers`] ?? ""}`;
      if (writeSig !== lastBridgeMetaWriteSig) {
        lastBridgeMetaWriteSig = writeSig;
        update(dbRef(db), fbUpdates).catch((err) =>
          logger.warn("Bridge live meta sync warning:", err),
        );
      }
    }
    return;
  }

  if (msg.type === "YT_CHAT_MESSAGE" || msg.type === "YT_CHAT_BATCH") {
    const rawList =
      msg.type === "YT_CHAT_BATCH"
        ? (Array.isArray(msg.payload) ? msg.payload : [])
        : [msg.payload];

    const targetVideoId = systemStore.currentVideoId;
    const queued = [];

    // Enqueue all messages synchronously in exact chronological/FIFO order into useChatProcessor
    for (const rawPayload of rawList) {
      const payload = rawPayload || {};
      const decision = shouldAcceptBridgeMessage({
        payload,
        currentVideoId: targetVideoId,
        isYouTubeApiConnected: systemStore.isConnected,
        isAuthenticated: authStore.isAuthenticated,
      });

      if (!decision.ok) {
        postBridgeAck({ lastRejectReason: decision.reason, lastMessageId: payload.id || "" });
        continue;
      }

      const item = normalizeBridgeChatPayload(payload);
      if (!item) continue;

      queued.push({
        item,
        mode: payload.mode || systemStore.chatBridge.mode,
        promise: processMessage(item, targetVideoId),
      });
    }

    if (queued.length === 0) return;

    const results = await Promise.allSettled(queued.map((q) => q.promise));
    let acceptedCount = 0;
    let lastAcceptedId = "";
    results.forEach((res, idx) => {
      if (res.status === "fulfilled") {
        acceptedCount++;
        lastAcceptedId = queued[idx].item.id;
      } else {
        logger.error("Chat bridge processing error:", res.reason);
      }
    });

    if (acceptedCount > 0) {
      systemStore.updateChatBridgeStatus({
        connected: true,
        mode: queued[queued.length - 1].mode,
        receivedCount: (systemStore.chatBridge.receivedCount || 0) + acceptedCount,
      });
      postBridgeAck({ acceptedMessageId: lastAcceptedId, acceptedCount });
    }
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalHotkeys);
  window.addEventListener("message", handleChatBridgeMessage);
  postBridgeAck();
  const stopAuthWatch = watch(() => authStore.isAuthenticated, allowed => {
    if (allowed) startAppListeners();
    else stopAppListeners();
    postBridgeAck();
  }, { immediate: true });
  const stopBoardWatch = watch(
    () => [systemStore.currentVideoId, systemStore.isConnected, systemStore.liveTitle],
    () => postBridgeAck(),
  );
  // Keep the auth watcher outside the protected-listener cleanup list.
  stopAuthWatchOnUnmount = () => {
    stopAuthWatch?.();
    stopBoardWatch?.();
  };
});
let stopAuthWatchOnUnmount = null;

function handleGlobalHotkeys(e) {
  if (!authStore.isAuthenticated) return;
  const activeEl = document.activeElement;
  const isTyping = activeEl && (
    activeEl.tagName === "INPUT" ||
    activeEl.tagName === "TEXTAREA" ||
    activeEl.isContentEditable
  );

  // 1. ESC: Close Modals
  if (e.key === "Escape") {
    if (showDashboard.value || showHistory.value || showShippingManager.value || showPhoneticManager.value) {
      showDashboard.value = false;
      showHistory.value = false;
      showShippingManager.value = false;
      showPhoneticManager.value = false;
      e.preventDefault();
      return;
    }
  }

  if (isTyping) return;

  // 2. Shift + M: Toggle Sound (Mute/Unmute)
  if (e.shiftKey && (e.key === "M" || e.key === "m")) {
    systemStore.isSoundOn = !systemStore.isSoundOn;
    e.preventDefault();
    return;
  }

  // 3. Shift + F: Focus YouTube Video ID Input
  if (e.shiftKey && (e.key === "F" || e.key === "f")) {
    const ytInput = document.getElementById("yt-video-id-input");
    if (ytInput) {
      ytInput.focus();
      ytInput.select();
    }
    e.preventDefault();
    return;
  }

  // 4. ? or F1: Open Keyboard Shortcuts Cheat Sheet
  if (e.key === "?" || (e.shiftKey && e.key === "/") || e.key === "F1") {
    window.dispatchEvent(new CustomEvent("open-shortcuts-modal"));
    e.preventDefault();
    return;
  }

  // 4. Alt + C (or Alt + ฉ): Toggle Live Chat Panel (Show / Hide)
  if ((e.altKey && (e.key === "c" || e.key === "C" || e.key === "ฉ")) || (e.shiftKey && !e.ctrlKey && (e.key === "C" || e.key === "c"))) {
    systemStore.toggleChatCollapse();
    e.preventDefault();
    return;
  }
}

// ✅ Register Cleanup at top level (Vue 3 safe)
onUnmounted(() => {
  logger.info("♻️ Cleaning up App.vue listeners...");
  window.removeEventListener("keydown", handleGlobalHotkeys);
  window.removeEventListener("message", handleChatBridgeMessage);
  if (voiceListenerUnsub) {
    voiceListenerUnsub();
    voiceListenerUnsub = null;
  }
  stopAuthWatchOnUnmount?.();
  stopAppListeners();
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
});

// ✅ Watcher: เมื่อผู้ใช้ Logout ให้ปิด modals, audio queue, และสถานะการเชื่อมต่อทันที (presence ถูกล้างแบบไม่ชนกันใน stopAppListeners)
watch(
  () => authStore.isAuthenticated,
  (isAuth) => {
    if (!isAuth) {
      logger.info("🚪 User logged out: Cleaning up modals, audio, and live state...");

      // 1. ปิด Modal ทั้งหมด และปิด SweetAlert2 ทันที
      showDashboard.value = false;
      showHistory.value = false;
      showShippingManager.value = false;
      showPhoneticManager.value = false;
      if (typeof Swal !== "undefined" && Swal.isVisible()) {
        Swal.close();
      }

      // 2. รีเซ็ตเสียงพูดที่ค้างอยู่
      try {
        const { resetVoice } = useAudio();
        resetVoice();
      } catch (e) {}

      // 3. รีเซ็ตสถานะ YouTube Live
      systemStore.isConnected = false;
      systemStore.statusApi = "idle";
      systemStore.statusChat = "idle";
    }
  }
);

// Reconcile only changed owners, with booking items grouped in one stock pass.
useDeliveryReconciliation({
  stock: () => stockStore.stockData,
  customers: () => customerStore.deliveryCustomersRaw,
  videoId: () => systemStore.currentVideoId,
  authorized: () => authStore.isAuthenticated,
  stockLoaded: () => stockStore.loadedVideoId === systemStore.currentVideoId,
  sync: syncDeliveryCustomerForOwner,
  onFailure: name => Swal.fire({
    icon: "warning", title: "ซิงก์ยอดจัดส่งไม่สำเร็จ",
    text: `กรุณาตรวจสอบยอดของ ${name} ในหน้าจัดส่ง`,
  }),
});

</script>

<style>
/* style.css loaded via main.js */

.app-container {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;

  /* iOS Safe Area Support */
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
  padding-bottom: env(safe-area-inset-bottom);
  padding-top: env(safe-area-inset-top);
}
/* .away-banner styles are defined in src/assets/style.css (single source of truth) */
</style>
