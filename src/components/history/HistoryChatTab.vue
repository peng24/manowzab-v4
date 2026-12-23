<template>
  <div class="history-chat-container">
    <div class="history-chat-toolbar">
      <div class="history-chat-tabs">
        <button
          type="button"
          class="chat-tab"
          :class="{ active: chatIntentTab === 'all' }"
          @click="$emit('update:chatIntentTab', 'all')"
        >
          ทั้งหมด <span class="hchat-tab-count">{{ tabCounts.all }}</span>
        </button>
        <button
          type="button"
          class="chat-tab tab-cf"
          :class="{ active: chatIntentTab === 'buy' }"
          @click="$emit('update:chatIntentTab', 'buy')"
        >
          จอง (CF) <span v-if="tabCounts.buy > 0" class="hchat-tab-count">{{ tabCounts.buy }}</span>
        </button>
        <button
          type="button"
          class="chat-tab tab-shipping"
          :class="{ active: chatIntentTab === 'shipping' }"
          @click="$emit('update:chatIntentTab', 'shipping')"
        >
          ส่ง <span v-if="tabCounts.shipping > 0" class="hchat-tab-count">{{ tabCounts.shipping }}</span>
        </button>
        <button
          type="button"
          class="chat-tab tab-cancel"
          :class="{ active: chatIntentTab === 'cancel' }"
          @click="$emit('update:chatIntentTab', 'cancel')"
        >
          ยกเลิก <span v-if="tabCounts.cancel > 0" class="hchat-tab-count">{{ tabCounts.cancel }}</span>
        </button>
        <button
          type="button"
          class="chat-tab tab-question"
          :class="{ active: chatIntentTab === 'question' }"
          @click="$emit('update:chatIntentTab', 'question')"
        >
          คำถาม <span v-if="tabCounts.question > 0" class="hchat-tab-count">{{ tabCounts.question }}</span>
        </button>
        <button
          type="button"
          class="chat-tab tab-admin"
          :class="{ active: chatIntentTab === 'admin' }"
          @click="$emit('update:chatIntentTab', 'admin')"
        >
          แอดมิน <span v-if="tabCounts.admin > 0" class="hchat-tab-count">{{ tabCounts.admin }}</span>
        </button>
      </div>

      <div class="history-chat-tools">
        <span v-if="chatAuthorFilter" class="hchat-author-chip">
          <i class="fa-solid fa-filter"></i> {{ chatAuthorFilter }}
          <button
            type="button"
            class="hchat-chip-clear"
            @click="$emit('update:chatAuthorFilter', '')"
            title="ล้างตัวกรองชื่อ"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </span>
        <button type="button" class="btn btn-sm btn-outline" @click="scrollHistoryChat('top')" title="เลื่อนไปข้อความแรก">
          <i class="fa-solid fa-angles-up"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline" @click="scrollHistoryChat('bottom')" title="เลื่อนไปข้อความล่าสุด">
          <i class="fa-solid fa-angles-down"></i>
        </button>
        <button
          type="button"
          class="btn btn-sm btn-success"
          @click="$emit('export-csv')"
          :disabled="filteredChats.length === 0"
          title="ดาวน์โหลดประวัติแชทเป็นไฟล์ CSV"
        >
          <i class="fa-solid fa-file-csv"></i> แชท CSV
        </button>
      </div>
    </div>

    <div id="history-chat-viewport" ref="viewportRef" data-lenis-prevent>
      <div v-if="isLoading" class="history-chat-empty">
        <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.5em; color: #38bdf8;"></i>
        <span>กำลังโหลดประวัติแชท...</span>
      </div>

      <div v-else-if="filteredChats.length === 0" class="history-chat-empty">
        <i class="fa-regular fa-comment-dots" style="font-size: 1.8em; color: #64748b;"></i>
        <span>{{ totalChatsCount === 0 ? 'ยังไม่มีข้อมูลประวัติแชทสำหรับไลฟ์นี้' : 'ไม่พบข้อความแชทที่ตรงกับเงื่อนไข' }}</span>
      </div>

      <div v-else class="history-chat-list">
        <div
          v-for="chat in filteredChats"
          :key="chat.id"
          :class="['chat-row', chat.isAdmin ? 'admin' : '', chat.type, isChatBanned(chat) ? 'banned' : '']"
          :style="getChatRowStyle(chat)"
        >
          <div class="avatar-col">
            <div class="avatar-container">
              <img
                v-if="chat.avatar"
                :src="chat.avatar"
                class="avatar"
                loading="lazy"
                decoding="async"
                @error="(e) => (e.target.style.display = 'none')"
              />
              <div
                class="avatar-fallback"
                :style="{ backgroundColor: getCustomerRowColor(chat) || chat.color || '#38bdf8' }"
              >
                {{ (chat.displayName || chat.authorName || '?')[0] }}
              </div>
            </div>

            <span v-if="isChatBanned(chat)" class="status-badge-under badge-banned">
              🚫 แบน
            </span>
            <span
              v-else-if="getIntentBadge(chat.type)"
              class="status-badge-under"
              :class="getIntentBadge(chat.type).class"
            >
              {{ getIntentBadge(chat.type).icon }} {{ getIntentBadge(chat.type).label }}
            </span>
          </div>

          <div class="chat-bubble-container">
            <div class="chat-meta">
              <span
                class="chat-name"
                @click="$emit('toggle-author-filter', chat)"
                title="คลิกเพื่อกรองดูเฉพาะแชทของคนนี้"
              >
                <CustomerTierBadge
                  v-if="getChatTier(chat)"
                  :tier="getChatTier(chat)"
                  :tooltip="getChatTierTooltip(chat)"
                  size="md"
                />
                <span class="chat-name-text">{{ chat.displayName || chat.authorName || 'ลูกค้า' }}</span>
              </span>

              <div class="chat-meta-right">
                <span class="chat-time">{{ formatClockTime(chat.timestamp) }}</span>
                <button
                  type="button"
                  class="btn-author-filter"
                  :class="{ 'is-active': isAuthorFiltered(chat) }"
                  @click.stop="$emit('toggle-author-filter', chat)"
                  :title="isAuthorFiltered(chat) ? 'ยกเลิกกรองคนนี้' : 'กรองดูเฉพาะคนนี้'"
                >
                  <i class="fa-solid fa-filter"></i>
                </button>
              </div>
            </div>

            <div
              v-if="getCustomerMeta(chat)?.hasAddress || getCustomerMeta(chat)?.contactChannel || getCustomerMeta(chat)?.paymentType || getCustomerMeta(chat)?.realTotalSpent > 0"
              class="cust-meta-cluster"
            >
              <span
                v-if="getCustomerMeta(chat)?.realTotalSpent > 0"
                class="cust-mini-badge vip-real"
                :class="getCustomerTierFromMeta(getCustomerMeta(chat)).id"
                :title="formatCustomerTierTooltip(getCustomerMeta(chat))"
              >
                <span class="mini-txt">{{ formatCustomerSpendAmount(getCustomerMeta(chat).realTotalSpent) }}</span>
              </span>
              <span
                v-if="getCustomerMeta(chat)?.hasAddress"
                class="cust-mini-badge addr"
                title="มีที่อยู่จัดส่งแล้ว"
              >
                <i class="fa-solid fa-location-dot"></i>
              </span>
              <span
                v-if="getCustomerMeta(chat)?.contactChannel"
                class="cust-mini-badge channel"
                :class="getCustomerMeta(chat).contactChannel"
                :title="`ช่องทางติดต่อ: ${getChannelLabel(getCustomerMeta(chat).contactChannel)}`"
              >
                <i :class="getChannelIcon(getCustomerMeta(chat).contactChannel)"></i>
                <span class="mini-txt">{{ getChannelShortText(getCustomerMeta(chat).contactChannel) }}</span>
              </span>
              <span
                v-if="getCustomerMeta(chat)?.paymentType"
                class="cust-mini-badge pay"
                :class="getCustomerMeta(chat).paymentType"
                :title="getCustomerMeta(chat).paymentType === 'cod' ? 'COD (เก็บปลายทาง)' : 'โอนเงิน'"
              >
                <i :class="getCustomerMeta(chat).paymentType === 'cod' ? 'fa-solid fa-box' : 'fa-solid fa-money-bill-transfer'"></i>
                <span class="mini-txt">{{ getCustomerMeta(chat).paymentType === 'cod' ? 'COD' : 'โอน' }}</span>
              </span>
            </div>

            <div class="chat-bubble">
              <div class="chat-text">
                <template v-if="resolveStoredProxyName(chat)">
                  <span v-html="renderAdminProxyHtml(chat, resolveStoredProxyName(chat))"></span>
                </template>
                <template v-else-if="resolveChatRuns(chat)">
                  <template v-for="(run, idx) in resolveChatRuns(chat)" :key="idx">
                    <span v-if="run.text">{{ run.text }}</span>
                    <img
                      v-else-if="run.emoji && run.emoji.image"
                      :src="run.emoji.image.thumbnails?.[0]?.url || run.emoji.image.url"
                      :alt="run.emoji.emojiId || 'emoji'"
                      class="emoji-image"
                      loading="lazy"
                      decoding="async"
                    />
                  </template>
                </template>
                <template v-else>
                  {{ chat.text }}
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import CustomerTierBadge from "../CustomerTierBadge.vue";
import {
  getCustomerTierFromMeta,
  formatCustomerTierTooltip,
  formatCustomerSpendAmount,
} from "../../utils/customerTierUtils";
import {
  getIntentBadge,
  getChannelLabel,
  getChannelIcon,
  getChannelShortText,
  resolveStoredProxyName,
  renderAdminProxyHtml,
  resolveChatRuns,
} from "../../utils/chatDisplayUtils";

