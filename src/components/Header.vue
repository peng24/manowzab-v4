<template>
  <div class="header">
    <div class="header-controls">
      <div class="brand-emblem" title="Manowzab Command Center">
        <span class="brand-emblem-dot" aria-hidden="true"></span>
        <span class="brand-emblem-text">มะนาวแซ่บ</span>
      </div>
      <div class="status-cluster">
        <span
          :class="['status-item', systemStore.statusDb]"
          :title="getStatusTitle('db')"
        >
          <span :class="['status-led', systemStore.statusDb]"></span>
          <i class="fa-solid fa-database"></i>
        </span>
        <span
          :class="['status-item', systemStore.statusApi]"
          :title="getStatusTitle('api')"
        >
          <span :class="['status-led', systemStore.statusApi]"></span>
          <i class="fa-brands fa-youtube"></i>
        </span>
        <span
          :class="['status-item', systemStore.statusChat]"
          :title="getStatusTitle('chat')"
        >
          <span :class="['status-led', systemStore.statusChat]"></span>
          <i class="fa-solid fa-comments"></i>
        </span>
        <button
          type="button"
          :class="['role-indicator', `is-${deviceRoleDisplay.mode}`]"
          :title="deviceRoleDisplay.tooltip"
          @click="openTtsQuotaModal('youtube')"
        >
          <i :class="deviceRoleDisplay.icon"></i>
          <span>{{ deviceRoleDisplay.label }}</span>
        </button>
        <span
          class="version-badge"
          :title="getVersionTooltip()"
          @click="showChangelog"
          style="cursor: pointer; margin-left: 5px;"
        >
          {{ systemStore.version }}
        </span>
        <button
          v-if="appUpdate.isHeaderBadgeVisible.value"
          type="button"
          class="header-update-pill"
          :class="{ 'is-live': systemStore.isConnected }"
          @click="appUpdate.restoreBanner()"
          :title="headerUpdateTooltip"
        >
          <i class="fa-solid fa-cloud-arrow-down"></i>
          <span>{{ headerUpdateCopy.pillLabel }}</span>
        </button>
      </div>

      <!-- 🚚 Shipping Cycle Badge Button (Replaces History button) -->
      <button
        class="btn btn-shipping-cycle"
        @click="openShippingManager"
        :title="`🚚 รอบจัดส่งหลัก: ${shippingCycleLabel} (คลิกเพื่อเปิดรายการจัดส่ง)`"
      >
        <span class="cycle-icon-pill">
          <i class="fa-solid fa-truck-fast"></i>
        </span>
        <span class="cycle-text-content">
          <span class="cycle-title-small">รอบจัดส่ง</span>
          <span class="cycle-date-main">{{ shippingCycleLabel }}</span>
        </span>
        <i class="fa-solid fa-chevron-right cycle-arrow"></i>
      </button>

      <!-- Hero Connect Container -->
      <div :class="['hero-connect-container', { connected: systemStore.isConnected }]">
        <i class="fa-brands fa-youtube" style="color: #ff0000; margin-right: 6px; font-size: 1.1em;"></i>
        <input
          id="yt-video-id-input"
          type="text"
          v-model="videoId"
          class="input-id"
          placeholder="YouTube Video ID"
          @keyup.enter="toggleConnection"
          :title="systemStore.isConnected ? 'กำลังเชื่อมต่อไลฟ์นี้ (คลิกเพื่อแก้ไข หรือกด Disconnect)' : 'พิมพ์หรือวางรหัส YouTube Live Video ID'"
          style="border: none; background: transparent; outline: none; padding: 4px;"
        />
        <button
          :class="['btn', systemStore.isConnected ? 'btn-dark' : 'btn-primary']"
          @click="toggleConnection"
          :disabled="isConnecting"
          style="margin-left: 4px;"
        >
          {{
            systemStore.isConnected
              ? "DISCONNECT"
              : isConnecting
                ? "..."
                : "CONNECT"
          }}
        </button>
      </div>

      <!-- Voice mode toggle + Unified Live Quota Capsule (YouTube API + Cloud TTS) -->
      <div class="tts-control-group">
        <button
          :class="['btn', 'btn-tts-mode', 'has-quota', { 'is-cloud': systemStore.useOnlineTts }]"
          @click="toggleTtsMode"
          :aria-label="systemStore.googleCloudTtsEnabled ? 'สลับเสียงอ่าน' : 'ทดลองเสียงภาษาไทยฟรี'"
          :title="
            !systemStore.googleCloudTtsEnabled
              ? 'เสียงภาษาไทยฟรี • กดทดลองฟัง (ไม่ใช้ Google Cloud)'
              : systemStore.ttsVoiceMode === 'chirp3'
              ? `Chirp 3: HD Aoede (th-TH-Chirp3-HD-Aoede) - Key #${systemStore.activeKeyIndex} • สำรอง: Standard-A`
              : systemStore.ttsVoiceMode === 'achernar'
              ? `Chirp 3: HD Achernar (th-TH-Chirp3-HD-Achernar) - Key #${systemStore.activeKeyIndex} • สำรอง: Standard-A`
              : systemStore.ttsVoiceMode === 'standard'
              ? `Google Cloud Standard (th-TH-Standard-A) - Key #${systemStore.activeKeyIndex} Active`
              : 'เสียงในเครื่อง • กดเพื่อสลับเสียง'
          "
        >
          <!-- Icon -->
          <i
            :class="[
              systemStore.useOnlineTts
                ? 'fa-solid fa-cloud'
                : 'fa-solid fa-robot',
            ]"
          ></i>

          <!-- Mode & Key Index Number -->
          <span
            v-if="systemStore.useOnlineTts"
            class="tts-mode-code"
          >
            {{
              (systemStore.ttsVoiceMode === 'achernar'
                ? 'A'
                : systemStore.ttsVoiceMode === 'chirp3'
                  ? 'C'
                  : 'S') + systemStore.activeKeyIndex
            }}
          </span>
          <span v-else-if="!systemStore.googleCloudTtsEnabled" style="margin-left: 2px">TH ฟรี</span>
        </button>

        <!-- 📊 Unified Quota Pill (YouTube API Daily + Cloud TTS Monthly) -->
        <button
          type="button"
          :class="['btn', 'btn-tts-quota', `level-${headerQuotaDisplay.level}`]"
          @click="openTtsQuotaModal('all')"
          :title="headerQuotaTooltip"
        >
          <span class="quota-pill-metric is-yt">
            <i class="fa-brands fa-youtube yt-mini-icon"></i>
            <span class="tts-quota-pct">{{ headerQuotaDisplay.ytPct }}%</span>
          </span>
          <template v-if="systemStore.googleCloudTtsEnabled">
            <span class="quota-pill-sep">·</span>
            <span class="quota-pill-metric is-tts">
              <i class="fa-solid fa-gauge-high tts-mini-icon"></i>
              <span class="tts-quota-pct">{{ headerQuotaDisplay.ttsPct }}%</span>
            </span>
          </template>
          <span class="tts-quota-bar">
            <span
              class="tts-quota-bar-fill"
              :style="{ width: `${Math.min(100, headerQuotaDisplay.percent)}%` }"
            ></span>
          </span>
        </button>
      </div>

      <!-- 💬 Live Chat Panel Toggle Button -->
      <button
        type="button"
        class="btn btn-chat-toggle"
        :class="{ 'is-collapsed': systemStore.isChatCollapsed }"
        @click="systemStore.toggleChatCollapse"
        :title="systemStore.isChatCollapsed ? 'แสดงช่องแชทสด (Alt + C)' : 'ซ่อนช่องแชทสด (Alt + C)'"
      >
        <i class="fa-solid fa-comments"></i>
        <span class="chat-toggle-text">{{ systemStore.isChatCollapsed ? 'เปิดแชท' : 'ซ่อนแชท' }}</span>
        <span
          v-if="systemStore.isChatCollapsed && chatStore.unreadCollapsedCount > 0"
          class="chat-toggle-badge"
          :title="`มี ${chatStore.unreadCollapsedCount} ข้อความใหม่ขณะซ่อนแชท`"
        >
          {{ chatStore.unreadCollapsedCount > 99 ? '99+' : chatStore.unreadCollapsedCount }}
        </span>
      </button>

      <div class="dropdown" ref="dropdownRef">
        <button class="btn btn-sim" :class="{ active: showDropdown }" @click.stop="toggleDropdown" title="เมนูเครื่องมือและการตั้งค่า">
          <i class="fa-solid fa-sliders"></i>
          <span class="tools-label">เครื่องมือ</span>
          <i class="fa-solid fa-caret-down"></i>
        </button>
 
        <Teleport to="body">
          <div
            v-if="showDropdown"
            class="dropdown-content"
            :style="dropdownStyle"
            @click.stop
          >
            <!-- กลุ่มที่ 1: แชท & ไลฟ์สตรีม -->
            <div class="dropdown-group">
              <div class="dropdown-group-title">
                <i class="fa-solid fa-tower-broadcast"></i> แชท & ไลฟ์สตรีม
              </div>
              <a @click="openManualBoardPrompt()" class="menu-manual-board">
                <i class="fa-solid fa-clipboard-list" style="background: linear-gradient(135deg, #84cc16, #65a30d);"></i>
                <span>เปิดกระดานสำรอง (ไม่ใช้ YT API)</span>
              </a>
              <a
                v-if="systemStore.currentVideoId && systemStore.currentVideoId !== 'demo' && !systemStore.isLiveFinished"
                @click="finishManualLive"
                class="menu-finish-live"
              >
                <i class="fa-solid fa-flag-checkered" style="color: #fb7185;"></i>
                <span>จบไลฟ์ (อ่านรายชื่อส่ง & สรุปยอด)</span>
              </a>
              <a @click="systemStore.toggleChatCollapse" class="menu-chat-toggle">
                <i :class="systemStore.isChatCollapsed ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash'"></i>
                <span>{{ systemStore.isChatCollapsed ? "แสดงแชทสด (เปิดข้าง)" : "ซ่อนแชทสด (เต็มจอ)" }}</span>
              </a>
              <a @click="downloadCSV" class="menu-csv">
                <i class="fa-solid fa-file-csv"></i>
                <span>บันทึกแชท (CSV)</span>
              </a>
            </div>

            <!-- กลุ่มที่ 2: เสียง & คำอ่าน -->
            <div class="dropdown-group">
              <div class="dropdown-group-title">
                <i class="fa-solid fa-volume-high"></i> เสียง & คำอ่าน
              </div>
              <a @click="openPhoneticMgr" class="menu-phonetic">
                <i class="fa-solid fa-microphone-lines"></i>
                <span>จัดการคำอ่าน (TTS)</span>
              </a>
              <a @click="testVoice" class="menu-voice">
                <i class="fa-solid fa-volume-high"></i>
                <span>ทดสอบเสียง</span>
              </a>
              <a
                @click="openTtsQuotaModal('all')"
                class="menu-tts-quota"
              >
                <i class="fa-solid fa-gauge-high" style="color: #38bdf8;"></i>
                <span>โควตา API & เสียงอ่าน ({{ headerQuotaDisplay.menuSummary }})</span>
              </a>
              <a @click="toggleAwayMode" class="menu-away" :class="{ active: systemStore.isAway }">
                <i class="fa-solid fa-moon"></i>
                <span>{{ systemStore.isAway ? "ปิดโหมดพาลูกนอน" : "โหมดพาลูกนอน" }}</span>
              </a>
            </div>

            <!-- กลุ่มที่ 3: ข้อมูล & จัดส่ง -->
            <div class="dropdown-group">
              <div class="dropdown-group-title">
                <i class="fa-solid fa-chart-pie"></i> ข้อมูล & จัดส่ง
              </div>
              <a @click="handleOpenHistory" class="menu-history">
                <i class="fa-solid fa-clock-rotate-left"></i>
                <span>ประวัติการจอง</span>
              </a>
              <a :href="photosPageUrl" target="_blank" class="menu-photos-page" @click="showDropdown = false">
                <i class="fa-solid fa-images" style="color: #fbbf24;"></i>
                <span>รวมรูปสินค้า & แจ้งรูปเพี้ยน</span>
              </a>
              <a @click="openLiveSummary" class="menu-summary">
                <i class="fa-solid fa-trophy" style="color: #f59e0b;"></i>
                <span>สรุปผลการขายไลฟ์</span>
              </a>
              <a :href="`${baseUrl}shipping/`" target="_blank" class="menu-shipping-page">
                <i class="fa-solid fa-truck-fast"></i>
                <span>รายการจัดส่ง (มือถือ)</span>
              </a>
              <a :href="`${baseUrl}address/`" target="_blank" class="menu-address-page">
                <i class="fa-solid fa-address-book" style="color: #fbbf24;"></i>
                <span>สมุดที่อยู่ลูกค้า (แยกหน้า)</span>
              </a>
              <a :href="`${baseUrl}history/`" target="_blank" class="menu-history-page">
                <i class="fa-solid fa-clock-rotate-left"></i>
                <span>ประวัติการขาย (แยกหน้า)</span>
              </a>
              <a href="https://peng24.github.io/manowzab-sales/" target="_blank" class="menu-sales">
                <i class="fa-solid fa-chart-line"></i>
                <span>ยอดขาย</span>
              </a>
            </div>

            <!-- กลุ่มที่ 4: ระบบ & ทั่วไป -->
            <div class="dropdown-group">
              <div class="dropdown-group-title">
                <i class="fa-solid fa-gears"></i> ระบบ & ทั่วไป
              </div>
              <a @click="openShortcuts" class="menu-shortcuts">
                <i class="fa-solid fa-keyboard" style="color: #38bdf8;"></i>
                <span>รวมคีย์ลัดระบบ (?)</span>
              </a>
              <a @click="openBlacklistModal" class="menu-blacklist">
                <i class="fa-solid fa-user-slash" style="color: #f87171;"></i>
                <span>จัดการ Blacklist</span>
              </a>
              <a @click="openNoteEditor" class="menu-note">
                <i class="fa-solid fa-note-sticky"></i>
                <span>จัดการ Note</span>
              </a>
              <a @click="toggleFullScreen" class="menu-screen">
                <i class="fa-solid fa-expand"></i>
                <span>เต็มจอ</span>
              </a>
              <a @click="checkUpdatesManual" class="menu-check-update">
                <i class="fa-solid fa-cloud-arrow-down" style="color: #34d399;"></i>
                <span>{{ appUpdate.isChecking.value ? "กำลังตรวจหาอัปเดต..." : "ตรวจหาอัปเดต" }}</span>
              </a>
              <a @click="forceUpdate" class="menu-update">
                <i class="fa-solid fa-rotate"></i>
                <span>บังคับอัปเดต</span>
              </a>
              <a @click="handleLogout" class="menu-logout" style="color: #f87171;">
                <i class="fa-solid fa-arrow-right-from-bracket"></i>
                <span>ออกจากระบบ</span>
              </a>
            </div>
          </div>
        </Teleport>
      </div>

      <!-- ✅ Note Editor Modal -->
      <NoteEditor ref="noteEditorRef" />

      <!-- ✅ Changelog Modal -->
      <ChangelogModal ref="changelogModalRef" />

      <!-- ✅ Live Summary Modal -->
      <LiveSummaryModal ref="liveSummaryModalRef" />

      <!-- ✅ Keyboard Shortcuts Modal -->
      <ShortcutsModal ref="shortcutsModalRef" />

      <!-- ✅ Blacklist Modal -->
      <BlacklistModal ref="blacklistModalRef" />

      <!-- ✅ Unified API & TTS Quota Modal -->
      <TtsQuotaModal ref="ttsQuotaModalRef" />
    </div>

    <div class="header-info">
      <div
        :class="['status-dot', systemStore.isConnected ? 'online' : '']"
      ></div>
      <div
        class="live-viewers"
        :class="`is-${viewerBadge.mode}`"
        :title="viewerBadge.tooltip"
      >
        <i class="fa-regular fa-eye viewer-icon"></i>
        <span v-if="viewerBadge.mode === 'live'" class="viewer-num">{{ viewerBadge.primaryValue }}</span>
        <span v-if="viewerBadge.mode === 'live' && viewerBadge.primaryLabel" class="viewer-unit">{{ viewerBadge.primaryLabel }}</span>
        <template v-else-if="viewerBadge.mode === 'replay'">
          <span v-if="viewerBadge.primaryLabel" class="viewer-unit">{{ viewerBadge.primaryLabel }}</span>
          <span class="viewer-num">{{ viewerBadge.primaryValue }}</span>
        </template>
        <span v-else class="viewer-num">{{ viewerBadge.primaryValue }}</span>
        <template v-if="viewerBadge.secondaryValue">
          <span class="viewer-sep">·</span>
          <span class="viewer-sub">{{ viewerBadge.secondaryLabel }} {{ viewerBadge.secondaryValue }}</span>
        </template>
      </div>
      <div class="live-title">
        <span v-if="systemStore.isLiveFinished" class="finished-badge clickable" @click="openLiveSummary" title="คลิกเพื่อดูสรุปผลการขายประจำไลฟ์">
          <span class="finished-dot"></span> ไลฟ์จบแล้ว (ดูสรุป)
        </span>
        {{ systemStore.liveTitle }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, inject, provide, computed, onMounted, onBeforeUnmount, watch, defineAsyncComponent } from "vue"; // ✅ เพิ่ม watch
