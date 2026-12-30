<template>
  <div class="chat-panel" :class="{ 'collapsed': systemStore.isChatCollapsed }">
    <!-- 🌟 Redesigned Modern Live Chat Header Bar -->
    <div class="chat-header-bar">
      <div class="chat-header-left">
        <div class="chat-title-group">
          <i class="fa-solid fa-comments chat-icon"></i>
          <span class="chat-title">Live Chat</span>
        </div>
        <span class="chat-live-pill" title="กำลังเชื่อมต่อสตรีมสด">
          <span class="pulse-dot"></span>
          <span class="live-text">LIVE</span>
        </span>
        <span
          v-if="systemStore.chatBridge?.connected"
          class="chat-bridge-pill"
          :class="{
            'is-auto': systemStore.chatBridge.mode === 'auto',
            'is-click': systemStore.chatBridge.mode === 'click',
            'is-paused': systemStore.chatBridge.mode === 'paused',
          }"
          :title="`Chrome Extension Chat Bridge เชื่อมต่อแล้ว (โหมด: ${
            systemStore.chatBridge.mode === 'auto'
              ? 'อัตโนมัติ'
              : systemStore.chatBridge.mode === 'click'
                ? 'คลิกส่ง'
                : 'พัก'
          } | รับแล้ว ${systemStore.chatBridge.receivedCount || 0} ข้อความ)`"
        >
          <i class="fa-solid fa-plug"></i>
          <span>{{
            systemStore.chatBridge.mode === "auto"
              ? "Bridge Auto"
              : systemStore.chatBridge.mode === "click"
                ? "Bridge คลิกส่ง"
                : "Bridge พัก"
          }}</span>
        </span>
      </div>

      <div class="chat-header-actions">
        <!-- 🔊 Sound Toggle -->
        <button
          type="button"
          class="chat-act-btn btn-sound"
          :class="{ 'is-muted': !systemStore.isSoundOn }"
          @click="toggleSound"
          :title="systemStore.isSoundOn ? 'เสียงอ่าน: เปิด (คลิกเพื่อปิด หรือ Shift+M)' : 'เสียงอ่าน: ปิด (คลิกเพื่อเปิด หรือ Shift+M)'"
        >
          <i :class="systemStore.isSoundOn ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark'"></i>
          <span class="act-label">{{ systemStore.isSoundOn ? 'เสียง' : 'ปิด' }}</span>
        </button>

        <!-- ⏹ Stop Voice -->
        <button
          type="button"
          class="chat-act-btn btn-stop"
          @click="stopVoice"
          title="หยุดเสียงอ่านทันที"
        >
          <i class="fa-solid fa-stop"></i>
          <span class="act-label">หยุด</span>
        </button>

        <!-- 📥 CSV Export -->
        <button
          type="button"
          class="chat-act-btn btn-csv"
          @click="exportCSV"
          title="ส่งออกแชททั้งหมดเป็นไฟล์ CSV"
        >
          <i class="fa-solid fa-file-csv"></i>
          <span class="act-label">CSV</span>
        </button>

        <div class="chat-act-divider"></div>

        <!-- ⇥ Collapse / Hide Chat -->
        <button
          type="button"
          class="chat-act-btn btn-collapse"
          @click="systemStore.toggleChatCollapse"
          title="ซ่อนช่องแชท (Alt + C) เพื่อขยายตารางสต็อกเต็มจอ"
          aria-label="ซ่อนช่องแชท"
        >
          <i class="fa-solid fa-angles-right"></i>
        </button>
      </div>
    </div>

    <!-- 🏷️ Chat Intent Filter Tabs -->
    <div class="chat-intent-tabs">
      <button class="chat-tab" :class="{ active: selectedChatTab === 'all' }" @click="selectedChatTab = 'all'">ทั้งหมด</button>
      <button class="chat-tab tab-cf" :class="{ active: selectedChatTab === 'buy' }" @click="selectedChatTab = 'buy'">จอง (CF)</button>
      <button class="chat-tab tab-shipping" :class="{ active: selectedChatTab === 'shipping' }" @click="selectedChatTab = 'shipping'">ส่ง</button>
      <button class="chat-tab tab-cancel" :class="{ active: selectedChatTab === 'cancel' }" @click="selectedChatTab = 'cancel'">ยกเลิก</button>
      <button class="chat-tab tab-question" :class="{ active: selectedChatTab === 'question' }" @click="selectedChatTab = 'question'" title="แสดงเฉพาะคำถามลูกค้าและข้อมูลช่วยตอบแม่ค้า">
        คำถาม
        <span v-if="questionTabCount > 0" class="tab-count-pill">{{ questionTabCount }}</span>
      </button>
      <button class="chat-tab tab-admin" :class="{ active: selectedChatTab === 'admin' }" @click="selectedChatTab = 'admin'">แอดมิน</button>
      <button
        type="button"
        class="chat-tab tab-author"
        :class="{ active: selectedAuthors.length > 0 || showAuthorDropdown }"
        @click="showAuthorDropdown = !showAuthorDropdown"
        title="เลือกรายชื่อลูกค้าที่ต้องการดูแชท"
      >
        <i class="fa-solid fa-filter"></i>
        <span>{{ selectedAuthors.length > 0 ? `ชื่อ (${selectedAuthors.length})` : 'กรองชื่อ' }}</span>
      </button>
    </div>


    <!-- 🎯 Active Author Filter Bar -->
    <div v-if="selectedAuthors.length > 0" class="active-author-bar">
      <div class="active-author-left">
        <i class="fa-solid fa-filter text-warning"></i>
        <span class="active-author-label">แสดงเฉพาะ ({{ filteredVisibleMessages.length }} ข้อความ):</span>
        <div class="active-author-chips">
          <span
            v-for="name in selectedAuthors"
            :key="name"
            class="author-chip"
          >
            {{ name }}
            <button type="button" class="chip-remove-btn" @click.stop="removeAuthor(name)" title="นำออก">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </span>
        </div>
      </div>
      <button type="button" class="btn-clear-author-filter" @click="clearAuthorFilter" title="ล้างตัวกรอง">
        <i class="fa-solid fa-rotate-left"></i> ล้าง
      </button>
    </div>

    <!-- 💡 Pinned Smart Answer HUD Banner (Auto-pins for 25s when customer asks about stored data) -->
    <Transition name="smart-hud-fade">
      <div
        v-if="pinnedSmartHud && activePinnedAnswer"
        :key="pinnedSmartHud.key"
        class="smart-hud-banner"
        :class="`tone-${activePinnedAnswer.tone}`"
      >
        <div class="smart-hud-top">
          <div class="smart-hud-title-group">
            <span class="smart-hud-badge">
              <i class="fa-solid fa-bolt"></i>
              {{ activePinnedAnswer.icon }} {{ activePinnedAnswer.categoryLabel }}
            </span>
            <span class="smart-hud-question" :title="pinnedSmartHud.chat.text">
              {{ pinnedSmartHud.chat.displayName }}: "{{ pinnedSmartHud.chat.text }}"
            </span>
          </div>
          <button
            type="button"
            class="smart-hud-close"
            @click="dismissPinnedHud"
            title="ปิดแถบช่วยตอบ (✕)"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="smart-hud-headline">
          {{ activePinnedAnswer.headline }}
        </div>
        <div v-if="activePinnedAnswer.subline" class="smart-hud-subline">
          {{ activePinnedAnswer.subline }}
        </div>

        <div
          v-if="activePinnedAnswer.pills && activePinnedAnswer.pills.length > 0"
          class="smart-answer-pills hud-pills"
        >
          <button
            v-for="(pill, pIdx) in activePinnedAnswer.pills"
            :key="pIdx"
            type="button"
            class="smart-pill"
            :class="[`pill-${pill.tone}`, { clickable: Boolean(pill.action) }]"
            @click.stop="handleSmartPillClick(pill, pinnedSmartHud.chat)"
          >
            {{ pill.text }}
          </button>
        </div>

        <div class="smart-hud-timer-bar"></div>
      </div>
    </Transition>

    <!-- 👥 Author Dropdown Popover -->
    <div v-if="showAuthorDropdown" class="author-dropdown-popover" @click.stop>
      <div class="author-popover-header">
        <div class="popover-title">
          <i class="fa-solid fa-user-tag text-warning"></i>
          <span>เลือกรายชื่อลูกค้าที่ต้องการกรอง</span>
        </div>
        <button type="button" class="popover-close-btn" @click="showAuthorDropdown = false">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="author-search-box">
        <i class="fa-solid fa-magnifying-glass search-icon"></i>
        <input
          type="text"
          v-model="authorSearchQuery"
          class="author-search-input"
          placeholder="ค้นหาชื่อที่แชท..."
        />
        <button v-if="authorSearchQuery" class="clear-search-btn" @click="authorSearchQuery = ''">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="author-popover-actions">
        <button type="button" class="btn-popover-act" @click="selectActiveBuyers" title="เลือกทุกคนที่ CF สินค้าในรอบนี้">
          🛒 เฉพาะคน CF รอบนี้
        </button>
        <button v-if="selectedAuthors.length > 0" type="button" class="btn-popover-act clear" @click="clearAuthorFilter">
          ล้างทั้งหมด
        </button>
      </div>

      <div class="author-list-scroll">
        <div v-if="filteredActiveChatters.length === 0" class="author-empty">
          ไม่พบรายชื่อในแชทสด
        </div>
        <div
          v-for="chatter in filteredActiveChatters"
          :key="chatter.norm"
          class="author-item-row"
          :class="{ selected: selectedAuthorsSet.has(chatter.norm) }"
          @click="toggleAuthorByName(chatter.name)"
        >
          <input
            type="checkbox"
            :checked="selectedAuthorsSet.has(chatter.norm)"
            @click.stop
            @change="toggleAuthorByName(chatter.name)"
            class="author-checkbox"
          />
          <div class="author-item-avatar" :style="{ backgroundColor: chatter.color || '#3b82f6' }">
            {{ chatter.name[0] || '?' }}
          </div>
          <span class="author-item-name">
            <CustomerTierBadge
              v-if="getChatterTier(chatter.name)"
              :tier="getChatterTier(chatter.name)"
              :tooltip="getChatterTierTooltip(chatter.name)"
              size="sm"
            />
            <span>{{ chatter.name }}</span>
          </span>
          <span class="author-item-count">{{ chatter.count }} ข้อความ</span>
        </div>
      </div>
    </div>

    <!-- ✅ Pull-to-Refresh Indicator -->
    <div
      class="pull-indicator"
      :class="{ pulling: isPulling, refreshing: isRefreshing }"
      :style="{ height: pullDistance + 'px' }"
    >
      <i class="fa-solid fa-sync" :class="{ spinning: isRefreshing }"></i>
      <span v-if="pullDistance > pullThreshold">ปล่อยเพื่อรีเฟรช</span>
      <span v-else-if="isPulling">ดึงลงเพื่อรีเฟรช</span>
    </div>

    <div
      id="chat-viewport"
      ref="chatViewport"
      data-lenis-prevent
      @scroll="handleScroll"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <!-- ✅ Load Previous Messages Button -->
      <button
        v-if="hasMoreMessages"
        class="load-more-btn"
        @click="loadMoreMessages"
      >
        ⬆️ โหลดข้อความเก่าเพิ่ม ({{ chatStore.messages.length - displayLimit }}
        ข้อความ)
      </button>

      <TransitionGroup name="chat-list" tag="div" id="chat-list">
        <ChatMessageRow
          v-for="chat in filteredVisibleMessages"
          :key="chat.id"
          v-memo="[chat.id, chat.displayName, chat.realName, chat.type, chat.text, chat.color, isAuthorFiltered(chat), getCustomerMetaKey(chat), chat.proxyCustomerName, chat.noteCategory, chat.isAdminNote, isBannedUser(chat), getSmartAnswerKey(chat)]"
          :chat="chat"
          :is-banned="isBannedUser(chat)"
          :is-author-filtered="isAuthorFiltered(chat)"
          :row-style="getChatRowStyle(chat)"
          :sender-tier="getChatSenderTier(chat)"
          :sender-tier-tooltip="getChatSenderTierTooltip(chat)"
          :customer-meta="getCustomerMeta(chat)"
          :proxy-customer-name="getAdminProxyCustomerName(chat)"
          :smart-answer="getSmartAnswer(chat)"
          @toggle-ban="confirmToggleBan"
          @edit-nickname="editNickname"
          @toggle-author-filter="toggleAuthorFilter"
          @chat-text-click="handleChatTextClick"
          @force-process="forceProcess"
          @pin-smart-hud="triggerPinnedSmartHud"
          @smart-pill-click="handleSmartPillClick"
        />
      </TransitionGroup>
    </div>

    <button v-if="showScrollButton" class="new-msg-btn" @click="scrollToBottom(false)">
      ข้อความใหม่ ⬇
    </button>

    <!-- ⌨️ Admin Quick Command Bar + Customer Autocomplete (Manual Backup / Instant Admin Proxy) -->
    <div class="chat-quick-cmd-wrap">
      <div
        v-if="showQuickSuggestions"
        class="quick-cmd-suggest-list"
        role="listbox"
        aria-label="รายชื่อลูกค้าแนะนำ"
      >
        <button
          v-for="(cust, idx) in quickSuggestions"
          :key="cust.name + '|' + cust.primaryHandle"
          type="button"
          class="quick-cmd-suggest-item"
          :class="{ active: idx === selectedSuggestionIdx }"
          @mousedown.prevent="selectQuickSuggestion(cust)"
        >
          <span class="suggest-name">{{ cust.name }}</span>
          <span v-if="cust.primaryHandle" class="suggest-handle">{{ cust.primaryHandle }}</span>
        </button>
      </div>

      <form class="chat-quick-cmd-bar" @submit.prevent="submitQuickCommand">
        <span class="quick-cmd-icon" title="พิมพ์คีย์ด่วนแอดมิน (เช่น 12 พี่กวาง, ยกเลิก 8, สมฤทธิ์ ส่งเลย)">
          <i class="fa-solid fa-bolt"></i>
        </span>
        <input
          ref="quickCmdInputRef"
          v-model="quickCommandText"
          type="text"
          class="quick-cmd-input"
          :placeholder="
            systemStore.currentVideoId && systemStore.currentVideoId !== 'demo'
              ? 'คีย์ด่วนแอดมิน: 12 กว / 14 15 @handle / ยกเลิก 8'
              : 'เชื่อมต่อไลฟ์หรือเปิดกระดานสำรองก่อนพิมพ์คีย์ด่วน...'
          "
          :disabled="isSendingQuickCmd || !systemStore.currentVideoId || systemStore.currentVideoId === 'demo'"
          autocomplete="off"
          @focus="isQuickCmdFocused = true"
          @blur="handleQuickCmdBlur"
          @keydown="handleQuickCmdKeydown"
        />
        <button
          type="submit"
          class="quick-cmd-send"
          :disabled="
            isSendingQuickCmd ||
            !quickCommandText.trim() ||
            !systemStore.currentVideoId ||
            systemStore.currentVideoId === 'demo'
          "
          title="ส่งคำสั่งเข้ากระดาน & ออกเสียง"
        >
          <i :class="isSendingQuickCmd ? 'fa-solid fa-hourglass-half' : 'fa-solid fa-paper-plane'"></i>
        </button>
      </form>
    </div>

    <!-- ✏️ Modal แก้ไขข้อมูลลูกค้า (ชื่อเล่น, ที่อยู่, ช่องทางติดต่อ) -->
    <CustomerQuickEditModal ref="quickEditModalRef" />
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick, defineAsyncComponent } from "vue";
import { useChatStore, isPriceAnnouncementMessage } from "../stores/chat";
import { useStockStore } from "../stores/stock";
import { useSystemStore } from "../stores/system";
import { useCustomerStore } from "../stores/customer";
import { useBlacklistStore } from "../stores/blacklist";
import { useNicknameStore } from "../stores/nickname";
import {
  resolveAdminProxyCustomerName,
  isChatAdminSender,
  buildCustomerMetaKey,
  formatVipSpendBadge,
  formatVipSpendTooltip,
  buildSmartAnswerKey,
  isQuestionTabChatMessage,
} from "../utils/chatRowUtils";
import { useAudio } from "../composables/useAudio";
import { useChatProcessor } from "../composables/useChatProcessor";
import { buildAdminCommandChatItem } from "../utils/manualLiveMode";
import {
  buildCustomerDirectory,
  extractQuickCommandQuery,
  filterCustomerSuggestions,
  applyCustomerSuggestion,
} from "../utils/quickCommandAutocomplete";

// 🚀 Performance: Lazy load CustomerQuickEditModal on demand
const CustomerQuickEditModal = defineAsyncComponent(() => import("./CustomerQuickEditModal.vue"));
import { ref as dbRef, update, onValue } from "firebase/database";
import { db } from "../composables/useFirebase";
import { sanitizeDbKey } from "../utils/dbUtils";
import Swal from "sweetalert2";
import {
  extractAdminCustomerName,
  evaluateChatScrollState,
  isAdminUser,
} from "../utils/chatParserUtils";
import {
  formatChatClockTime,
  getCustomerRowColor,
  getChatRowStyle as buildHybridChatRowStyle,
  getIntentBadge,
  getChannelLabel,
  getChannelShortText,
  getChannelIcon,
  renderAdminProxyHtml,
  resolveChatRuns,
} from "../utils/chatDisplayUtils";
import { logger } from "../utils/logger";
import { normalizeName } from "../utils/addressParser";
import { isSmartQuestionText } from "../utils/smartAnswerUtils";
import { useSmartAnswerLookup } from "../composables/useSmartAnswerLookup";
import {
  getCustomerTierFromMeta,
  formatCustomerSpendAmount,
  formatCustomerTierTooltip,
} from "../utils/customerTierUtils";
import CustomerTierBadge from "./CustomerTierBadge.vue";
import ChatMessageRow from "./chat/ChatMessageRow.vue";

const chatStore = useChatStore();
const stockStore = useStockStore();
const systemStore = useSystemStore();
const customerStore = useCustomerStore();
const blacklistStore = useBlacklistStore();
const nicknameStore = useNicknameStore();
const { resetVoice, playSfx } = useAudio();
const { processMessage } = useChatProcessor();
let chatUnsubscribe = null;

const chatViewport = ref(null);
const quickEditModalRef = ref(null);
const quickCmdInputRef = ref(null);
const quickCommandText = ref("");
const isSendingQuickCmd = ref(false);
const isQuickCmdFocused = ref(false);
const selectedSuggestionIdx = ref(0);
const dismissedSuggestionForInput = ref("");
const showScrollButton = ref(false);

const quickCustomerDirectory = computed(() =>
  buildCustomerDirectory({
    nicknames: nicknameStore.nicknames,
    addressBook: customerStore.addressBook,
    deliveryByNormKey: customerStore.deliveryByNormKey,
  }),
);

const quickSuggestions = computed(() => {
  if (!isQuickCmdFocused.value) return [];
  if (dismissedSuggestionForInput.value === quickCommandText.value) return [];
  const { query } = extractQuickCommandQuery(quickCommandText.value);
  if (!query) return [];
  return filterCustomerSuggestions(quickCustomerDirectory.value, query, 6);
});

const showQuickSuggestions = computed(() => quickSuggestions.value.length > 0);

watch(quickSuggestions, () => {
  selectedSuggestionIdx.value = 0;
});

function selectQuickSuggestion(cust) {
  if (!cust?.name) return;
  const updated = applyCustomerSuggestion(quickCommandText.value, cust.name);
  quickCommandText.value = updated;
  dismissedSuggestionForInput.value = updated;
  selectedSuggestionIdx.value = 0;
  nextTick(() => quickCmdInputRef.value?.focus());
}

function handleQuickCmdBlur() {
  setTimeout(() => {
    isQuickCmdFocused.value = false;
  }, 120);
}

function handleQuickCmdKeydown(e) {
  if (!showQuickSuggestions.value) return;
  const len = quickSuggestions.value.length;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    selectedSuggestionIdx.value = (selectedSuggestionIdx.value + 1) % len;
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    selectedSuggestionIdx.value = (selectedSuggestionIdx.value - 1 + len) % len;
  } else if (e.key === "Tab" || (e.key === "Enter" && selectedSuggestionIdx.value >= 0)) {
    const chosen = quickSuggestions.value[selectedSuggestionIdx.value];
    // On Enter, if exact name is already typed, let form submit normally!
    const { query } = extractQuickCommandQuery(quickCommandText.value);
    if (chosen && query.toLowerCase() !== chosen.name.toLowerCase()) {
      e.preventDefault();
      selectQuickSuggestion(chosen);
    }
  } else if (e.key === "Escape") {
    e.preventDefault();
    dismissedSuggestionForInput.value = quickCommandText.value;
  }
}

async function submitQuickCommand() {
  const raw = quickCommandText.value.trim();
  const targetVideoId = systemStore.currentVideoId;
  if (!raw || isSendingQuickCmd.value) return;
  if (!targetVideoId || targetVideoId === "demo") {
    Swal.fire({
      toast: true,
      position: "top",
      icon: "warning",
      title: "กรุณาเชื่อมต่อไลฟ์ หรือเปิดกระดานสำรองก่อนพิมพ์คีย์ด่วน",
      showConfirmButton: false,
      timer: 2600,
    });
    return;
  }

  const item = buildAdminCommandChatItem(raw);
  if (!item) return;

  isSendingQuickCmd.value = true;
  quickCommandText.value = "";
  try {
    await processMessage(item, targetVideoId);
    await nextTick();
    scrollToBottom(false);
  } catch (err) {
    logger.error("Quick admin command error:", err);
    quickCommandText.value = raw;
    Swal.fire({
      toast: true,
      position: "top",
      icon: "error",
      title: "ส่งคำสั่งไม่สำเร็จ กรุณาลองใหม่",
      showConfirmButton: false,
      timer: 2500,
    });
  } finally {
    isSendingQuickCmd.value = false;
    await nextTick();
    quickCmdInputRef.value?.focus();
  }
}
const displayLimit = ref(200); // ✅ Pagination: Start with last 200 messages
let isUserScrolling = false;
let isProgrammaticScroll = false;
let lastScrollTop = 0;
let lastScrollHeight = 0;
let chatResizeObserver = null;
let programmaticScrollTimer = null;
let scrollConfirmFrame = null;

// ✅ Pull-to-Refresh State
const isPulling = ref(false);
const isRefreshing = ref(false);
const pullDistance = ref(0);
const pullThreshold = 80; // Minimum pull distance to trigger refresh
let touchStartY = 0;
let canPull = false;
let pullResetTimer = null;

const selectedChatTab = ref("all");
const showNewMsgPill = ref(false);

// 👥 Customer Author Filter & Address Sync State (Shared via customerStore)
const selectedAuthors = ref([]);
const showAuthorDropdown = ref(false);
const authorSearchQuery = ref("");
const addressBook = computed(() => customerStore.addressBook);
const deliveryCustomers = computed(() => customerStore.deliveryByNormKey);
const cleanupFns = [];

// 🚀 Performance: O(1) Author Name Lookup via Set
const selectedAuthorsSet = computed(() => {
  return new Set(selectedAuthors.value.map((a) => normalizeName(a)));
});

function isAuthorFiltered(chat) {
  if (!chat || selectedAuthors.value.length === 0) return false;
  const name1 = normalizeName(chat.displayName || chat.authorName || "");
  const name2 = chat.realName ? normalizeName(chat.realName) : "";
  return selectedAuthorsSet.value.has(name1) || (name2 && selectedAuthorsSet.value.has(name2));
}

function toggleAuthorFilter(chat) {
  const targetName = chat.displayName || chat.authorName || chat.realName;
  if (!targetName) return;
  toggleAuthorByName(targetName);
}

function toggleAuthorByName(rawName) {
  if (!rawName) return;
  const norm = normalizeName(rawName);
  const idx = selectedAuthors.value.findIndex((a) => normalizeName(a) === norm);
  if (idx >= 0) {
    selectedAuthors.value.splice(idx, 1);
  } else {
    selectedAuthors.value.push(rawName.trim());
  }
}

function removeAuthor(authorName) {
  const norm = normalizeName(authorName);
  selectedAuthors.value = selectedAuthors.value.filter((a) => normalizeName(a) !== norm);
}

function clearAuthorFilter() {
  selectedAuthors.value = [];
  authorSearchQuery.value = "";
}

function selectActiveBuyers() {
  const buyers = new Set();
  if (stockStore.stockData) {
    Object.values(stockStore.stockData).forEach((item) => {
      if (item && item.owner && typeof item.owner === "string") {
        buyers.add(item.owner.trim());
      }
    });
  }
  if (buyers.size === 0) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "info",
      title: "ยังไม่มีลูกค้า CF ในรอบนี้",
      showConfirmButton: false,
      timer: 2000,
    });
    return;
  }
  selectedAuthors.value = Array.from(buyers);
  showAuthorDropdown.value = false;
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: `🎯 กรองเฉพาะลูกค้า CF ${buyers.size} รายแล้ว`,
    showConfirmButton: false,
    timer: 2000,
  });
}

// 👤 ดึงชื่อลูกค้าเป้าหมายสำหรับข้อความที่ admin จองให้/สั่งส่งให้ (Memoized per chat message)
function getAdminProxyCustomerName(chat) {
  return resolveAdminProxyCustomerName(chat, addressBook.value, deliveryCustomers.value);
}

// 🏷️ Customer Metadata (Address, Channel, Payment, Spend Tier) Fast O(1) Memoized Lookup

function getChatSenderMeta(chat) {
  if (!chat) return null;
  const proxyName = getAdminProxyCustomerName(chat);
  if (proxyName) {
    return customerStore.getCustomerMetaByName(proxyName, chat.proxyUid || null);
  }
  if (isChatAdminSender(chat)) return null;
  const rawName = chat.displayName || chat.authorName || "";
  return customerStore.getCustomerMetaByName(rawName, chat.uid, chat.realName);
}

function getChatSenderTier(chat) {
  if (!chat) return null;
  const proxyName = getAdminProxyCustomerName(chat);
  if (!proxyName && isChatAdminSender(chat)) return null;
  return getCustomerTierFromMeta(getChatSenderMeta(chat));
}

function getChatSenderTierTooltip(chat) {
  if (!chat) return "";
  const proxyName = getAdminProxyCustomerName(chat);
  if (!proxyName && isChatAdminSender(chat)) return "";
  return formatCustomerTierTooltip(getChatSenderMeta(chat));
}

function getChatterTier(name) {
  if (!name || isAdminUser(name)) return null;
  return getCustomerTierFromMeta(customerStore.getCustomerMetaByName(name));
}

function getChatterTierTooltip(name) {
  if (!name || isAdminUser(name)) return "";
  return formatCustomerTierTooltip(customerStore.getCustomerMetaByName(name));
}

function getCustomerMeta(chat) {
  if (!chat) return null;
  const proxyName = getAdminProxyCustomerName(chat);
  if (!proxyName && isChatAdminSender(chat)) {
    return null;
  }
  const rawName = proxyName || chat.displayName || chat.authorName || "";
  const targetUid = proxyName ? (chat.proxyUid || null) : chat.uid;
  const realName = !proxyName ? chat.realName : null;

  return customerStore.getCustomerMetaByName(rawName, targetUid, realName);
}

function getCustomerMetaKey(chat) {
  return buildCustomerMetaKey({
    meta: getCustomerMeta(chat),
    proxyName: getAdminProxyCustomerName(chat) || "",
    senderTier: getChatSenderTier(chat),
  });
}

// 💡 Smart Seller Answer Assistant (Visual-Only, Zero Extra Firebase Queries)
const SMART_HUD_DURATION_MS = 25000; // Pin at top of ChatPanel for 25 seconds
const pinnedSmartHud = ref(null);
let pinnedHudTimer = null;
let lastEvaluatedHudMsgId = null;

const getSmartAnswer = useSmartAnswerLookup(() => ({
    stockData: stockStore.stockData,
    deliveryByNormKey: deliveryCustomers.value,
    addressBook: addressBook.value,
    currentVideoId: systemStore.currentVideoId,
  }), isBannedUser);

function getSmartAnswerKey(chat) {
  return buildSmartAnswerKey(getSmartAnswer(chat));
}

const activePinnedAnswer = computed(() => {
  if (!pinnedSmartHud.value || !pinnedSmartHud.value.chat) return null;
  return getSmartAnswer(pinnedSmartHud.value.chat);
});

function isQuestionTabMessage(m) {
  return isQuestionTabChatMessage(m, {
    isPriceAnnouncement: isPriceAnnouncementMessage(m),
    isBanned: isBannedUser(m),
    hasSmartAnswer: Boolean(getSmartAnswer(m)),
  });
}

const questionTabCount = computed(() => {
  const msgs = chatStore.messages;
  let count = 0;
  for (let i = 0; i < msgs.length; i++) {
    if (isQuestionTabMessage(msgs[i])) count++;
  }
  return count;
});

function triggerPinnedSmartHud(chat) {
  if (!chat) return;
  const ans = getSmartAnswer(chat);
  if (!ans) return;

  if (pinnedHudTimer) {
    clearTimeout(pinnedHudTimer);
    pinnedHudTimer = null;
  }

  pinnedSmartHud.value = {
    chat,
    key: `${chat.id}_${Date.now()}`,
  };

  pinnedHudTimer = setTimeout(() => {
    pinnedSmartHud.value = null;
    pinnedHudTimer = null;
  }, SMART_HUD_DURATION_MS);
}

function dismissPinnedHud() {
  if (pinnedHudTimer) {
    clearTimeout(pinnedHudTimer);
    pinnedHudTimer = null;
  }
  pinnedSmartHud.value = null;
}

function handleSmartPillClick(pill, chat) {
  if (!pill || !pill.action) return;
  if (pill.action === "jump-to-item" && pill.itemId) {
    window.dispatchEvent(
      new CustomEvent("manowzab:jump-to-item", { detail: { itemId: pill.itemId } })
    );
  } else if (pill.action === "show-owner-items" && pill.ownerName) {
    window.dispatchEvent(
      new CustomEvent("manowzab:show-owner-items", { detail: { ownerName: pill.ownerName } })
    );
  } else if (pill.action === "edit-customer" && chat) {
    editNickname(chat);
  }
}

// 👥 Unique Active Chatters for Popover
const activeChatters = computed(() => {
  const map = new Map();
  const msgs = chatStore.messages;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    const name = m.displayName || m.authorName || m.realName;
    if (!name) continue;
    const norm = normalizeName(name);
    if (!map.has(norm)) {
      map.set(norm, {
        name,
        norm,
        count: 1,
        color: m.color,
      });
    } else {
      map.get(norm).count++;
    }
  }
  return Array.from(map.values());
});

const filteredActiveChatters = computed(() => {
  const q = authorSearchQuery.value.trim().toLowerCase();
  if (!q) return activeChatters.value;
  return activeChatters.value.filter((c) => c.name.toLowerCase().includes(q));
});

// 🚀 Performance: Single-pass Filter & Pagination to avoid intermediate array allocations
const visibleMessages = computed(() => {
  const validMsgs = chatStore.messages.filter((m) => !isPriceAnnouncementMessage(m));
  const start = Math.max(0, validMsgs.length - displayLimit.value);
  return validMsgs.slice(start);
});

const filteredVisibleMessages = computed(() => {
  const allMsgs = chatStore.messages;
  const total = allMsgs.length;
  const tab = selectedChatTab.value;
  const limit = displayLimit.value;
  const authorSet = selectedAuthorsSet.value;
  const hasAuthorFilter = authorSet.size > 0;

  if (tab === "all" && !hasAuthorFilter) {
    const validMsgs = allMsgs.filter((m) => !isPriceAnnouncementMessage(m));
    const start = Math.max(0, validMsgs.length - limit);
    return validMsgs.slice(start);
  }

  // Filter backwards to get the latest matching limit messages
  const result = [];
  for (let i = total - 1; i >= 0 && result.length < limit; i--) {
    const m = allMsgs[i];
    if (isPriceAnnouncementMessage(m)) continue;

    // 1. Author Filter Check (O(1))
    if (hasAuthorFilter) {
      const n1 = normalizeName(m.displayName || m.authorName || "");
      const n2 = m.realName ? normalizeName(m.realName) : "";
      if (!authorSet.has(n1) && (!n2 || !authorSet.has(n2))) {
        continue;
      }
    }

    // 2. Tab Filter Check
    if (
      tab === "all" ||
      (tab === "buy" && m.type === "buy") ||
      (tab === "shipping" && m.type === "shipping") ||
      (tab === "cancel" && m.type === "cancel") ||
      (tab === "question" && isQuestionTabMessage(m)) ||
      (tab === "admin" && (m.isAdmin || m.type === "question"))
    ) {
      result.unshift(m);
    }
  }
  return result;
});

// ✅ Check if there are more messages to load
const hasMoreMessages = computed(() => {
  return chatStore.messages.length > displayLimit.value;
});

// ✅ Helper: Get Badge Info for Message Intent
// 🛡️ Helper: Check if user is banned
function isBannedUser(chat) {
  if (!chat) return false;
  if (chat.isBanned || chat.type === "banned") return true;
  return blacklistStore.isBanned(chat.uid, chat.realName || chat.displayName || chat.authorName);
}

// 🚫 Helper: Quick Ban / Unban from Chat Row
async function confirmToggleBan(chat) {
  if (!chat) return;
  const userName = chat.displayName || chat.realName || chat.authorName || "ลูกค้า";
  const userUid = chat.uid;
  const isBanned = isBannedUser(chat);

  if (isBanned) {
    const banRecord = blacklistStore.getBanInfo(userUid, userName);
    const res = await Swal.fire({
      titleText: `ปลดแบนคุณ ${userName}?`,
      text: "ลูกค้าจะสามารถส่งเสียงอ่านและจองสินค้าได้ตามปกติ",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#64748b",
      confirmButtonText: "ปลดแบน",
      cancelButtonText: "ยกเลิก",
    });

    if (res.isConfirmed) {
      try {
        const unbanKey =
          banRecord?.channelId ||
          banRecord?.normName ||
          banRecord?.displayName ||
          userUid ||
          userName;
        await blacklistStore.unbanUser(unbanKey);
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          titleText: `ปลดแบนคุณ ${userName} แล้ว`,
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } catch (err) {
        logger.error("Unban error:", err);
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาดในการปลดแบน",
          text: err.message || "ไม่สามารถปลดแบนได้",
        });
      }
    }
  } else {
    const { value: formValues } = await Swal.fire({
      titleText: `🚫 แบนคุณ ${userName}?`,
      html: `
        <div style="text-align: left; font-size: 0.9rem; margin-top: 10px;">
          <p style="color: #94a3b8; margin-bottom: 8px;">ผู้ใช้ที่ถูกแบนจะไม่สามารถจองสินค้าได้ และระบบจะปิดเสียงอ่าน/เอฟเฟกต์อัตโนมัติ</p>
          <label style="display: block; font-weight: bold; margin-bottom: 4px; color: #cbd5e1;">เหตุผลในการแบน:</label>
          <select id="swal-ban-reason" class="swal2-select" style="display: block; width: 100%; margin: 0 0 10px 0; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 8px;">
            <option value="CF แล้วไม่โอน / หายเงียบ">CF แล้วไม่โอน / หายเงียบ</option>
            <option value="ก่อกวน / กวนประสาทในไลฟ์">ก่อกวน / กวนประสาทในไลฟ์</option>
            <option value="ยกเลิกออเดอร์ซ้ำๆ">ยกเลิกออเดอร์ซ้ำๆ</option>
            <option value="ใช้คำพูดไม่สุภาพ">ใช้คำพูดไม่สุภาพ</option>
            <option value="custom">เหตุผลอื่นๆ (ระบุข้างล่าง)...</option>
          </select>
          <input id="swal-custom-reason" class="swal2-input" placeholder="ระบุเหตุผลเพิ่มเติม" style="display: none; width: 100%; margin: 0; background: #0f172a; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 8px; font-size: 0.9rem;" />
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "🚫 ยืนยันการแบน",
      cancelButtonText: "ยกเลิก",
      didOpen: () => {
        const selectEl = document.getElementById("swal-ban-reason");
        const customInput = document.getElementById("swal-custom-reason");
        if (selectEl && customInput) {
          selectEl.addEventListener("change", (e) => {
            customInput.style.display = e.target.value === "custom" ? "block" : "none";
          });
        }
      },
      preConfirm: () => {
        const selectEl = document.getElementById("swal-ban-reason");
        const customInput = document.getElementById("swal-custom-reason");
        let reason = selectEl ? selectEl.value : "CF แล้วไม่โอน / ก่อกวน";
        if (reason === "custom") {
          reason = customInput?.value?.trim() || "CF แล้วไม่โอน / ก่อกวน";
        }
        return { reason };
      },
    });

    if (formValues) {
      try {
        await blacklistStore.banUser({
          channelId: userUid,
          displayName: userName,
          reason: formValues.reason,
          bannedBy: "แอดมิน (คลิกจากรูปโปรไฟล์)",
        });

        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          titleText: `แบนคุณ ${userName} เรียบร้อยแล้ว`,
          showConfirmButton: false,
          timer: 2000,
          timerProgressBar: true,
        });
      } catch (err) {
        logger.error("Ban error:", err);
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาดในการแบน",
          text: err.message || "ไม่สามารถบันทึกสถานะแบนได้",
        });
      }
    }
  }
}