defineProps({
  filteredChats: { type: Array, required: true },
  totalChatsCount: { type: Number, default: 0 },
  isLoading: { type: Boolean, default: false },
  chatIntentTab: { type: String, default: "all" },
  chatAuthorFilter: { type: String, default: "" },
  tabCounts: { type: Object, required: true },
  isChatBanned: { type: Function, required: true },
  getChatRowStyle: { type: Function, required: true },
  getCustomerRowColor: { type: Function, required: true },
  getChatTier: { type: Function, required: true },
  getChatTierTooltip: { type: Function, required: true },
  formatClockTime: { type: Function, required: true },
  isAuthorFiltered: { type: Function, required: true },
  getCustomerMeta: { type: Function, required: true },
});

defineEmits([
  "update:chatIntentTab",
  "update:chatAuthorFilter",
  "toggle-author-filter",
  "export-csv",
]);

const viewportRef = ref(null);

function scrollHistoryChat(position = "bottom") {
  const el = viewportRef.value;
  if (!el) return;
  el.scrollTop = position === "top" ? 0 : el.scrollHeight;
}

defineExpose({ scrollHistoryChat });
</script>

<style scoped>
.history-chat-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #0b0f17;
  overflow: hidden;
}

.history-chat-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(13, 18, 28, 0.96);
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  flex-wrap: wrap;
  flex-shrink: 0;
  user-select: none;
  -webkit-user-select: none;
}