import { useSystemStore } from "../stores/system";
import { useChatStore } from "../stores/chat";
import { useStockStore } from "../stores/stock";
import { useYouTube } from "../composables/useYouTube";
import { useAudio } from "../composables/useAudio";
import { useAppUpdate } from "../composables/useAppUpdate";
import { formatUpdateBannerCopy } from "../utils/pwaUpdateUtils";
import { ttsService } from "../services/TextToSpeech";
import { ref as dbRef, onValue, update, set, get, onDisconnect } from "firebase/database";
import { db } from "../composables/useFirebase"; // เช็ค path ให้ตรงกับเครื่องคุณ
import Swal from "sweetalert2";
import NoteEditor from "./NoteEditor.vue"; // ✅ Import Note Editor

// 🚀 Performance: Lazy load modals on demand via defineAsyncComponent
const ChangelogModal = defineAsyncComponent(() => import("./ChangelogModal.vue"));
const LiveSummaryModal = defineAsyncComponent(() => import("./LiveSummaryModal.vue"));
const ShortcutsModal = defineAsyncComponent(() => import("./ShortcutsModal.vue"));
const BlacklistModal = defineAsyncComponent(() => import("./BlacklistModal.vue"));
const TtsQuotaModal = defineAsyncComponent(() => import("./TtsQuotaModal.vue"));
import { useAuthStore } from "../stores/auth";
import { announceShippingCustomers } from "../utils/deliverySync";
import { CONSTANTS } from "../config/constants";
import { formatShippingCycleLabel } from "../utils/chatParserUtils";
import { formatCompactChars } from "../utils/ttsQuota";
import { formatEstimatedLiveTime } from "../utils/youtubeQuota";
import { escapeHtml } from "../utils/dbUtils";
import { formatViewerBadgeDisplay } from "../utils/viewerStatsUtils";
import {
  sanitizeManualVideoId,
  buildDefaultManualLiveTitle,
  buildManualHistoryPatch,
} from "../utils/manualLiveMode";