// 🎨 Helper: Generate calm Quiet Luxury tint and subtle left accent from customer signature color
function getChatRowStyle(chat) {
  return buildHybridChatRowStyle(chat, isBannedUser(chat));
}

function formatTime(timestamp) {
  return formatChatClockTime(timestamp);
}

// ✏️ เปิด Modal แก้ไขข้อมูลลูกค้าของ proxy customer
function editProxyCustomer(chat) {
  const proxyName = getAdminProxyCustomerName(chat);
  if (!proxyName) return;
  if (quickEditModalRef.value) {
    quickEditModalRef.value.open({
      displayName: proxyName,
      realName: proxyName,
      authorName: proxyName,
      uid: chat.proxyUid || null,
      isProxyEdit: true,
    });
  }
}

// ✅ Edit Customer Info Logic (ชื่อเล่น, ที่อยู่, ช่องทางติดต่อ)
function editNickname(chat) {
  const proxyName = getAdminProxyCustomerName(chat);
  if (proxyName) {
    editProxyCustomer(chat);
    return;
  }
  if (
    chat?.isAdmin ||
    isAdminUser(chat?.realName || chat?.authorName || "", chat?.displayName || "")
  ) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "info",
      title: "บัญชีแอดมินไม่สามารถแก้ไขเป็นข้อมูลลูกค้าได้",
      showConfirmButton: false,
      timer: 2200,
    });
    return;
  }
  if (quickEditModalRef.value) {
    quickEditModalRef.value.open(chat);
  }
}

