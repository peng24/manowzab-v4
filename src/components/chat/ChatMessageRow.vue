<template>
  <div
    :class="[
      'chat-row',
      chat.isAdmin ? 'admin' : '',
      chat.type,
      isBanned ? 'banned' : '',
      smartAnswer ? 'has-smart-answer' : '',
    ]"
    :style="rowStyle"
  >
    <!-- Avatar Left Column (Avatar + Action Badge under it) -->
    <div class="avatar-col">
      <div
        class="avatar-container"
        :class="{ clickable: !chat.isAdmin, 'is-banned': isBanned }"
        @click.stop="!chat.isAdmin && $emit('toggle-ban', chat)"
        :title="
          chat.isAdmin
            ? 'แอดมิน'
            : isBanned
              ? 'คลิกที่รูปโปรไฟล์เพื่อปลดแบน'
              : 'คลิกที่รูปโปรไฟล์เพื่อเปิดเมนูแบน'
        "
      >
        <img
          :src="chat.avatar"
          class="avatar"
          loading="lazy"
          decoding="async"
          @error="(e) => (e.target.style.display = 'none')"
        />
        <div class="avatar-fallback" :style="{ backgroundColor: chat.color }">
          {{ chat.displayName?.[0] || "?" }}
        </div>

        <!-- 🚫 Overlay ทับรูปโปรไฟล์เมื่อถูกแบน -->
        <div
          v-if="isBanned"
          class="avatar-banned-overlay"
          title="ผู้ใช้นี้ถูกแบน (คลิกเพื่อปลดแบน)"
        >
          <i class="fa-solid fa-ban"></i>
        </div>

        <!-- 👁️ Hover Hint เพื่อบอกว่าคลิกรูปนี้เพื่อแบนได้ -->
        <div
          v-else-if="!chat.isAdmin"
          class="avatar-hover-ban-hint"
          title="คลิกเพื่อเปิดเมนูแบน"
        >
          <i class="fa-solid fa-ban"></i>
        </div>
      </div>

      <!-- 🏷️ Intent Action Badge Under Profile Avatar (จอง / ส่ง / ยกเลิก / แบน) -->
      <span
        v-if="isBanned"
        class="status-badge-under badge-banned"
        title="ผู้ใช้นี้ถูกแบน (ปิดเสียงอ่านและบล็อกการจองสินค้า)"
      >
        🚫 แบน
      </span>
      <span
        v-else-if="intentBadge"
        class="status-badge-under"
        :class="intentBadge.class"
      >
        {{ intentBadge.icon }} {{ intentBadge.label }}
      </span>
      <span
        v-else-if="smartAnswer"
        class="status-badge-under badge-question"
        title="ระบบตรวจพบคำถามที่มีข้อมูลในระบบ"
      >
        💡 ถาม
      </span>
    </div>

    <!-- Message Bubble Right -->
    <div class="chat-bubble-container">
      <div class="chat-meta">
        <span
          class="chat-name"
          @click="$emit('edit-nickname', chat)"
          :title="
            senderTier
              ? `${senderTierTooltip} • คลิกเพื่อแก้ไขข้อมูลลูกค้า`
              : 'คลิกเพื่อแก้ไขข้อมูลลูกค้า (ชื่อเล่น, ที่อยู่, ช่องทางติดต่อ)'
          "
        >
          <CustomerTierBadge
            v-if="senderTier"
            :tier="senderTier"
            :tooltip="senderTierTooltip"
            size="md"
          />
          <span class="chat-name-text">{{ chat.displayName }}</span>
        </span>

        <div class="chat-meta-right">
          <span class="chat-time">{{ formattedTime }}</span>
          <!-- 🎯 Instant 1-Click Filter Button -->
          <button
            type="button"
            class="btn-author-filter"
            :class="{ 'is-active': isAuthorFiltered }"
            @click.stop="$emit('toggle-author-filter', chat)"
            :title="isAuthorFiltered ? 'ยกเลิกกรองคนนี้' : '🎯 กรองดูเฉพาะคนนี้'"
          >
            <i class="fa-solid fa-filter"></i>
          </button>
        </div>
      </div>

      <!-- 🏷️ Row 2: Customer Status Micro-Badges Cluster (Address, Channel, Payment, Real Spend) -->
      <div
        v-if="
          customerMeta?.hasAddress ||
          customerMeta?.contactChannel ||
          customerMeta?.paymentType ||
          customerMeta?.realTotalSpent > 0
        "
        class="cust-meta-cluster"
      >
        <span
          v-if="customerMeta?.realTotalSpent > 0"
          class="cust-mini-badge vip-real"
          :class="getCustomerTierFromMeta(customerMeta).id"
          :title="formatVipSpendTooltip(customerMeta)"
        >
          <span class="mini-txt">{{ formatVipSpendBadge(customerMeta) }}</span>
        </span>

        <span
          v-if="customerMeta?.hasAddress"
          class="cust-mini-badge addr"
          title="📍 มีที่อยู่จัดส่งแล้ว"
        >
          <i class="fa-solid fa-location-dot"></i>
        </span>

        <span
          v-if="customerMeta?.contactChannel"
          class="cust-mini-badge channel"
          :class="customerMeta.contactChannel"
          :title="`ช่องทางติดต่อ: ${getChannelLabel(customerMeta.contactChannel)}`"
        >
          <i :class="getChannelIcon(customerMeta.contactChannel)"></i>
          <span class="mini-txt">{{ getChannelShortText(customerMeta.contactChannel) }}</span>
        </span>

        <span
          v-if="customerMeta?.paymentType"
          class="cust-mini-badge pay"
          :class="customerMeta.paymentType"
          :title="`การจัดส่ง/ชำระเงิน: ${customerMeta.paymentType === 'cod' ? 'COD (เก็บปลายทาง)' : 'โอนเงิน'}`"
        >
          <i
            :class="
              customerMeta.paymentType === 'cod'
                ? 'fa-solid fa-box'
                : 'fa-solid fa-money-bill-transfer'
            "
          ></i>
          <span class="mini-txt">{{ customerMeta.paymentType === "cod" ? "COD" : "โอน" }}</span>
        </span>
      </div>

      <div class="chat-bubble">
        <div class="chat-text">
          <!-- 🌟 Highlight proxy customer name in admin message -->
          <template v-if="proxyCustomerName">
            <span v-html="proxyTextHtml" @click="$emit('chat-text-click', $event, chat)"></span>
          </template>
          <!-- ✅ Render message with emoji & YouTube custom emote support -->
          <template v-else-if="chatRuns">
            <template v-for="(run, idx) in chatRuns" :key="idx">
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
          <!-- ✅ Fallback to plain text -->
          <template v-else>
            {{ chat.text }}
          </template>
        </div>

        <!-- 🛒 Quick Action Key Button (on hover) -->
        <div class="force-process-btn">
          <button
            @click="$emit('force-process', chat)"
            class="btn-quick-key"
            title="คีย์ออเดอร์ด่วนสำหรับลูกค้ารายนี้"
            aria-label="คีย์ออเดอร์ด่วนสำหรับลูกค้ารายนี้"
          >
            <span aria-hidden="true">🛒</span><span class="quick-key-label"> คีย์ด่วน</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Full-width answer belongs to the row, outside the customer's bubble. -->
    <div
      v-if="smartAnswer"
      class="smart-answer-card"
      :class="`tone-${smartAnswer.tone}`"
    >
      <div class="smart-answer-top">
        <div class="smart-answer-headline">
          {{ smartAnswer.headline }}
        </div>
        <button
          type="button"
          class="smart-pin-btn"
          @click.stop="$emit('pin-smart-hud', chat)"
          title="ปักหมุดคำตอบนี้ไว้ด้านบน 25 วินาที"
          aria-label="ปักหมุดคำตอบนี้ไว้ด้านบน 25 วินาที"
        >
          <i class="fa-solid fa-thumbtack"></i>
        </button>
      </div>
      <div v-if="smartAnswer.subline" class="smart-answer-subline">
        {{ smartAnswer.subline }}
      </div>
      <div
        v-if="smartAnswer.pills && smartAnswer.pills.length > 0"
        class="smart-answer-pills"
      >
        <button
          v-for="(pill, pIdx) in smartAnswer.pills"
          :key="pIdx"
          type="button"
          class="smart-pill"
          :class="[`pill-${pill.tone}`, { clickable: Boolean(pill.action) }]"
          @click.stop="$emit('smart-pill-click', pill, chat)"
        >
          {{ pill.text }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import CustomerTierBadge from "../CustomerTierBadge.vue";
import { getCustomerTierFromMeta } from "../../utils/customerTierUtils";
import {
  formatChatClockTime,
  getIntentBadge,
  getChannelLabel,
  getChannelShortText,
  getChannelIcon,
  renderAdminProxyHtml,
  resolveChatRuns,
} from "../../utils/chatDisplayUtils";
import { formatVipSpendBadge, formatVipSpendTooltip } from "../../utils/chatRowUtils";

const props = defineProps({
  chat: { type: Object, required: true },
  isBanned: { type: Boolean, default: false },
  isAuthorFiltered: { type: Boolean, default: false },
  rowStyle: { type: Object, default: () => ({}) },
  senderTier: { type: Object, default: null },
  senderTierTooltip: { type: String, default: "" },
  customerMeta: { type: Object, default: null },
  proxyCustomerName: { type: String, default: null },
  smartAnswer: { type: Object, default: null },
});

defineEmits([
  "toggle-ban",
  "edit-nickname",
  "toggle-author-filter",
  "chat-text-click",
  "force-process",
  "pin-smart-hud",
  "smart-pill-click",
]);

const intentBadge = computed(() => getIntentBadge(props.chat?.type));
const formattedTime = computed(() => formatChatClockTime(props.chat?.timestamp));
const proxyTextHtml = computed(() =>
  props.proxyCustomerName ? renderAdminProxyHtml(props.chat, props.proxyCustomerName) : "",
);
const chatRuns = computed(() => (props.proxyCustomerName ? null : resolveChatRuns(props.chat)));
</script>

<style scoped>
.chat-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  background: rgba(18, 24, 38, 0.52);
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: background-color 0.2s ease, border-color 0.2s ease;
  position: relative;
}