.history-chat-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.history-chat-tabs .chat-tab {
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 0.8em;
  font-weight: 600;
  color: #94a3b8;
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all 0.18s ease;
}

.history-chat-tabs .chat-tab:hover {
  color: #f8fafc;
  background: rgba(255, 255, 255, 0.06);
}

.history-chat-tabs .chat-tab.active {
  color: #f8fafc;
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.18);
}

.history-chat-tabs .chat-tab.tab-cf.active {
  background: rgba(16, 185, 129, 0.16);
  border-color: rgba(16, 185, 129, 0.45);
  color: #6ee7b7;
}

.history-chat-tabs .chat-tab.tab-shipping.active {
  background: rgba(168, 85, 247, 0.16);
  border-color: rgba(168, 85, 247, 0.45);
  color: #d8b4fe;
}

.history-chat-tabs .chat-tab.tab-cancel.active {
  background: rgba(244, 63, 94, 0.16);
  border-color: rgba(244, 63, 94, 0.45);
  color: #fda4af;
}

.history-chat-tabs .chat-tab.tab-question.active {
  background: rgba(56, 189, 248, 0.18);
  border-color: rgba(56, 189, 248, 0.55);
  color: #38bdf8;
}

.history-chat-tabs .chat-tab.tab-admin.active {
  background: rgba(229, 184, 105, 0.16);
  border-color: rgba(229, 184, 105, 0.45);
  color: #f3cf7a;
}