// 🌟 เรนเดอร์ข้อความแชทพร้อมไฮไลต์ชื่อลูกค้าที่ admin จองให้ / สั่งส่ง / บันทึกโน้ต
function renderAdminProxyText(chat) {
  return renderAdminProxyHtml(chat, getAdminProxyCustomerName(chat));
}

function handleChatTextClick(event, chat) {
  if (event?.target && event.target.closest(".chat-highlight-name")) {
    event.stopPropagation();
    editProxyCustomer(chat);
  }
}

// 🌟 Helper: Resolves message runs with automatic detection of YouTube official custom emotes
function getChatRuns(chat) {
  return resolveChatRuns(chat);
}

// ตรวจจับการ Scroll (แยกแยะการเลื่อนขึ้นของผู้ใช้จริง ออกจากกรณีความสูงแชทขยายตัวตอนโหลดข้อมูล/ป้ายชื่อลูกค้า)
function handleScroll() {
  const el = chatViewport.value;
  if (!el) return;

  const state = evaluateChatScrollState({
    scrollTop: el.scrollTop,
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
    lastScrollTop,
    lastScrollHeight,
    isUserScrolling,
    isProgrammaticScroll,
    bottomThreshold: 30,
  });

  lastScrollTop = state.lastScrollTop;
  lastScrollHeight = state.lastScrollHeight;
  isUserScrolling = state.isUserScrolling;
  showScrollButton.value = state.showScrollButton;

  if (state.shouldAutoScroll) {
    scrollToBottom(false);
  }
}