.chat-row:hover {
  background: rgba(24, 32, 50, 0.78);
  border-color: rgba(255, 255, 255, 0.1);
}

/* 🛒 Hybrid Emerald (Buy / CF) */
.chat-row.buy {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.16) 0%, rgba(12, 22, 24, 0.88) 100%);
  border: 1px solid rgba(52, 211, 153, 0.55);
  border-left: 4.5px solid #10b981;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.22);
}

.chat-row.buy .chat-bubble {
  background: transparent;
  border: none;
  color: #f8fafc;
  font-weight: 600;
}

/* ❌ Hybrid Rose Danger (Cancel) */
.chat-row.cancel {
  background: linear-gradient(135deg, rgba(244, 63, 94, 0.22) 0%, rgba(26, 15, 22, 0.9) 100%);
  border: 1px solid rgba(251, 113, 133, 0.65);
  border-left: 4.5px solid #f43f5e;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.24);
}

.chat-row.cancel .chat-bubble {
  background: transparent;
  border: none;
  color: #f8fafc;
}

/* 📦 Hybrid Violet (Shipping) */
.chat-row.shipping {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.15) 0%, rgba(20, 16, 32, 0.88) 100%);
  border: 1px solid rgba(192, 132, 252, 0.55);
  border-left: 4.5px solid #a855f7;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.22);
}