.hchat-tab-count {
  font-size: 0.8em;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  font-variant-numeric: tabular-nums;
}

.history-chat-tools {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.btn-sm {
  padding: 5px 10px;
  font-size: 0.82em;
}

.btn-outline {
  background: rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.btn-outline:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.btn-success {
  background: #10b981;
  color: white;
}

.btn-success:hover {
  background: #059669;
}

.btn-success:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.hchat-author-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.18);
  border: 1px solid rgba(245, 158, 11, 0.45);
  color: #fcd34d;
  font-size: 0.8em;
  font-weight: 700;
}

.hchat-chip-clear {
  background: transparent;
  border: none;
  color: #fcd34d;
  cursor: pointer;
  padding: 0 2px;
  display: inline-flex;
  align-items: center;
}

#history-chat-viewport {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 16px 24px;
}

#history-chat-viewport::-webkit-scrollbar {
  width: 7px;
}
#history-chat-viewport::-webkit-scrollbar-track {
  background: #0b0f17;
}
#history-chat-viewport::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 4px;
}

.history-chat-empty {
  height: 100%;
  min-height: 240px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #94a3b8;
  font-size: 1rem;
}

.history-chat-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 920px;
  margin: 0 auto;
}

.history-chat-list .chat-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: rgba(18, 24, 38, 0.52);
  border: 1px solid rgba(255, 255, 255, 0.05);
  position: relative;
}

.history-chat-list .chat-row.buy {
  border-color: rgba(52, 211, 153, 0.55);
  border-left: 4.5px solid #10b981;
}

.history-chat-list .chat-row.shipping {
  border-color: rgba(192, 132, 252, 0.55);
  border-left: 4.5px solid #a855f7;
}

.history-chat-list .chat-row.cancel {
  border-color: rgba(251, 113, 133, 0.65);
  border-left: 4.5px solid #f43f5e;
}

.history-chat-list .chat-row.admin {
  background: linear-gradient(135deg, rgba(229, 184, 105, 0.16) 0%, rgba(24, 20, 16, 0.9) 100%);
  border: 1px solid rgba(229, 184, 105, 0.45);
  border-left: 4.5px solid #e5b869;
}

.history-chat-list .chat-row.banned {
  opacity: 0.48;
  border-left: 4px solid #ef4444;
  filter: grayscale(35%);
}

.history-chat-list .avatar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 44px;
  gap: 5px;
  user-select: none;
}

.history-chat-list .avatar-container {
  position: relative;
  width: 38px;
  height: 38px;
}

.history-chat-list .avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.16);
  object-fit: cover;
}

.history-chat-list .avatar-fallback {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0b0f17;
  font-weight: 800;
  font-size: 1.05em;
  text-transform: uppercase;
  pointer-events: none;
}

.history-chat-list .avatar-container img:not([style*="display: none"]) ~ .avatar-fallback {
  display: none;
}

.history-chat-list .status-badge-under {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 0.68em;
  font-weight: 800;
  white-space: nowrap;
  line-height: 1.2;
}

.history-chat-list .badge-buy {
  background: rgba(16, 185, 129, 0.26);
  color: #6ee7b7;
  border: 1px solid rgba(52, 211, 153, 0.72);
}

.history-chat-list .badge-cancel {
  background: rgba(244, 63, 94, 0.28);
  color: #fecdd3;
  border: 1px solid rgba(251, 113, 133, 0.78);
}

.history-chat-list .badge-shipping {
  background: rgba(168, 85, 247, 0.26);
  color: #e9d5ff;
  border: 1px solid rgba(192, 132, 252, 0.72);
}

.history-chat-list .badge-question {
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.45);
}

.history-chat-list .badge-note {
  background: rgba(229, 184, 105, 0.18);
  color: #f3cf7a;
  border: 1px solid rgba(229, 184, 105, 0.45);
}

.history-chat-list .badge-banned {
  background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
  color: #ffffff;
}

.history-chat-list .chat-bubble-container {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.history-chat-list .chat-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 2px;
  font-size: 0.92rem;
  min-width: 0;
  width: 100%;
  user-select: none;
}