// ✅ Phase 3.2: Scroll throttle ด้วย requestAnimationFrame
// ป้องกัน Layout Thrashing เมื่อแชทเข้ามารัวๆ — multiple scroll requests ใน 1 frame
// จะถูก coalesce เป็น 1 scroll call แทนที่จะ force layout ทุกครั้ง
let scrollAnimFrame = null;
let scrollPending = false; // ✅ pending flag — ป้องกัน RAF stack ซ้อน
let lastSmoothScrollTime = 0;

function scrollToBottom(isSmooth = false) {
  const el = chatViewport.value;
  if (!el) return;

  showScrollButton.value = false;
  showNewMsgPill.value = false;
  isUserScrolling = false;

  const now = performance.now();
  // ป้องกันกรณีส่ง PointerEvent เข้ามา หรือสั่ง smooth scroll ซ้อนกันถี่เกินไป (ต้องห่างกันอย่างน้อย 300ms)
  const useSmooth = (isSmooth === true) && (now - lastSmoothScrollTime > 300);
  if (isSmooth === true) {
    lastSmoothScrollTime = now;
  }

  if (useSmooth) {
    // Smooth scroll: execute immediately (user-initiated, no coalescing needed)
    if (scrollAnimFrame) {
      cancelAnimationFrame(scrollAnimFrame);
      scrollAnimFrame = null;
    }
    if (scrollConfirmFrame) {
      cancelAnimationFrame(scrollConfirmFrame);
      scrollConfirmFrame = null;
    }
    scrollPending = false;
    isProgrammaticScroll = true;
    el.scrollTo({ top: el.scrollHeight + 1000, behavior: "smooth" });
    if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer);
    programmaticScrollTimer = setTimeout(() => {
      isProgrammaticScroll = false;
      programmaticScrollTimer = null;
      if (chatViewport.value && !isUserScrolling) {
        lastScrollTop = chatViewport.value.scrollTop;
        lastScrollHeight = chatViewport.value.scrollHeight;
      }
    }, 350);
  } else {
    // Instant scroll: ถ้ามี RAF pending อยู่แล้ว ไม่ต้อง queue อีก (coalesce)
    if (scrollPending) return;
    scrollPending = true;
    scrollAnimFrame = requestAnimationFrame(() => {
      scrollPending = false;
      scrollAnimFrame = null;
      const container = chatViewport.value;
      if (!container) return;
      isProgrammaticScroll = true;
      container.scrollTop = container.scrollHeight;
      lastScrollTop = container.scrollTop;
      lastScrollHeight = container.scrollHeight;
      showScrollButton.value = false;
      showNewMsgPill.value = false;
      isUserScrolling = false;

      // Double-RAF: ยืนยันตำแหน่งล่างสุดในเฟรมถัดไปหลัง Browser คำนวณ Layout/Transition เสร็จสิ้น
      if (scrollConfirmFrame) cancelAnimationFrame(scrollConfirmFrame);
      scrollConfirmFrame = requestAnimationFrame(() => {
        scrollConfirmFrame = null;
        const c2 = chatViewport.value;
        if (c2 && !isUserScrolling) {
          c2.scrollTop = c2.scrollHeight;
          lastScrollTop = c2.scrollTop;
          lastScrollHeight = c2.scrollHeight;
        }
        isProgrammaticScroll = false;
      });
    });
  }
}