.chat-row.shipping .chat-bubble {
  background: transparent;
  border: none;
  color: #f8fafc;
}

/* 👑 Admin / Proxy Message */
.chat-row.admin {
  background: linear-gradient(135deg, rgba(229, 184, 105, 0.16) 0%, rgba(24, 20, 16, 0.9) 100%);
  border: 1px solid rgba(229, 184, 105, 0.45);
  border-left: 4.5px solid #e5b869;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.22);
}

.chat-row.admin .chat-bubble {
  background: transparent;
  border: none;
  color: #f8fafc;
}

.avatar-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 44px;
  gap: 5px;
  user-select: none;
  -webkit-user-select: none;
}

.status-badge-under {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 0.68em;
  font-weight: 800;
  white-space: nowrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  line-height: 1.2;
  letter-spacing: -0.1px;
}

.status-badge-under.badge-spam {
  background: rgba(100, 116, 139, 0.4);
  color: #94a3b8;
  padding: 1px 4px;
}

.avatar-container {
  flex-shrink: 0;
  position: relative;
  width: 38px;
  height: 38px;
}

.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.15);
  object-fit: cover;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
}

.chat-row.buy .avatar {
  border-color: #10b981;
  box-shadow: 0 0 10px rgba(16, 185, 129, 0.5);
}