// Logger Configuration (คงเดิม)
const DEBUG_MODE = false;
const logger = {
  log: (...args) => {
    if (DEBUG_MODE) console.log(...args);
  },
  warn: (...args) => {
    if (DEBUG_MODE) console.warn(...args);
  },
  error: (...args) => {
    console.error(...args);
  },
};

const authStore = useAuthStore();
const systemStore = useSystemStore();
const chatStore = useChatStore();
const stockStore = useStockStore();
const { connectVideo, disconnect } = useYouTube();

const { queueAudio } = useAudio();

const openDashboard = inject("openDashboard");
const openHistory = inject("openHistory");
const openShippingManager = inject("openShippingManager");
const openPhoneticManager = inject("openPhoneticManager");

const shippingCycleLabel = computed(() => {
  return formatShippingCycleLabel(systemStore.shippingCycle);
});

const viewerBadge = computed(() =>
  formatViewerBadgeDisplay({
    isConnected: systemStore.isConnected,
    isLiveFinished: systemStore.isLiveFinished,
    viewerCount: systemStore.viewerCount,
    peakViewerCount: systemStore.peakViewerCount,
    totalViewCount: systemStore.totalViewCount,
    hasActiveVideo: Boolean(systemStore.currentVideoId && systemStore.currentVideoId !== "demo"),
  }),
);