// ✅ Load more messages (pagination)
function loadMoreMessages() {
  const el = chatViewport.value;
  if (!el) return;

  // Save current scroll height to preserve position
  const oldScrollHeight = el.scrollHeight;
  isUserScrolling = true;

  // Increase display limit by 200 messages
  displayLimit.value += 200;

  // Wait for DOM update, then adjust scroll to preserve position
  nextTick(() => {
    const newScrollHeight = el.scrollHeight;
    const scrollDiff = newScrollHeight - oldScrollHeight;
    el.scrollTop += scrollDiff;
    lastScrollTop = el.scrollTop;
    lastScrollHeight = newScrollHeight;
  });
}

// เมื่อมีข้อความใหม่ (รองรับทั้งกรณีความยาวเพิ่มขึ้น และกรณีแตะเพดาน MAX_MESSAGES = 500)
watch(
  () => [
    chatStore.messages.length,
    chatStore.messages[chatStore.messages.length - 1]?.id,
  ],
  async () => {
    const latestMsg = chatStore.messages[chatStore.messages.length - 1];
    if (latestMsg && latestMsg.id !== lastEvaluatedHudMsgId) {
      lastEvaluatedHudMsgId = latestMsg.id;
      const now = Date.now();
      // Auto-pin Smart Answer HUD for 25s when a fresh stored-data question arrives
      if (!latestMsg.timestamp || now - latestMsg.timestamp <= 60000) {
        if (getSmartAnswer(latestMsg)) {
          triggerPinnedSmartHud(latestMsg);
        }
      }
    }

    await nextTick();
    // ถ้า User ไม่ได้เลื่อนดูประวัติอยู่ ให้เลื่อนลงอัตโนมัติแบบ instant fast scroll
    if (!isUserScrolling) {
      scrollToBottom(false);
    } else {
      // ถ้าดูประวัติอยู่ ให้โชว์ปุ่มแจ้งเตือน
      showScrollButton.value = true;
    }
  },
  { flush: "post" },
);

// เมื่อสลับแท็บกรองประเภทแชท หรือเปลี่ยนตัวกรองรายชื่อลูกค้า ให้เลื่อนไปยังข้อความล่าสุดเสมอ
watch(
  [selectedChatTab, () => selectedAuthors.value.length],
  async () => {
    isUserScrolling = false;
    await nextTick();
    scrollToBottom(false);
  },
  { flush: "post" },
);