.chat-row.shipping .avatar {
  border-color: #a855f7;
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.5);
}

.chat-row.cancel .avatar {
  border-color: #ef4444;
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
}

.chat-row.admin .avatar {
  border-color: #fbbf24;
  box-shadow: 0 0 10px rgba(251, 191, 36, 0.5);
}

/* ✅ Avatar Fallback (Letter Avatar) */
.avatar-fallback {
  position: absolute;
  top: 0;
  left: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  font-weight: bold;
  font-size: 1.1em;
  text-transform: uppercase;
  pointer-events: none;
}

.avatar-container img[style*="display: none"] ~ .avatar-fallback {
  display: flex;
}

.avatar-container img:not([style*="display: none"]) ~ .avatar-fallback {
  display: none;
}

.chat-bubble-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.chat-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 6px;
  margin-bottom: 2px;
  font-size: 0.96rem;
  min-width: 0;
  width: 100%;
  user-select: none;
  -webkit-user-select: none;
}

.chat-meta-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  flex-shrink: 0;
}

.chat-time {
  color: #64748b;
  font-size: 0.8em;
  font-family: monospace;
  font-weight: 600;
  flex-shrink: 0;
}

.chat-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.98em;
  font-weight: 700;
  color: #f1f5f9;
  background: transparent;
  border: 1px solid transparent;
  padding: 1px 5px 1px 0;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  flex: 0 1 auto;
}

.chat-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-name:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(229, 184, 105, 0.38);
  transform: translateX(2px);
  color: #ffffff;
}

.chat-bubble {
  background: transparent;
  border: none;
  color: #ffffff;
  padding: 2px 0 0 0;
  border-radius: 0;
  font-size: 1.18rem;
  line-height: 1.44;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  box-shadow: none;
}

.chat-text {
  flex: 1;
  min-width: 0;
  color: #ffffff;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
  letter-spacing: 0.15px;
  word-break: break-word;
  user-select: text;
  -webkit-user-select: text;
}

.chat-row.buy .chat-text,
.chat-row.cancel .chat-text {
  font-size: 1.04em;
  font-weight: 700;
}

.badge-buy {
  background: rgba(16, 185, 129, 0.26);
  color: #6ee7b7;
  border: 1px solid rgba(52, 211, 153, 0.72);
}

.badge-cancel {
  background: rgba(244, 63, 94, 0.28);
  color: #fecdd3;
  border: 1px solid rgba(251, 113, 133, 0.78);
}