const photosPageUrl = computed(() => {
  const vid = typeof systemStore.currentVideoId === "string" ? systemStore.currentVideoId.trim() : "";
  if (vid && vid !== "demo") {
    return `${baseUrl}photos/?v=${encodeURIComponent(vid)}`;
  }
  return `${baseUrl}photos/`;
});

function handleOpenHistory() {
  if (openHistory) openHistory();
  showDropdown.value = false;
}

const videoId = ref("");
const showDropdown = ref(false);
const isConnecting = ref(false);
const shippingData = ref({});
const dropdownRef = ref(null);
const dropdownStyle = ref({});
const noteEditorRef = ref(null); // ✅ Note Editor Ref
const changelogModalRef = ref(null); // ✅ Changelog Modal Ref
const liveSummaryModalRef = ref(null); // ✅ Live Summary Modal Ref
const shortcutsModalRef = ref(null); // ✅ Shortcuts Modal Ref
const blacklistModalRef = ref(null); // ✅ Blacklist Modal Ref
const ttsQuotaModalRef = ref(null); // ✅ TTS Quota Modal Ref
const cleanupFns = [];

const QUOTA_LEVEL_RANK = { ok: 0, warn: 1, danger: 2 };

const deviceRoleDisplay = computed(() => {
  if (systemStore.isHost) {
    return {
      mode: "host",
      icon: "fa-solid fa-crown",
      label: "Host",
      tooltip: systemStore.isConnected
        ? "👑 เครื่องหลัก (Host) — กำลังดึงแชทสดจาก YouTube API โดยตรง (เครื่องอื่นรับจาก Firebase ฟรี 0 โควตา)\nคลิกเพื่อดูโควตา YouTube API"
        : "👑 เครื่องหลัก (Host) — พร้อมเชื่อมต่อไลฟ์สด\nคลิกเพื่อดูโควตา YouTube API",
    };
  }
  if (systemStore.activeHostId) {
    return {
      mode: "viewer",
      icon: "fa-regular fa-eye",
      label: "จอรอง",
      tooltip:
        "👁️ จอรอง (รับข้อมูลจาก Firebase ฟรี 0 โควตา YouTube) — มีเครื่องหลักกำลังดึงไลฟ์อยู่แล้ว\nคลิกเพื่อดูโควตา YouTube API",
    };
  }
  return {
    mode: "standby",
    icon: "fa-solid fa-display",
    label: "จอรอง",
    tooltip:
      "🖥️ โหมดรอเชื่อมต่อ (ยังไม่ใช้โควตา YouTube) — กด CONNECT เพื่อเป็นเครื่องหลัก (Host)\nคลิกเพื่อดูโควตา YouTube API",
  };
});

const headerQuotaDisplay = computed(() => {
  const yt = systemStore.youtubeQuotaStatus;
  const tts = systemStore.activeQuotaStatus || systemStore.chirp3QuotaStatus;
  const hasCloudTts = systemStore.googleCloudTtsEnabled;

  const ytPct = Math.round(yt.percent);
  const ttsPct = Math.round(tts.percent);
  const ttsChars = formatCompactChars(tts.used);

  const level =
    hasCloudTts && QUOTA_LEVEL_RANK[tts.level] > QUOTA_LEVEL_RANK[yt.level]
      ? tts.level
      : yt.level;
  const percent = hasCloudTts ? Math.max(yt.percent, tts.percent) : yt.percent;

  return {
    level,
    percent,
    ytPct,
    ttsPct,
    chars: ttsChars,
    pct: hasCloudTts ? ttsPct : ytPct,
    label: `${ttsChars} (${ttsPct}%)`,
    menuSummary: hasCloudTts ? `YT ${ytPct}% · TTS ${ttsPct}%` : `YT ${ytPct}%`,
  };
});

const headerQuotaTooltip = computed(() => {
  const yt = systemStore.youtubeQuotaStatus;
  const lines = [
    `YouTube API วันนี้: ${yt.used.toLocaleString()} / ${yt.dailyLimit.toLocaleString()} units (${yt.percent}%) · ไลฟ์ได้อีก ${formatEstimatedLiveTime(yt.estimatedMinutesLeft)}`,
  ];
  if (systemStore.googleCloudTtsEnabled) {
    const c = systemStore.chirp3QuotaStatus;
    const s = systemStore.standardQuotaStatus;
    lines.push(
      `Chirp 3: HD: ${c.used.toLocaleString()} / ${c.monthlyLimit.toLocaleString()} (${c.percent}%)`,
      `Standard-A: ${s.used.toLocaleString()} / ${s.monthlyLimit.toLocaleString()} (${s.percent}%)`
    );
  }
  lines.push("คลิกเพื่อเปิดหน้าต่างโควตา API & เสียงอ่าน");
  return lines.join("\n");
});