onMounted(() => {
  scrollToBottom(false);

  // ✅ Observe #chat-list & #chat-viewport height changes (เช่น เมื่อโหลดป้ายสถานะลูกค้า/ป้ายชื่อแอดมิน/ฟอนต์/อิโมจิเสร็จ)
  if (typeof ResizeObserver !== "undefined" && chatViewport.value) {
    chatResizeObserver = new ResizeObserver(() => {
      if (!isUserScrolling) {
        scrollToBottom(false);
      }
    });
    chatResizeObserver.observe(chatViewport.value);
    const chatListEl = chatViewport.value.querySelector("#chat-list");
    if (chatListEl) {
      chatResizeObserver.observe(chatListEl);
    }
  }

  // ✅ Initialize Firebase Chat Sync
  if (systemStore.currentVideoId) {
    if (chatUnsubscribe) chatUnsubscribe();
    chatUnsubscribe = chatStore.syncFromFirebase(systemStore.currentVideoId);
    logger.info("✅ Chat sync initialized for:", systemStore.currentVideoId);
  }

  // ✅ Real-time Customer & Address Book Sync via Shared Store
  const unsubCustomers = customerStore.initCustomerListeners();
  if (unsubCustomers) cleanupFns.push(unsubCustomers);
});

onUnmounted(() => {
  // ✅ Clean up real-time Firebase listeners
  cleanupFns.forEach((fn) => {
    if (typeof fn === "function") fn();
  });
  cleanupFns.length = 0;

  // ✅ Clean up ResizeObserver
  if (chatResizeObserver) {
    chatResizeObserver.disconnect();
    chatResizeObserver = null;
  }

  // ✅ Phase 3.2: Cancel pending RAF scroll ป้องกัน callback ทำงานหลัง unmount
  if (scrollAnimFrame) {
    cancelAnimationFrame(scrollAnimFrame);
    scrollAnimFrame = null;
  }
  if (scrollConfirmFrame) {
    cancelAnimationFrame(scrollConfirmFrame);
    scrollConfirmFrame = null;
  }
  if (programmaticScrollTimer) {
    clearTimeout(programmaticScrollTimer);
    programmaticScrollTimer = null;
  }
  scrollPending = false;
  isProgrammaticScroll = false;
  if (chatUnsubscribe) {
    chatUnsubscribe();
    chatUnsubscribe = null;
  }
  if (pullResetTimer) {
    clearTimeout(pullResetTimer);
    pullResetTimer = null;
  }
  if (pinnedHudTimer) {
    clearTimeout(pinnedHudTimer);
    pinnedHudTimer = null;
  }
  if (typeof Swal !== "undefined" && Swal.isVisible()) {
    Swal.close();
  }
});

// ✅ Watch for Video ID changes to re-sync (and unsubscribe cleanly if cleared)
watch(
  () => systemStore.currentVideoId,
  (newVideoId, oldVideoId) => {
    if (newVideoId && newVideoId !== oldVideoId) {
      logger.info(
        `🔄 Video ID changed from ${oldVideoId} to ${newVideoId}, re-syncing chat...`,
      );
      isUserScrolling = false;
      showScrollButton.value = false;
      if (chatUnsubscribe) chatUnsubscribe();
      chatUnsubscribe = chatStore.syncFromFirebase(newVideoId);
      nextTick(() => scrollToBottom(false));
    } else if (!newVideoId && oldVideoId) {
      if (chatUnsubscribe) {
        chatUnsubscribe();
        chatUnsubscribe = null;
      }
      chatStore.clearChat({ clearIdb: false });
    }
  },
);

// ✅ Watch for chat collapse / expand: Reset unread counter and auto-scroll to bottom on expand
watch(
  () => systemStore.isChatCollapsed,
  (isCollapsed) => {
    if (!isCollapsed) {
      chatStore.resetUnreadCollapsed();
      nextTick(() => {
        scrollToBottom(false);
      });
    }
  },
);

// ✅ Force Process Logic (🛒 คีย์ด่วน)
async function forceProcess(chat) {
  const el = chatViewport.value;
  const savedScrollTop = el ? el.scrollTop : null;
  const wasAtBottom = el ? (el.scrollHeight - el.scrollTop - el.clientHeight < 50) : false;

  const { value: formValues } = await Swal.fire({
    title: "บังคับตัดสต็อก",
    html:
      `<input id="swal-input1" class="swal2-input" placeholder="รหัสสินค้า (เช่น 1)" value="" autofocus>` +
      `<input id="swal-input2" class="swal2-input" placeholder="ราคา (ไม่ใส่ก็ได้)" value="">`,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: "บันทึก",
    cancelButtonText: "ยกเลิก",
    heightAuto: false,
    returnFocus: false,
    preConfirm: () => {
      const numVal = document.getElementById("swal-input1")?.value?.trim();
      const priceVal = document.getElementById("swal-input2")?.value?.trim();
      if (!numVal || !/^\d+$/.test(numVal)) {
        Swal.showValidationMessage("กรุณาระบุรหัสสินค้าเป็นตัวเลข (1–300)");
        return false;
      }
      const parsedNum = Number.parseInt(numVal, 10);
      if (parsedNum < 1 || parsedNum > 300) {
        Swal.showValidationMessage("รหัสสินค้าต้องอยู่ระหว่าง 1 ถึง 300");
        return false;
      }
      let parsedPrice = null;
      if (priceVal) {
        if (!/^\d+$/.test(priceVal) || Number.parseInt(priceVal, 10) <= 0) {
          Swal.showValidationMessage("ราคาต้องเป็นตัวเลขจำนวนเต็มบวก");
          return false;
        }
        parsedPrice = Number.parseInt(priceVal, 10);
      }
      return [parsedNum, parsedPrice];
    },
  });

  if (formValues) {
    const [parsedNum, parsedPrice] = formValues;
    if (!Number.isFinite(parsedNum)) return;

    const res = await stockStore.processOrder(
      parsedNum,
      chat.displayName, // ใช้ชื่อจากแชท
      chat.uid, // ใช้ UID จากแชท
      "manual-force",
      parsedPrice,
      "manual",
    );

    if (!res?.success) {
      Swal.fire({
        icon: "error",
        titleText: `ตัดสต็อกเบอร์ ${parsedNum} ไม่สำเร็จ`,
        text: res?.error || "กรุณาตรวจสอบการเชื่อมต่อไลฟ์",
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2500,
      });
    } else if (res.action === "queued") {
      Swal.fire({
        icon: "info",
        titleText: `เพิ่ม ${chat.displayName} เข้าคิวสำรองเบอร์ ${parsedNum} แล้ว`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2200,
      });
    } else if (res.action === "already_owned" || res.action === "already_queued") {
      Swal.fire({
        icon: "warning",
        titleText: `${chat.displayName} จอง/อยู่ในคิวเบอร์ ${parsedNum} แล้ว`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2200,
      });
    } else {
      Swal.fire({
        icon: "success",
        titleText: `ตัดสต็อกเบอร์ ${parsedNum} ให้ ${chat.displayName} แล้ว`,
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    }
  }

  // ✅ รักษาตำแหน่ง Scroll เดิมของช่องแชท ไม่ให้เลื่อนขึ้นด้านบนสุดเอง
  if (el && savedScrollTop !== null) {
    nextTick(() => {
      if (wasAtBottom) {
        scrollToBottom(false);
      } else {
        el.scrollTop = savedScrollTop;
      }
    });
  }
}

// ✅ Button Logic
function toggleSound() {
  systemStore.isSoundOn = !systemStore.isSoundOn;
}

function stopVoice() {
  resetVoice();
  Swal.fire({
    icon: "success",
    title: "หยุดเสียงแล้ว",
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 1000,
  });
}

function exportCSV() {
  if (chatStore.fullChatLog.length === 0) {
    Swal.fire({
      icon: "warning",
      title: "ไม่มีข้อมูล",
      text: "ยังไม่มีข้อความให้บันทึก",
      timer: 1500,
    });
    return;
  }
  chatStore.downloadChatCSV(systemStore.currentVideoId || "chat-log");
  Swal.fire({
    icon: "success",
    title: "บันทึก CSV แล้ว",
    timer: 1500,
    showConfirmButton: false,
  });
}

// ✅ Pull-to-Refresh Touch Handlers
function handleTouchStart(e) {
  const el = chatViewport.value;
  if (!el) return;

  // Only allow pull when at the top of the scroll
  canPull = el.scrollTop === 0;
  if (canPull) {
    touchStartY = e.touches[0].clientY;
  }
}

function handleTouchMove(e) {
  if (!canPull || isRefreshing.value) return;

  const touchY = e.touches[0].clientY;
  const delta = touchY - touchStartY;

  // Only trigger pull when dragging down
  if (delta > 0) {
    isPulling.value = true;
    pullDistance.value = Math.min(delta * 0.5, 120); // Add resistance

    // Prevent native pull-to-refresh on iOS
    if (pullDistance.value > 10) {
      e.preventDefault();
    }
  }
}

async function handleTouchEnd() {
  if (!isPulling.value || isRefreshing.value) return;

  isPulling.value = false;

  // Trigger refresh if pulled beyond threshold
  if (pullDistance.value >= pullThreshold) {
    isRefreshing.value = true;

    // Perform refresh
    await refreshChat();

    // Reset after delay
    if (pullResetTimer) clearTimeout(pullResetTimer);
    pullResetTimer = setTimeout(() => {
      isRefreshing.value = false;
      pullDistance.value = 0;
      pullResetTimer = null;
    }, 500);
  } else {
    // Spring back
    pullDistance.value = 0;
  }

  canPull = false;
}

async function refreshChat() {
  try {
    // Re-sync from Firebase
    if (systemStore.currentVideoId) {
      if (chatUnsubscribe) chatUnsubscribe();
      chatUnsubscribe = chatStore.syncFromFirebase(systemStore.currentVideoId);
    }

    // Scroll to bottom after refresh
    await nextTick();
    scrollToBottom();

    // Show success feedback
    playSfx();
  } catch (error) {
    console.error("Error refreshing chat:", error);
  }
}
</script>

<style scoped>
/* Dark Obsidian Theme */
.chat-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #0e131e;
  border-left: 1px solid rgba(148, 163, 184, 0.14);
  position: relative;
}

/* ✅ Pull-to-Refresh Indicator */
.pull-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(13, 17, 28, 0.95) 0%, rgba(11, 15, 23, 0.98) 100%);
  transition: height 0.3s ease-out;
  color: #64748b;
  font-size: 0.9em;
  gap: 8px;
}