.badge-shipping {
  background: rgba(168, 85, 247, 0.26);
  color: #e9d5ff;
  border: 1px solid rgba(192, 132, 252, 0.72);
}

.badge-question {
  background: rgba(56, 189, 248, 0.15);
  color: #7dd3fc;
  border: 1px solid rgba(56, 189, 248, 0.38);
}

.badge-note {
  background: rgba(229, 184, 105, 0.16);
  color: #f3cf7a;
  border: 1px solid rgba(229, 184, 105, 0.42);
}

/* ✅ YouTube Emoji Styling */
.emoji-image {
  height: 1.45em;
  width: auto;
  vertical-align: -0.22em;
  display: inline-block;
  margin: 0 2.5px;
  object-fit: contain;
  filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.45));
}

.force-process-btn {
  position: static;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.18s ease, transform 0.18s ease;
  transform: scale(0.95);
}

@media (min-width: 1025px) {
  .chat-row:hover .force-process-btn {
    opacity: 1;
    transform: scale(1);
  }
}

@media (max-width: 1024px) {
  .force-process-btn {
    opacity: 0.65;
    transform: scale(1);
  }
  .force-process-btn .quick-key-label {
    display: none;
  }
}

@media (max-width: 768px) {
  .avatar {
    width: 32px;
    height: 32px;
  }
}

/* 🏷️ Customer Metadata Badges Cluster (Row 2 under Customer Name) */
.cust-meta-cluster {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 4px;
  padding-left: 1px;
  min-width: 0;
  width: 100%;
  user-select: none;
  -webkit-user-select: none;
}

.cust-mini-badge {
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  font-size: 0.69em;
  padding: 1px 5px;
  border-radius: 4px;
  font-weight: 600;
  line-height: 1.3;
  vertical-align: middle;
  letter-spacing: 0.2px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
  white-space: nowrap;
}

.cust-mini-badge .mini-txt {
  font-size: 0.95em;
}

.cust-mini-badge.addr {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
  border: 1px solid rgba(16, 185, 129, 0.45);
  padding: 1px 4px;
}

.cust-mini-badge.channel.line {
  background: rgba(6, 199, 85, 0.2);
  color: #22c55e;
  border: 1px solid rgba(6, 199, 85, 0.45);
}

.cust-mini-badge.channel.lineoa {
  background: rgba(6, 199, 85, 0.25);
  color: #4ade80;
  border: 1px solid rgba(6, 199, 85, 0.55);
}

.cust-mini-badge.channel.phone {
  background: rgba(2, 132, 199, 0.2);
  color: #38bdf8;
  border: 1px solid rgba(2, 132, 199, 0.45);
}

.cust-mini-badge.pay.transfer {
  background: rgba(147, 51, 234, 0.22);
  color: #c084fc;
  border: 1px solid rgba(147, 51, 234, 0.55);
}

.cust-mini-badge.pay.cod {
  background: rgba(245, 158, 11, 0.2);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.45);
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

/* 🌟 Customer Name Highlight in Chat Bubble Text (Deep selector for v-html) */
:deep(.chat-highlight-name) {
  display: inline-flex !important;
  align-items: center !important;
  font-weight: 850 !important;
  padding: 2.5px 10px 3.5px 9px !important;
  margin: 0 4px !important;
  border-radius: 9999px !important;
  font-size: 1.05em !important;
  line-height: 1.25 !important;
  cursor: pointer !important;
  transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1) !important;
  vertical-align: middle !important;
  text-shadow: none !important;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;
  user-select: none !important;
}

:deep(.chat-highlight-name .name-icon) {
  font-size: 0.82em !important;
  margin-right: 5px !important;
  color: currentColor !important;
  opacity: 0.85 !important;
  vertical-align: middle !important;
}

:deep(.chat-highlight-name:hover) {
  transform: translateY(-1px) scale(1.04) !important;
  filter: brightness(1.08) !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.6) !important;
}