.history-chat-list .chat-meta-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  flex-shrink: 0;
}

.history-chat-list .chat-time {
  color: #94a3b8;
  font-size: 0.82em;
  font-family: monospace;
  font-weight: 600;
  flex-shrink: 0;
}

.history-chat-list .chat-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  color: #f8fafc;
  cursor: pointer;
  padding: 1px 6px 1px 0;
  border-radius: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  flex: 0 1 auto;
}

.history-chat-list .chat-name:hover {
  background: rgba(255, 255, 255, 0.08);
  padding-left: 6px;
}

.history-chat-list .chat-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-chat-list .cust-meta-cluster {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
  width: 100%;
  user-select: none;
}

.history-chat-list .cust-mini-badge {
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  font-size: 0.7em;
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.history-chat-list .cust-mini-badge.addr {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.45);
}

.history-chat-list .cust-mini-badge.channel.line,
.history-chat-list .cust-mini-badge.channel.lineoa {
  background: rgba(6, 199, 85, 0.2);
  color: #4ade80;
  border: 1px solid rgba(6, 199, 85, 0.45);
}

.history-chat-list .cust-mini-badge.channel.phone {
  background: rgba(2, 132, 199, 0.2);
  color: #38bdf8;
  border: 1px solid rgba(2, 132, 199, 0.45);
}

.history-chat-list .cust-mini-badge.pay.transfer {
  background: rgba(147, 51, 234, 0.22);
  color: #c084fc;
  border: 1px solid rgba(147, 51, 234, 0.55);
}

.history-chat-list .cust-mini-badge.pay.cod {
  background: rgba(245, 158, 11, 0.2);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.45);
}

.history-chat-list .btn-author-filter {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: #64748b;
  font-size: 0.74em;
  opacity: 0.45;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.history-chat-list .chat-row:hover .btn-author-filter,
.history-chat-list .btn-author-filter.is-active {
  opacity: 1;
}

.history-chat-list .btn-author-filter.is-active {
  background: #f59e0b;
  color: #0f172a;
}

.history-chat-list .chat-bubble {
  background: transparent;
  border: none;
  padding: 2px 0 0;
  font-size: 1.14rem;
  line-height: 1.44;
  color: #ffffff;
}

.history-chat-list .chat-text {
  color: #ffffff;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
  word-break: break-word;
  user-select: text;
  -webkit-user-select: text;
}

.history-chat-list .emoji-image {
  height: 1.4em;
  width: auto;
  vertical-align: -0.22em;
  display: inline-block;
  margin: 0 2px;
}

.history-chat-list :deep(.chat-highlight-name) {
  display: inline-flex;
  align-items: center;
  font-weight: 800;
  padding: 2px 9px;
  margin: 0 3px;
  border-radius: 999px;
  font-size: 0.96em;
  vertical-align: middle;
  background: linear-gradient(135deg, #bae6fd 0%, #60a5fa 100%);
  border: 1.5px solid #0284c7;
  color: #082f49;
}

.history-chat-list :deep(.chat-highlight-name .name-icon) {
  font-size: 0.82em;
  margin-right: 4px;
}

.cust-mini-badge.vip-real.diamond {
  background: rgba(6, 182, 212, 0.24);
  color: #67e8f9;
  border: 1px solid rgba(34, 211, 238, 0.62);
  font-weight: 700;
}

.cust-mini-badge.vip-real.royal {
  background: rgba(37, 99, 235, 0.28);
  color: #fde68a;
  border: 1px solid rgba(250, 204, 21, 0.65);
  font-weight: 700;
}

.cust-mini-badge.vip-real.gold {
  background: rgba(234, 179, 8, 0.22);
  color: #fde047;
  border: 1px solid rgba(250, 204, 21, 0.55);
  font-weight: 700;
}

.cust-mini-badge.vip-real.silver {
  background: rgba(148, 163, 184, 0.22);
  color: #e2e8f0;
  border: 1px solid rgba(203, 213, 225, 0.5);
  font-weight: 600;
}

.cust-mini-badge.vip-real.bronze {
  background: rgba(194, 65, 12, 0.22);
  color: #fdba74;
  border: 1px solid rgba(251, 146, 60, 0.48);
  font-weight: 600;
}
</style>