.pull-indicator i {
  font-size: 1.5em;
  transition: transform 0.2s ease;
}

.pull-indicator.pulling i {
  transform: rotate(180deg);
  color: #38bdf8;
}

.pull-indicator.refreshing i {
  animation: spin 1s linear infinite;
  color: #10b981;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* ========================================
   🌟 MODERN CHAT HEADER BAR
   ======================================== */
.chat-header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  background: #111827;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  position: relative;
  z-index: 20;
  gap: 6px;
  min-height: 44px;
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
}

.chat-header-left {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.chat-title-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chat-icon {
  font-size: 1em;
  color: #a3e635;
}

.chat-title {
  font-family: "Kanit", sans-serif;
  font-weight: 700;
  font-size: 0.94em;
  letter-spacing: 0.2px;
  color: #f8fafc;
}

.chat-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(132, 204, 22, 0.14);
  border: 1px solid rgba(163, 230, 53, 0.42);
  padding: 2px 7px;
  border-radius: 20px;
  user-select: none;
}

.chat-live-pill .pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #a3e635;
  box-shadow: 0 0 6px rgba(163, 230, 53, 0.8);
}

.chat-live-pill .live-text {
  font-size: 0.65em;
  font-weight: 800;
  color: #bef264;
  letter-spacing: 0.8px;
}

@keyframes liveBlink {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.85);
  }
}

.chat-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.chat-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
  border-radius: 8px;
  font-size: 0.78em;
  font-weight: 600;
  font-family: "Kanit", sans-serif;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  outline: none;
  white-space: nowrap;
  user-select: none;
}

.chat-act-btn i {
  font-size: 0.9em;
}

/* 🔊 Sound Button (Crisp Lime Solid-Tinted Pill) */
.chat-act-btn.btn-sound {
  background: #a3e635;
  color: #0b0f17;
  font-weight: 800;
  border-color: #bef264;
}

.chat-act-btn.btn-sound:hover {
  background: #bef264;
  color: #0b0f17;
  border-color: #d9f99d;
}

.chat-act-btn.btn-sound.is-muted {
  background: rgba(148, 163, 184, 0.1);
  color: #94a3b8;
  border-color: rgba(148, 163, 184, 0.2);
}

.chat-act-btn.btn-sound.is-muted:hover {
  background: rgba(244, 63, 94, 0.14);
  color: #fda4af;
  border-color: rgba(244, 63, 94, 0.35);
}

/* ⏹ Stop Voice Button */
.chat-act-btn.btn-stop {
  background: rgba(245, 158, 11, 0.16);
  color: #fde047;
  border-color: rgba(250, 204, 21, 0.42);
}

.chat-act-btn.btn-stop:hover {
  background: rgba(245, 158, 11, 0.28);
  color: #ffffff;
  border-color: rgba(250, 204, 21, 0.7);
}

.chat-act-btn.btn-stop:active {
  transform: scale(0.95);
}

/* 📥 CSV Export Button */
.chat-act-btn.btn-csv {
  background: rgba(255, 255, 255, 0.04);
  color: #cbd5e1;
  border-color: rgba(255, 255, 255, 0.1);
}

.chat-act-btn.btn-csv:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.22);
}

/* Separator */
.chat-act-divider {
  width: 1px;
  height: 16px;
  background: rgba(255, 255, 255, 0.1);
  margin: 0 2px;
  flex-shrink: 0;
}

/* ⇥ Collapse Button */
.chat-act-btn.btn-collapse {
  background: rgba(255, 255, 255, 0.04);
  color: #94a3b8;
  border-color: rgba(255, 255, 255, 0.1);
}

.chat-act-btn.btn-collapse:hover {
  background: rgba(244, 63, 94, 0.14);
  color: #fda4af;
  border-color: rgba(244, 63, 94, 0.35);
}

.chat-act-btn.btn-collapse i {
  transition: transform 0.2s ease;
}

.chat-act-btn.btn-collapse:hover i {
  transform: translateX(2px);
}

/* Responsive adjustment for narrow screens */
@media (max-width: 380px) {
  .chat-act-btn .act-label {
    display: none;
  }
  .chat-act-btn {
    padding: 6px 8px;
  }
}

#chat-viewport {
  flex: 1;
  overflow-y: auto;
  padding: 10px 8px;
  padding-bottom: calc(
    20px + env(safe-area-inset-bottom)
  ); /* ✅ Safe Area for Mobile */
}

#chat-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* ✅ TransitionGroup Animations (GPU-only compositor) */
.chat-list-enter-active {
  transition: opacity 0.2s ease-out, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.chat-list-leave-active {
  transition: opacity 0.18s ease-in, transform 0.18s ease-in;
}

.chat-list-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.chat-list-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

.btn-mini {
  background: #334155;
  border: none;
  color: #94a3b8;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8em;
}

.btn-mini:hover {
  background: #f59e0b;
  color: white;
}

.new-msg-btn {
  position: absolute;
  bottom: 66px; /* ✅ Cleared above docked Quick Command Bar */
  left: 0; /* ✅ Center alignment start */
  right: 0; /* ✅ Center alignment end */
  margin: 0 auto; /* ✅ Center alignment magic */
  width: fit-content; /* ✅ Prevent full width */

  background: linear-gradient(135deg, #a3e635 0%, #facc15 100%);
  color: #0b0f17;
  border: 1px solid rgba(254, 240, 138, 0.65);
  padding: 8px 20px;
  border-radius: 30px;
  font-weight: 800;
  font-size: 0.9em;
  letter-spacing: 0.2px;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48), 0 0 14px rgba(132, 204, 22, 0.32);
  z-index: 50;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.new-msg-btn:hover {
  transform: translateY(-2px) scale(1.04);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 22px rgba(251, 191, 36, 0.6);
}

/* ✅ Load Previous Messages Button */
.load-more-btn {
  display: block;
  margin: 10px auto 15px;
  padding: 8px 16px;
  background: #334155;
  color: #94a3b8;
  border: 1px solid #475569;
  border-radius: 20px;
  font-size: 0.85em;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  font-family: "Kanit", sans-serif;
}

.load-more-btn:hover {
  background: #475569;
  color: #e2e8f0;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.load-more-btn:active {
  transform: translateY(0);
}

/* ✅ Mobile Responsive */
@media (max-width: 768px) {
  .avatar {
    width: 32px;
    height: 32px;
  }

  .new-msg-btn {
    bottom: 66px;
    /* right removed - using centered positioning */
    padding: 8px 14px;
    font-size: 0.9em;
  }
}

/* ⌨️ Docked Admin Quick Command Bar + Autocomplete (GPU-Safe: Zero blur / Zero infinite animations) */
.chat-bridge-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
  border: 1px solid rgba(163, 230, 53, 0.45);
  background: rgba(163, 230, 53, 0.14);
  color: #bef264;
  white-space: nowrap;
}

.chat-bridge-pill.is-click {
  border-color: rgba(250, 204, 21, 0.48);
  background: rgba(250, 204, 21, 0.14);
  color: #fde047;
}

.chat-bridge-pill.is-paused {
  border-color: rgba(148, 163, 184, 0.35);
  background: rgba(148, 163, 184, 0.14);
  color: #cbd5e1;
}

.chat-quick-cmd-wrap {
  position: relative;
  flex-shrink: 0;
  z-index: 35;
}

.quick-cmd-suggest-list {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: calc(100% + 4px);
  background: #0f172a;
  border: 1px solid rgba(163, 230, 53, 0.42);
  border-radius: 10px;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.62);
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 220px;
  overflow-y: auto;
  z-index: 60;
}

.quick-cmd-suggest-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: #f8fafc;
  font-family: "Kanit", sans-serif;
  font-size: 0.88em;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}

.quick-cmd-suggest-item:hover,
.quick-cmd-suggest-item.active {
  background: rgba(163, 230, 53, 0.16);
  border-color: rgba(163, 230, 53, 0.45);
}