:deep(.chat-highlight-name.pill-buy) {
  box-shadow: 0 2px 7px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(16, 185, 129, 0.4) !important;
}

:deep(.chat-highlight-name.pill-shipping) {
  box-shadow: 0 2px 7px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(168, 85, 247, 0.4) !important;
}

:deep(.chat-highlight-name.pill-note) {
  box-shadow: 0 2px 7px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(245, 158, 11, 0.45) !important;
}

:deep(.chat-highlight-name.theme-0) {
  background: linear-gradient(135deg, #a5f3fc 0%, #38bdf8 100%) !important;
  border: 1.5px solid #06b6d4 !important;
  color: #083344 !important;
}
:deep(.chat-highlight-name.theme-0:hover) {
  border-color: #0891b2 !important;
  box-shadow: 0 0 12px rgba(6, 182, 212, 0.6) !important;
}

:deep(.chat-highlight-name.theme-1) {
  background: linear-gradient(135deg, #fbcfe8 0%, #f472b6 100%) !important;
  border: 1.5px solid #ec4899 !important;
  color: #500724 !important;
}
:deep(.chat-highlight-name.theme-1:hover) {
  border-color: #db2777 !important;
  box-shadow: 0 0 12px rgba(236, 72, 153, 0.6) !important;
}

:deep(.chat-highlight-name.theme-2) {
  background: linear-gradient(135deg, #bae6fd 0%, #60a5fa 100%) !important;
  border: 1.5px solid #0284c7 !important;
  color: #082f49 !important;
}
:deep(.chat-highlight-name.theme-2:hover) {
  border-color: #0369a1 !important;
  box-shadow: 0 0 12px rgba(2, 132, 199, 0.6) !important;
}

:deep(.chat-highlight-name.theme-3) {
  background: linear-gradient(135deg, #f5d0fe 0%, #e879f9 100%) !important;
  border: 1.5px solid #d946ef !important;
  color: #4a044e !important;
}
:deep(.chat-highlight-name.theme-3:hover) {
  border-color: #c026d3 !important;
  box-shadow: 0 0 12px rgba(217, 70, 239, 0.6) !important;
}

:deep(.chat-highlight-name.theme-4) {
  background: linear-gradient(135deg, #bfdbfe 0%, #818cf8 100%) !important;
  border: 1.5px solid #3b82f6 !important;
  color: #0f172a !important;
}
:deep(.chat-highlight-name.theme-4:hover) {
  border-color: #2563eb !important;
  box-shadow: 0 0 12px rgba(37, 99, 235, 0.6) !important;
}

:deep(.chat-highlight-name.theme-5) {
  background: linear-gradient(135deg, #ffe4e6 0%, #fb7185 100%) !important;
  border: 1.5px solid #f43f5e !important;
  color: #4c0519 !important;
}
:deep(.chat-highlight-name.theme-5:hover) {
  border-color: #e11d48 !important;
  box-shadow: 0 0 12px rgba(244, 114, 182, 0.6) !important;
}

:deep(.chat-highlight-name.theme-6) {
  background: linear-gradient(135deg, #ccfbf1 0%, #2dd4bf 100%) !important;
  border: 1.5px solid #0d9488 !important;
  color: #042f2e !important;
}
:deep(.chat-highlight-name.theme-6:hover) {
  border-color: #0f766e !important;
  box-shadow: 0 0 12px rgba(13, 148, 136, 0.6) !important;
}

:deep(.chat-highlight-name.theme-7) {
  background: linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 100%) !important;
  border: 1.5px solid #6366f1 !important;
  color: #1e1b4b !important;
}
:deep(.chat-highlight-name.theme-7:hover) {
  border-color: #4f46e5 !important;
  box-shadow: 0 0 12px rgba(79, 70, 229, 0.6) !important;
}

:deep(.chat-highlight-name.theme-8) {
  background: linear-gradient(135deg, #fce7f3 0%, #f472b6 100%) !important;
  border: 1.5px solid #db2777 !important;
  color: #500724 !important;
}
:deep(.chat-highlight-name.theme-8:hover) {
  border-color: #be185d !important;
  box-shadow: 0 0 12px rgba(219, 39, 119, 0.6) !important;
}

:deep(.chat-highlight-name.theme-9) {
  background: linear-gradient(135deg, #bae6fd 0%, #38bdf8 100%) !important;
  border: 1.5px solid #0284c7 !important;
  color: #082f49 !important;
}
:deep(.chat-highlight-name.theme-9:hover) {
  border-color: #0369a1 !important;
  box-shadow: 0 0 12px rgba(14, 165, 233, 0.6) !important;
}

:deep(.chat-highlight-name.theme-10) {
  background: linear-gradient(135deg, #fdf2f8 0%, #f472b6 100%) !important;
  border: 1.5px solid #ec4899 !important;
  color: #700735 !important;
}
:deep(.chat-highlight-name.theme-10:hover) {
  border-color: #db2777 !important;
  box-shadow: 0 0 12px rgba(244, 114, 182, 0.6) !important;
}

:deep(.chat-highlight-name.theme-11) {
  background: linear-gradient(135deg, #dbeafe 0%, #93c5fd 100%) !important;
  border: 1.5px solid #3b82f6 !important;
  color: #172554 !important;
}
:deep(.chat-highlight-name.theme-11:hover) {
  border-color: #2563eb !important;
  box-shadow: 0 0 12px rgba(59, 130, 246, 0.6) !important;
}

/* 🎯 Instant 1-Click Filter Button on Chat Row */
.btn-author-filter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 5px;
  color: #64748b;
  font-size: 0.72em;
  opacity: 0.42;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 0;
  flex-shrink: 0;
}

.chat-row:hover .btn-author-filter {
  opacity: 0.9;
}

.btn-author-filter:hover {
  opacity: 1;
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.15);
  border-color: rgba(245, 158, 11, 0.35);
  transform: scale(1.08);
}

.btn-author-filter.is-active {
  opacity: 1;
  color: #0f172a;
  background: #f59e0b;
  border-color: #f59e0b;
  box-shadow: 0 0 8px rgba(245, 158, 11, 0.5);
}

/* 👤 Clickable Avatar Profile Ban Trigger */
.avatar-container.clickable {
  cursor: pointer;
  transition: transform 0.15s ease;
}

.avatar-container.clickable:hover {
  transform: scale(1.08);
}

.avatar-banned-overlay {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ef4444;
  font-size: 1.35rem;
  border: 2px solid #ef4444;
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.7);
  pointer-events: none;
  z-index: 2;
}

.avatar-hover-ban-hint {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: rgba(239, 68, 68, 0.82);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  opacity: 0;
  transition: opacity 0.2s ease;
  pointer-events: none;
  z-index: 2;
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.6);
}

.avatar-container.clickable:hover .avatar-hover-ban-hint {
  opacity: 1;
}

.chat-row.banned {
  opacity: 0.45;
  background: rgba(239, 68, 68, 0.08) !important;
  border: 1px solid rgba(239, 68, 68, 0.3) !important;
  border-left: 4px solid #ef4444 !important;
  filter: grayscale(35%);
  transition: opacity 0.2s, filter 0.2s;
}

.chat-row.banned:hover {
  opacity: 0.95;
  filter: grayscale(0%);
}

.chat-row.banned .chat-bubble {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.25);
  color: #fca5a5;
}

.chat-row.banned .avatar {
  border-color: #ef4444;
  opacity: 0.7;
}

.badge-banned {
  background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%) !important;
  color: #ffffff !important;
  font-weight: 800;
  border: 1px solid rgba(254, 202, 202, 0.4);
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.5);
}

/* Keep the answer below both avatar and message, inside the shared row frame. */
.chat-row.has-smart-answer {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 8px 10px;
  padding: 10px 11px;
  border-radius: 12px;
}

.chat-row.has-smart-answer:not(.admin):not(.shipping) {
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.14) 0%, rgba(22, 22, 38, 0.9) 100%);
  border: 1px solid rgba(192, 132, 252, 0.38);
  border-left: 3.5px solid #a855f7;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
}

.has-smart-answer .chat-bubble {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 6px;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 2px 0 0 0;
}

.has-smart-answer .chat-name {
  color: #fff;
  max-width: 100%;
}

.has-smart-answer .chat-meta {
  flex-wrap: wrap;
  row-gap: 5px;
}

.has-smart-answer .cust-meta-cluster {
  max-width: 100%;
  flex-wrap: wrap;
}

.has-smart-answer .force-process-btn {
  position: static;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
  margin: 0;
  transform: none;
}

.has-smart-answer .chat-text {
  flex: 1 1 140px;
  min-width: 0;
}

.has-smart-answer .btn-quick-key {
  width: 30px;
  height: 30px;
  padding: 0;
  font-size: 0.8rem;
}

.has-smart-answer .quick-key-label {
  display: none;
}

.has-smart-answer :is(.chat-name, .chat-time, .chat-text, .smart-answer-headline, .smart-answer-subline, .smart-pill) {
  text-shadow:
    -0.65px -0.65px 0 #000,
    0.65px -0.65px 0 #000,
    -0.65px 0.65px 0 #000,
    0.65px 0.65px 0 #000,
    0 1px 2px rgba(0, 0, 0, 0.65);
}

/* Visual-only answer panel spans the entire inner width of the row. */
.smart-answer-card {
  grid-column: 1 / -1;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 10px;
  background: linear-gradient(135deg, #193342, #141d2d);
  border: 1px solid rgba(56, 189, 248, 0.25);
  border-left: 3px solid #38bdf8;
  overflow-wrap: anywhere;
  user-select: text;
  -webkit-user-select: text;
}

.smart-answer-card.tone-emerald {
  background: linear-gradient(135deg, #18382f, #141f2d);
  border-color: rgba(52, 211, 153, 0.25);
  border-left-color: #10b981;
}

.smart-answer-card.tone-amber {
  background: linear-gradient(135deg, #3b3020, #1e202e);
  border-color: rgba(251, 191, 36, 0.25);
  border-left-color: #fbbf24;
}

.smart-answer-card.tone-violet {
  background: linear-gradient(135deg, #30243f, #1b2031);
  border-color: rgba(192, 132, 252, 0.25);
  border-left-color: #a855f7;
}

.smart-answer-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.smart-pin-btn {
  background: transparent;
  border: 1px solid transparent;
  color: #94a3b8;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8em;
  cursor: pointer;
  transition: all 0.15s ease;
}

.smart-pin-btn:hover,
.smart-pin-btn:focus-visible {
  background: rgba(56, 189, 248, 0.2);
  border-color: rgba(56, 189, 248, 0.45);
  color: #38bdf8;
}

.smart-answer-headline {
  flex: 1;
  min-width: 0;
  font-size: 1.06rem;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.48;
}

.smart-answer-subline {
  font-size: 0.92rem;
  color: #cbd5e1;
  margin-top: 3px;
  line-height: 1.48;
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
  background: rgba(16, 185, 129, 0.2);
  border-color: rgba(52, 211, 153, 0.5);
  color: #6ee7b7;
}

.smart-pill.pill-sky {
  background: rgba(14, 165, 233, 0.22);
  border-color: rgba(56, 189, 248, 0.55);
  color: #bae6fd;
}

.smart-pill.pill-amber {
  background: rgba(245, 158, 11, 0.2);
  border-color: rgba(251, 191, 36, 0.5);
  color: #fde68a;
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