function openTtsQuotaModal(initialTab = "all") {
  if (ttsQuotaModalRef.value) ttsQuotaModalRef.value.open(initialTab);
  showDropdown.value = false;
}

watch(
  () => systemStore.hostTakeoverEvent,
  (evt) => {
    if (!evt) return;
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "info",
      title: "อีกเครื่องรับช่วงเป็นจอหลัก (Host) แล้ว",
      text: "เครื่องนี้สลับเป็นจอรองอัตโนมัติ (ไม่ใช้โควตา YouTube)",
      showConfirmButton: false,
      timer: 4500,
    });
  }
);

watch(
  () => systemStore.ttsAutoSwitchEvent,
  (evt) => {
    if (!evt) return;
    const isReset = evt.reason === "monthly_quota_reset";
    const msg = isReset
      ? "ขึ้นรอบเดือนใหม่แล้ว — รีเซ็ตโควตาและกลับมาใช้เสียงหลักอัตโนมัติแล้ว"
      : evt.reason === "chirp3_near_limit"
        ? "โควตา Chirp 3: HD ใกล้เต็ม (90%) — สลับไป Standard-A อัตโนมัติแล้ว"
        : "โควตา Google Cloud ใกล้เต็ม (90%) — สลับไปใช้เสียงในเครื่องอัตโนมัติแล้ว";
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: isReset ? "success" : "warning",
      title: msg,
      showConfirmButton: false,
      timer: 4500,
    });
  }
);

function openShortcuts() {
  if (shortcutsModalRef.value) shortcutsModalRef.value.open();
  showDropdown.value = false;
}

function openBlacklistModal() {
  if (blacklistModalRef.value) blacklistModalRef.value.open();
  showDropdown.value = false;
}

// ✅ Base URL for linking to sub-pages
const baseUrl = computed(() => import.meta.env.BASE_URL || '/');

// ✅ Watcher: ซิงค์รหัส Video ID จาก Firebase (ถ้าเครื่องอื่นเปลี่ยน เครื่องนี้เปลี่ยนด้วย)
watch(
  () => systemStore.currentVideoId,
  (newVal) => {
    if (newVal && newVal !== "demo" && newVal !== videoId.value) {
      videoId.value = newVal;
      logger.log("🔄 Synced Video ID:", newVal);
    }
  },
);

// ✅ Watcher: เมื่อจบไลฟ์ อ่านรายชื่อลูกค้าที่ให้จัดส่ง + สรุปยอดขาย (รอ 5s) จุดเดียวทั้ง Host และเครื่องอื่น
let announceTimer = null;

watch(
  () => systemStore.isLiveFinished,
  (isFinished, oldVal) => {
    if (!isFinished) {
      if (announceTimer) {
        clearTimeout(announceTimer);
        announceTimer = null;
      }
      return;
    }
    if (isFinished && !oldVal) {
      const finishedVideoId = systemStore.currentVideoId;
      if (!finishedVideoId || finishedVideoId === "demo") return;
      logger.log("🎉 Stream finished detected for:", finishedVideoId);
      if (announceTimer) clearTimeout(announceTimer);
      announceTimer = setTimeout(() => {
        announceTimer = null;
        if (systemStore.isLiveFinished && systemStore.currentVideoId === finishedVideoId) {
          announceShippingCustomers(finishedVideoId);
        }
      }, CONSTANTS.YOUTUBE.ANNOUNCE_SHIPPING_DELAY_MS);
    }
  },
);

// คำนวณ Shipping Count (คงเดิม)
const shippingCount = computed(() => {
  const currentShipping = shippingData.value[systemStore.currentVideoId] || {};
  const activeBuyerUids = new Set();
  Object.keys(stockStore.stockData).forEach((key) => {
    if (stockStore.stockData[key]?.uid) {
      activeBuyerUids.add(stockStore.stockData[key].uid);
    }
  });
  return Object.keys(currentShipping).filter(
    (uid) => currentShipping[uid]?.ready && activeBuyerUids.has(uid),
  ).length;
});


function getStatusTitle(type) {
  // (Logic เดิม)
  const titles = {
    db: {
      ok: "✅ เชื่อมต่อ Firebase สำเร็จ",
      warn: "⚠️ Firebase มีปัญหา",
      err: "❌ ไม่สามารถเชื่อมต่อ Firebase",
    },
    api: {
      ok: "✅ YouTube API พร้อมใช้งาน",
      warn: "⚠️ API Key ใกล้หมด Quota",
      err: "❌ YouTube API ไม่สามารถใช้งาน",
    },
    chat: {
      ok: "✅ กำลังดึงแชทสด",
      warn: "⚠️ แชทมีปัญหา",
      err: "❌ ไม่สามารถดึงแชท",
      idle: "⚪ ยังไม่เชื่อมต่อ",
    },
  };
  const status =
    type === "db"
      ? systemStore.statusDb
      : type === "api"
        ? systemStore.statusApi
        : type === "chat"
          ? systemStore.statusChat
          : "idle";
  return titles[type]?.[status] || titles[type]?.idle || "ไม่ทราบสถานะ";
}

function toggleDropdown(event) {
  // (Logic เดิม)
  event.preventDefault();
  event.stopPropagation();
  if (!showDropdown.value) {
    const btn = event.currentTarget;
    const rect = btn.getBoundingClientRect();
    dropdownStyle.value = {
      position: "fixed",
      top: `${rect.bottom + 5}px`,
      right: `${window.innerWidth - rect.right}px`,
      zIndex: "9999",
    };
  }
  showDropdown.value = !showDropdown.value;
}

function handleClickOutside(event) {
  if (showDropdown.value) showDropdown.value = false;
}