.suggest-name {
  font-weight: 700;
  color: #ecfccb;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.suggest-handle {
  font-size: 0.82em;
  color: #94a3b8;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 55%;
}

.chat-quick-cmd-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: #111827;
  border-top: 1px solid rgba(163, 230, 53, 0.24);
  z-index: 30;
}

.quick-cmd-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: rgba(163, 230, 53, 0.14);
  border: 1px solid rgba(163, 230, 53, 0.32);
  color: #a3e635;
  font-size: 0.85em;
  flex-shrink: 0;
}

.quick-cmd-input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 12px;
  background: #0b0f17;
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 8px;
  font-family: "Kanit", sans-serif;
  font-size: 0.9em;
  outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.quick-cmd-input::placeholder {
  color: #64748b;
  font-size: 0.88em;
}

.quick-cmd-input:focus {
  border-color: #a3e635;
  box-shadow: 0 0 0 2px rgba(163, 230, 53, 0.18);
}

.quick-cmd-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.quick-cmd-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 34px;
  border: 1px solid rgba(190, 242, 100, 0.6);
  border-radius: 8px;
  background: linear-gradient(135deg, #84cc16 0%, #65a30d 100%);
  color: #0b0f17;
  font-size: 0.92em;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.15s ease, filter 0.15s ease;
}

.quick-cmd-send:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.quick-cmd-send:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Scrollbar */
#chat-viewport::-webkit-scrollbar {
  width: 6px;
}
#chat-viewport::-webkit-scrollbar-track {
  background: #0f172a;
}
#chat-viewport::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 3px;
}
#chat-viewport::-webkit-scrollbar-thumb:hover {
  background: #475569;
}

.author-item-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* 🎯 Active Author Filter Bar */
.active-author-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: rgba(245, 158, 11, 0.12);
  border-bottom: 1px solid rgba(245, 158, 11, 0.3);
  gap: 8px;
  animation: fadeIn 0.2s ease;
}

.active-author-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.active-author-label {
  font-size: 0.82em;
  font-weight: 600;
  color: #fbbf24;
  white-space: nowrap;
}

.active-author-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.author-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  background: #f59e0b;
  color: #0f172a;
  border-radius: 12px;
  font-size: 0.8em;
  font-weight: 700;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
}

.chip-remove-btn {
  background: transparent;
  border: none;
  color: #0f172a;
  cursor: pointer;
  padding: 0;
  font-size: 0.85em;
  display: flex;
  align-items: center;
  opacity: 0.8;
  transition: opacity 0.15s;
}

.chip-remove-btn:hover {
  opacity: 1;
  transform: scale(1.15);
}

.btn-clear-author-filter {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #cbd5e1;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 0.78em;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.btn-clear-author-filter:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.4);
}

/* 👥 Author Filter Popover Dropdown */
.author-dropdown-popover {
  position: absolute;
  top: 92px;
  left: 10px;
  right: 10px;
  max-width: 360px;
  z-index: 100;
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: fadeIn 0.2s ease;
}

.author-popover-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.popover-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86em;
  font-weight: 600;
  color: #f1f5f9;
}

.popover-close-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  font-size: 0.9em;
}

.popover-close-btn:hover {
  color: #fff;
}

.author-search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.author-search-box .search-icon {
  position: absolute;
  left: 10px;
  color: #64748b;
  font-size: 0.82em;
}

.author-search-input {
  width: 100%;
  padding: 6px 28px 6px 30px;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 6px;
  color: #f8fafc;
  font-size: 0.84em;
  font-family: inherit;
}

.author-search-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.clear-search-btn {
  position: absolute;
  right: 8px;
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 2px;
}

.author-popover-actions {
  display: flex;
  gap: 6px;
}

.btn-popover-act {
  flex: 1;
  padding: 5px 8px;
  background: rgba(59, 130, 246, 0.15);
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: #60a5fa;
  border-radius: 6px;
  font-size: 0.78em;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-popover-act:hover {
  background: rgba(59, 130, 246, 0.3);
  color: #fff;
}

.btn-popover-act.clear {
  flex: 0 0 auto;
  background: rgba(239, 68, 68, 0.15);
  border-color: rgba(239, 68, 68, 0.3);
  color: #f87171;
}

.btn-popover-act.clear:hover {
  background: rgba(239, 68, 68, 0.3);
  color: #fff;
}

.author-list-scroll {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.author-item-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.author-item-row:hover {
  background: rgba(255, 255, 255, 0.05);
}

.author-item-row.selected {
  background: rgba(245, 158, 11, 0.15);
}

.author-checkbox {
  cursor: pointer;
  accent-color: #f59e0b;
}

.author-item-avatar {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72em;
  font-weight: 700;
  color: #000;
  flex-shrink: 0;
}

.author-item-name {
  flex: 1;
  font-size: 0.84em;
  font-weight: 500;
  color: #e2e8f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.author-item-count {
  font-size: 0.74em;
  color: #94a3b8;
}

.author-empty {
  text-align: center;
  padding: 16px;
  color: #64748b;
  font-size: 0.82em;
}

/* Tab Active Color for Author Filter */
.chat-tab.tab-author.active {
  background: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.5);
  color: #fbbf24;
}

/* 💡 Question Tab & Count Pill */
.chat-tab.tab-question.active {
  background: rgba(56, 189, 248, 0.18);
  border-color: rgba(56, 189, 248, 0.55);
  color: #38bdf8;
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.22);
}

.tab-count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.25);
  border: 1px solid rgba(56, 189, 248, 0.5);
  color: #e0f2fe;
  font-size: 0.72em;
  font-weight: 800;
  line-height: 1;
}

/* ========================================================
   💡 Smart Seller Answer Assistant (HUD Banner & Inline Card)
   ======================================================== */
.smart-hud-banner {
  position: relative;
  margin: 6px 10px 4px;
  padding: 9px 12px 11px;
  border-radius: 12px;
  background: linear-gradient(135deg, #102433 0%, #111827 100%);
  border: 1.5px solid rgba(56, 189, 248, 0.5);
  border-left: 4px solid #38bdf8;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48);
  overflow: hidden;
  z-index: 15;
  flex-shrink: 0;
}

.smart-hud-banner.tone-emerald {
  background: linear-gradient(135deg, #12281c 0%, #111827 100%);
  border-color: rgba(132, 204, 22, 0.52);
  border-left-color: #84cc16;
}

.smart-hud-banner.tone-amber {
  background: linear-gradient(135deg, #272011 0%, #111827 100%);
  border-color: rgba(250, 204, 21, 0.52);
  border-left-color: #facc15;
}

.smart-hud-banner.tone-violet {
  background: linear-gradient(135deg, #1e1633 0%, #111827 100%);
  border-color: rgba(167, 139, 250, 0.52);
  border-left-color: #a78bfa;
}

.smart-hud-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.smart-hud-title-group {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.smart-hud-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.22);
  border: 1px solid rgba(56, 189, 248, 0.45);
  color: #7dd3fc;
  font-size: 0.72em;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
}

.smart-hud-question {
  font-size: 0.78em;
  color: #cbd5e1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.smart-hud-close {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #cbd5e1;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78em;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s ease;
}

.smart-hud-close:hover {
  background: rgba(239, 68, 68, 0.25);
  border-color: rgba(239, 68, 68, 0.5);
  color: #ffffff;
}

.smart-hud-headline {
  font-size: 1.08rem;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.4;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
}

.smart-hud-subline {
  font-size: 0.92rem;
  color: #e2e8f0;
  margin-top: 2px;
  line-height: 1.4;
}

.smart-hud-timer-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  width: 100%;
  background: linear-gradient(90deg, #a3e635, #38bdf8, #facc15);
  transform-origin: left center;
  animation: smartHudCountdown 25s linear forwards;
}

@keyframes smartHudCountdown {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.smart-hud-fade-enter-active,
.smart-hud-fade-leave-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.smart-hud-fade-enter-from,
.smart-hud-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.smart-answer-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.smart-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  min-height: 30px;
  padding: 4px 10px;
  border-radius: 999px;
  font-family: "Kanit", sans-serif;
  font-size: 0.88rem;
  line-height: 1.4;
  text-align: left;
  font-weight: 700;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f1f5f9;
  cursor: default;
  transition: all 0.15s ease;
}

.smart-pill.clickable {
  cursor: pointer;
}

.smart-pill.clickable:hover {
  transform: translateY(-1px);
  filter: brightness(1.12);
}

.smart-pill.pill-emerald {
  background: #a3e635;
  border-color: #bef264;
  color: #0b0f17;
  font-weight: 800;
}

.smart-pill.pill-sky {
  background: rgba(56, 189, 248, 0.2);
  border-color: rgba(56, 189, 248, 0.55);
  color: #bae6fd;
}

.smart-pill.pill-amber {
  background: rgba(250, 204, 21, 0.18);
  border-color: rgba(250, 204, 21, 0.52);
  color: #fef08a;
}

.smart-pill.pill-violet {
  background: rgba(168, 85, 247, 0.22);
  border-color: rgba(192, 132, 252, 0.5);
  color: #e9d5ff;
}

.smart-pill.pill-rose {
  background: rgba(244, 63, 94, 0.24);
  border-color: rgba(251, 113, 133, 0.55);
  color: #fecdd3;
}
</style>