// ✅ Extract YouTube Video ID from various URL formats
function extractVideoId(input) {
  if (!input) return "";
  const trimmed = String(input).trim();

  // Handle common YouTube URL formats:
  // - youtube.com/watch?v=ID
  // - youtu.be/ID
  // - youtube.com/live/ID
  // - youtube.com/shorts/ID
  const regExp =
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/|shorts\/)([^#&?/\s]{11}).*/;
  const match = trimmed.match(regExp);

  // Return the extracted ID if it's 11 characters, otherwise return trimmed input
  return match && match[2].length === 11 ? match[2] : trimmed;
}

async function activateManualBoard(rawVideoId, customTitle = "") {
  const cleanVid = sanitizeManualVideoId(rawVideoId);
  if (!cleanVid) {
    Swal.fire({
      icon: "error",
      title: "รหัสไลฟ์ไม่ถูกต้อง",
      text: "กรุณาวางลิงก์ YouTube Live หรือใส่ Video ID ที่ไม่มีอักขระพิเศษ (. # $ [ ] /)",
      timer: 2800,
      toast: true,
      position: "top-end",
      showConfirmButton: false,
    });
    return false;
  }

  disconnect();
  videoId.value = cleanVid;
  const fallbackTitle = String(customTitle || "").trim() || buildDefaultManualLiveTitle();

  // Preserve existing history title/timestamp/totalSales when re-opening a board
  let existingHistory = null;
  try {
    const snap = await get(dbRef(db, `history/${cleanVid}`));
    if (snap.exists()) existingHistory = snap.val();
  } catch (e) {
    logger.warn("Manual board history check failed:", e);
  }

  const finalTitle = existingHistory?.title || fallbackTitle;
  const historyPatch = buildManualHistoryPatch(existingHistory, {
    title: finalTitle,
    stockSize: stockStore.stockSize || 50,
  });

  systemStore.isConnected = false;
  systemStore.isLiveFinished = false;
  systemStore.currentVideoId = cleanVid;
  systemStore.liveTitle = finalTitle;
  systemStore.statusApi = "warn";
  systemStore.statusChat = "ok";

  stockStore.connectToStock(cleanVid);

  try {
    const updates = {
      "system/activeVideo": cleanVid,
      "system/activeVideoTitle": finalTitle,
      "system/isLiveFinished": false,
    };
    Object.entries(historyPatch).forEach(([k, v]) => {
      updates[`history/${cleanVid}/${k}`] = v;
    });
    await update(dbRef(db), updates);
  } catch (err) {
    logger.error("Manual board Firebase sync error:", err);
  }

  queueAudio(null, "", "เปิดกระดานโหมดสำรองพร้อมรับออเดอร์แล้วค่ะ");
  Swal.fire({
    icon: "success",
    title: "เปิดกระดานโหมดสำรองแล้ว",
    html: `รหัสไลฟ์: <b>${cleanVid}</b><br/>AI จับราคา/แคปรูป + เครื่องแม่ค้า + ช่องพิมพ์คำสั่งด่วน ใช้งานได้ครบ 100%`,
    timer: 3500,
    toast: true,
    position: "top-end",
    showConfirmButton: false,
  });
  return true;
}

async function openManualBoardPrompt(prefillId = "") {
  showDropdown.value = false;
  const initialId = sanitizeManualVideoId(prefillId || videoId.value || "");
  const defaultTitle = buildDefaultManualLiveTitle();

  const { value: formValues } = await Swal.fire({
    title: "📋 เปิดกระดานโหมดสำรอง",
    html: `
      <div style="text-align:left; font-size:0.9rem; color:#cbd5e1; margin-bottom:10px;">
        เปิดกระดานไลฟ์สดใหม่โดย<b>ไม่ใช้ YouTube API</b> — เครื่องแม่ค้า, AI จับราคา/แคปรูป และช่องพิมพ์คำสั่งแอดมินด้านล่างแชทจะทำงานได้ครบ 100%
      </div>
      <label style="display:block; text-align:left; font-size:0.82rem; color:#94a3b8; margin-bottom:4px;">ลิงก์ YouTube Live หรือ Video ID</label>
      <input id="manual-vid-input" class="swal2-input" style="margin:0 0 10px; width:100%; box-sizing:border-box;" placeholder="เช่น GACOlp6MsQY หรือวางลิงก์ไลฟ์สด" value="${escapeHtml(initialId)}" />
      <label style="display:block; text-align:left; font-size:0.82rem; color:#94a3b8; margin-bottom:4px;">หัวข้อไลฟ์ (เว้นว่างเพื่อใช้ค่าเริ่มต้น)</label>
      <input id="manual-title-input" class="swal2-input" style="margin:0; width:100%; box-sizing:border-box;" placeholder="${escapeHtml(defaultTitle)}" value="${escapeHtml(defaultTitle)}" />
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: "📋 เปิดกระดานทันที",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#84cc16",
    preConfirm: () => {
      const vidEl = document.getElementById("manual-vid-input");
      const titleEl = document.getElementById("manual-title-input");
      const clean = sanitizeManualVideoId(vidEl?.value || "");
      if (!clean) {
        Swal.showValidationMessage("กรุณาวางลิงก์ YouTube Live หรือใส่ Video ID ให้ถูกต้อง");
        return false;
      }
      return {
        videoId: clean,
        title: (titleEl?.value || "").trim(),
      };
    },
  });

  if (formValues?.videoId) {
    await activateManualBoard(formValues.videoId, formValues.title);
  }
}

async function finishManualLive() {
  showDropdown.value = false;
  const currentVid = systemStore.currentVideoId;
  if (!currentVid || currentVid === "demo") return;

  const confirmRes = await Swal.fire({
    icon: "question",
    title: "🏁 ยืนยันจบไลฟ์สด?",
    html: `<div style="font-size:0.9rem; color:#cbd5e1;">
      ระบบจะเปลี่ยนสถานะเป็น <b>ไลฟ์จบแล้ว</b>, เปิดหน้าสรุปยอด และ<b>อ่านรายชื่อลูกค้าที่แจ้งจัดส่ง</b> บนทุกเครื่องอัตโนมัติใน 5 วินาที
    </div>`,
    showCancelButton: true,
    confirmButtonText: "🏁 จบไลฟ์เลย",
    cancelButtonText: "ยังไลฟ์ต่อ",
    confirmButtonColor: "#e11d48",
  });
  if (!confirmRes.isConfirmed) return;

  if (systemStore.isConnected) {
    disconnect();
    systemStore.isConnected = false;
    systemStore.statusChat = "idle";
    systemStore.statusApi = "idle";
  }

  systemStore.isLiveFinished = true;
  try {
    await update(dbRef(db), {
      "system/isLiveFinished": true,
    });
  } catch (err) {
    logger.error("Finish manual live Firebase sync error:", err);
  }

  openLiveSummary();
}

async function toggleConnection() {
  if (systemStore.isConnected) {
    disconnect();
    systemStore.isConnected = false;
    systemStore.statusChat = "idle"; // ✅ Changed from 'err' to 'idle'
    systemStore.statusApi = "idle"; // ✅ Reset API status too
    queueAudio(null, "", "หยุดการเชื่อมต่อ");
    return;
  }

  // ✅ Auto-clean Video ID from URL before connecting
  const cleanId = extractVideoId(videoId.value);
  if (cleanId !== videoId.value) {
    videoId.value = cleanId; // Update UI to show only the clean ID
  }

  if (!videoId.value.trim() || /[.#$[\]/]/.test(videoId.value.trim())) {
    Swal.fire({
      icon: "error",
      title: "Error",
      text: !videoId.value.trim() ? "ใส่ Video ID ก่อน" : "รูปแบบ Video ID หรือลิงก์ YouTube ไม่ถูกต้อง",
      timer: 2500,
      toast: true,
      position: "top-end",
      showConfirmButton: false,
    });
    return;
  }

  // ✅ Guard against accidentally polling YouTube from 2 devices simultaneously
  if (
    systemStore.activeHostId &&
    systemStore.activeHostId !== systemStore.myDeviceId
  ) {
    const confirmTakeover = await Swal.fire({
      icon: "question",
      title: "มีเครื่องอื่นเป็นจอหลัก (Host) อยู่แล้ว",
      html: "ตอนนี้มีอีกเครื่องกำลังดึงแชทสดจาก YouTube อยู่<br/>หากย้ายมาเครื่องนี้ เครื่องเดิมจะสลับเป็น <b>จอรอง</b> อัตโนมัติเพื่อไม่ให้เปลืองโควตา YouTube ซ้ำ",
      showCancelButton: true,
      confirmButtonText: "👑 ย้ายมาเครื่องนี้",
      cancelButtonText: "คงไว้เป็นจอรอง",
      confirmButtonColor: "#f59e0b",
    });
    if (!confirmTakeover.isConfirmed) return;
  }

  isConnecting.value = true;
  try {
    const cleanVid = videoId.value.trim();
    videoId.value = cleanVid;

    // Validate video metadata with YouTube API BEFORE broadcasting system/activeVideo to all devices
    const hasLiveChat = await connectVideo(cleanVid);
    if (hasLiveChat === null) return;

    systemStore.isConnected = true;
    systemStore.currentVideoId = cleanVid;
    stockStore.connectToStock(cleanVid);

    // ✅ ยืนยันสิทธิ์เครื่องหลัก (Host) + ตั้งล้างสถานะอัตโนมัติเมื่อปิดแท็บ
    await systemStore.claimHost((hostRef) => onDisconnect(hostRef));

    // ✅ ส่งรหัสไลฟ์ขึ้น Firebase หลังตรวจสอบวิดีโอผ่านแล้วเท่านั้น
    set(dbRef(db, "system/activeVideo"), cleanVid).catch((err) =>
      console.error("Sync Error:", err),
    );

    if (hasLiveChat) {
      systemStore.statusChat = "ok";
      queueAudio(
        null,
        "",
        `การเชื่อมต่อสำเร็จ กำลังอ่านคอมเมนต์จาก ${systemStore.liveTitle || "YouTube Live"}`,
      );
      Swal.fire({
        icon: "success",
        title: "เชื่อมต่อสำเร็จ",
        text: "กำลังอ่านคอมเมนต์จาก YouTube Live",
        timer: 2000,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
      });
    } else {
      systemStore.statusChat = "warn";
      Swal.fire({
        icon: "info",
        title: "เชื่อมต่อวิดีโอแล้ว",
        text: "ไม่พบห้องแชทสด (อาจเป็นคลิปย้อนหลัง)",
        timer: 3000,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
      });
    }
  } catch (error) {
    logger.error("Connection error:", error);
    systemStore.isConnected = false;
    systemStore.statusApi = "err";
    systemStore.statusChat = "err";
    const errMsg = error?.message || "ไม่พบวิดีโอหรือ YouTube API ไม่ตอบสนอง";
    const cleanFallbackVid = sanitizeManualVideoId(videoId.value);
    const res = await Swal.fire({
      icon: "warning",
      title: "เชื่อมต่อ YouTube API ไม่สำเร็จ",
      html: `<div style="font-size:0.92rem; color:#cbd5e1; margin-bottom:8px;">${escapeHtml(errMsg)}</div>
             <div style="font-size:0.86rem; color:#bef264;">หาก YouTube API ยังอยู่ระหว่างรอปลดล็อก สามารถเปิดกระดาน<b>โหมดสำรอง</b>เพื่อไลฟ์คืนนี้ได้ทันที (AI จับราคา/แคปรูป + เสียงอ่านเครื่องแม่ค้า + คีย์คำสั่งด่วนทำงานครบ 100%)</div>`,
      showCancelButton: true,
      confirmButtonText: "📋 เปิดกระดานโหมดสำรอง",
      cancelButtonText: "ปิด",
      confirmButtonColor: "#84cc16",
    });
    if (res.isConfirmed && cleanFallbackVid) {
      await openManualBoardPrompt(cleanFallbackVid);
    }
  } finally {
    isConnecting.value = false;
  }
}

function downloadCSV() {
  // (Logic เดิม)
  if (!systemStore.currentVideoId) {
    Swal.fire({
      icon: "warning",
      title: "ไม่มีข้อมูล",
      text: "ยังไม่มีข้อความแชทเข้ามา",
      timer: 2000,
      toast: true,
      position: "top-end",
      showConfirmButton: false,
    });
    showDropdown.value = false;
    return;
  }
  chatStore.downloadChatCSV(systemStore.currentVideoId);
  Swal.fire({
    icon: "success",
    title: "บันทึกแล้ว",
    text: "ดาวน์โหลด CSV สำเร็จ",
    timer: 1500,
    toast: true,
    position: "top-end",
    showConfirmButton: false,
  });
  showDropdown.value = false;
}

function testVoice() {
  queueAudio(null, "", "ทดสอบเสียง หนึ่ง สอง สาม สี่ ห้า");
  showDropdown.value = false;
}

function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch((err) => {
      logger.error("Fullscreen error:", err);
      Swal.fire({
        icon: "error",
        title: "ไม่สามารถเข้าโหมดเต็มจอได้",
        timer: 2000,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
      });
    });
  } else {
    document.exitFullscreen();
  }
  showDropdown.value = false;
}

function toggleAwayMode() {
  // (Logic เดิม)
  const currentState = systemStore.isAway;
  const awayRef = dbRef(db, "system/awayMode");
  if (!currentState) {
    set(awayRef, {
      isAway: true,
      startTime: Date.now(),
      deviceId: systemStore.myDeviceId,
    }).then(() => {
      logger.log("✅ Away mode enabled");
      Swal.fire({
        icon: "info",
        title: "โหมดพาลูกนอน",
        text: "ระบบจะซิงค์ไปทุกเครื่อง",
        timer: 2000,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
      });
    });
  } else {
    set(awayRef, {
      isAway: false,
      startTime: null,
      closedBy: systemStore.myDeviceId,
    }).then(() => {
      logger.log("✅ Away mode disabled");
    });
  }
  showDropdown.value = false;
}


function openNoteEditor() {
  if (noteEditorRef.value) {
    if (typeof noteEditorRef.value.openEditor === "function") {
      noteEditorRef.value.openEditor();
    } else if (typeof noteEditorRef.value.open === "function") {
      noteEditorRef.value.open();
    }
  } else {
    logger.warn("noteEditorRef is null");
  }
  showDropdown.value = false;
}

provide("openNoteEditor", openNoteEditor);

function openPhoneticMgr() {
  if (openPhoneticManager) openPhoneticManager();
  showDropdown.value = false;
}

const appUpdate = useAppUpdate();

const headerUpdateCopy = computed(() =>
  formatUpdateBannerCopy({
    currentVersion: appUpdate.currentVersion,
    remoteMeta: appUpdate.remoteMeta.value,
    isConnected: systemStore.isConnected,
    isUpdating: appUpdate.isUpdating.value,
  }),
);

const headerUpdateTooltip = computed(() => {
  const nextVer = appUpdate.remoteMeta.value?.version
    ? ` v${appUpdate.remoteMeta.value.version}`
    : "";
  return systemStore.isConnected
    ? `มีเวอร์ชันใหม่${nextVer} พร้อมอัปเดต (กำลังไลฟ์อยู่ — คลิกเพื่อดูรายละเอียดและอัปเดตหลังจบไลฟ์ได้)`
    : `มีเวอร์ชันใหม่${nextVer} พร้อมใช้งาน — คลิกเพื่อเปิดแถบอัปเดต`;
});

async function checkUpdatesManual() {
  showDropdown.value = false;
  await appUpdate.checkForUpdates({ silent: false, force: true });
}

async function forceUpdate() {
  showDropdown.value = false;
  await appUpdate.forceClearAndReload();
}

function getVersionTooltip() {
  return `Manowzab Command Center ${systemStore.version}`;
}

function toggleTtsMode() {
  if (!systemStore.googleCloudTtsEnabled) {
    if (!ttsService.getBestVoice()) {
      Swal.fire({
        icon: "info",
        title: "ยังไม่พบเสียงภาษาไทย",
        text: "เพิ่มเสียงอ่านภาษาไทยในการตั้งค่าภาษาของอุปกรณ์ แล้วปิดและเปิดเบราว์เซอร์ใหม่ จากนั้นกด TH ฟรี เพื่อทดลองอีกครั้ง",
        confirmButtonText: "เข้าใจแล้ว",
      });
      return;
    }
    queueAudio(null, "", "ทดสอบเสียงภาษาไทย พร้อมอ่านแชตแล้วค่ะ");
    return;
  }
  const newMode = systemStore.cycleTtsMode();
  ttsService.retryGoogle();
  const modeLabelMap = {
    chirp3: "Chirp 3 Aoede",
    achernar: "Chirp 3 Achernar",
    standard: "Google Standard",
    native: "Native TTS",
  };
  const modeName = modeLabelMap[newMode] || "Native TTS";

  logger.log("🔊 Switched to:", modeName);
  queueAudio(null, "", `เปลี่ยนเป็น ${modeName}`);
}

function showChangelog() {
  if (changelogModalRef.value) {
    changelogModalRef.value.open()
  }
}

function openLiveSummary() {
  if (showDropdown.value) showDropdown.value = false;
  if (liveSummaryModalRef.value) {
    liveSummaryModalRef.value.open();
  }
}

async function handleLogout() {
  showDropdown.value = false;
  const res = await Swal.fire({
    title: "ออกจากระบบ?",
    text: "คุณต้องการออกจากระบบ Manowzab Command Center ใช่หรือไม่",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "ออกจากระบบ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#334155",
  });

  if (res.isConfirmed) {
    await authStore.logout();
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "info",
      title: "🚪 ออกจากระบบเรียบร้อยแล้ว",
      showConfirmButton: false,
      timer: 2000,
    });
  }
}

defineExpose({
  openLiveSummary,
  handleLogout,
});


onMounted(() => {
  logger.log("🎯 Header mounted");
  window.addEventListener("open-shortcuts-modal", openShortcuts);
  document.addEventListener("click", handleClickOutside);
  if (systemStore.currentVideoId) {
    videoId.value = systemStore.currentVideoId;
  } else {
    try {
      const savedVideoId = localStorage.getItem("lastVideoId");
      if (savedVideoId) {
        videoId.value = savedVideoId;
      }
    } catch {
      /* Storage may be unavailable */
    }
  }
});

onBeforeUnmount(() => {
  logger.log("👋 Header unmounting");
  window.removeEventListener("open-shortcuts-modal", openShortcuts);
  if (announceTimer) {
    clearTimeout(announceTimer);
    announceTimer = null;
  }
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
  cleanupFns.forEach(fn => {
    if (typeof fn === 'function') {
      fn();
    }
  });
  cleanupFns.length = 0;
  logger.log("🧹 Memory Cleaned Up!");
  document.removeEventListener("click", handleClickOutside);
  if (videoId.value) localStorage.setItem("lastVideoId", videoId.value);
});
</script>
