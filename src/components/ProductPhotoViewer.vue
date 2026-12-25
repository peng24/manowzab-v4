<template>
  <div v-if="activeUrl" class="product-photo-section">
    <div class="product-photo-thumb-wrap" @click="openLightbox" title="คลิกเพื่อดูรูปสินค้าขนาดใหญ่">
      <img
        v-if="!loadError"
        :src="activeUrl"
        :alt="`รูปสินค้ารายการที่ ${itemId}`"
        class="product-photo-thumb"
        loading="lazy"
        decoding="async"
        @error="loadError = true"
      />
      <div v-else class="product-photo-fallback">
        <i class="fa-regular fa-image"></i>
        <span>โหลดรูปไม่สำเร็จ</span>
      </div>
      <span class="product-photo-zoom-hint" aria-hidden="true">
        <i class="fa-solid fa-magnifying-glass-plus"></i>
      </span>
    </div>

    <div class="product-photo-controls">
      <div class="product-photo-header">
        <span class="product-photo-title">
          <i class="fa-solid fa-camera"></i> การ์ดรูปสินค้า #{{ itemId }}
        </span>
        <div v-if="mainUrl && tryonUrl" class="product-photo-mode-tabs">
          <button
            type="button"
            class="photo-mode-btn"
            :class="{ active: activeTab === 'main' }"
            @click="switchTab('main')"
          >รูปสินค้า</button>
          <button
            type="button"
            class="photo-mode-btn"
            :class="{ active: activeTab === 'tryon' }"
            @click="switchTab('tryon')"
          >ลองใส่</button>
        </div>
      </div>

      <div class="product-photo-actions">
        <button type="button" class="photo-action-btn primary" @click="openLightbox" title="ขยายดูเต็มจอ">
          <i class="fa-solid fa-expand"></i> ขยายเต็มจอ
        </button>
        <button
          type="button"
          class="photo-action-btn"
          :disabled="isCopying"
          @click="copyImageToClipboard"
          title="คัดลอกรูปภาพเพื่อวางส่งใน LINE"
        >
          <i class="fa-solid" :class="isCopying ? 'fa-spinner fa-spin' : 'fa-copy'"></i>
          {{ copyLabel }}
        </button>
        <button
          type="button"
          class="photo-action-btn"
          :disabled="isDownloading"
          @click="downloadImageAsJpg"
          title="ดาวน์โหลดรูปภาพเป็นไฟล์ .jpg"
        >
          <i
            class="fa-solid"
            :class="isDownloading ? 'fa-spinner fa-spin' : (downloadLabel === 'บันทึก .jpg แล้ว!' ? 'fa-check' : 'fa-download')"
          ></i>
          {{ downloadLabel }}
        </button>
        <button
          v-if="canSendFeedback"
          type="button"
          class="photo-action-btn"
          :class="{ flagged: selectedReasons.length > 0, active: showFeedbackPicker }"
          @click="showFeedbackPicker = !showFeedbackPicker"
          title="แจ้งปัญหารูปสินค้าเพื่อนำไปปรับปรุง AI แคปรูป"
        >
          <i :class="selectedReasons.length > 0 ? 'fa-solid fa-flag' : 'fa-regular fa-flag'"></i>
          {{ selectedReasons.length > 0 ? `แจ้งแล้ว (${selectedReasons.length})` : "แจ้งรูปเพี้ยน" }}
        </button>
      </div>

      <!-- 🏷️ 1-Click Photo Quality Feedback Drawer (saves to settings/capture_feedback) -->
      <div v-if="canSendFeedback && showFeedbackPicker" class="photo-feedback-drawer">
        <div class="photo-feedback-chips">
          <button
            v-for="r in CAPTURE_FEEDBACK_REASONS"
            :key="r.code"
            type="button"
            class="photo-feedback-chip"
            :class="{ selected: selectedReasons.includes(r.code) }"
            :disabled="isSavingFeedback"
            @click="toggleFeedbackReason(r.code)"
          >
            {{ r.icon }} {{ r.label }}
          </button>
          <button
            v-if="selectedReasons.length > 0"
            type="button"
            class="photo-feedback-clear"
            :disabled="isSavingFeedback"
            @click="clearFeedback"
            title="ยกเลิกการแจ้งรูปนี้"
          >
            ล้าง
          </button>
        </div>
        <div v-if="feedbackStatus" class="photo-feedback-status">{{ feedbackStatus }}</div>
      </div>
    </div>

    <!-- Clean GPU-only Fullscreen Lightbox (Esc closes safely) -->
    <Teleport to="body">
      <div
        v-if="showLightbox"
        class="product-lightbox-overlay"
        @click.self="closeLightbox"
      >
        <div class="product-lightbox-content">
          <button
            type="button"
            class="product-lightbox-close"
            @click="closeLightbox"
            title="ปิด (Esc)"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
          <img
            :src="activeUrl"
            :alt="`รูปสินค้ารายการที่ ${itemId}`"
            class="product-lightbox-img"
            decoding="async"
          />
          <div class="product-lightbox-bar">
            <span class="product-lightbox-caption">รายการที่ {{ itemId }}</span>
            <div class="product-lightbox-bar-actions">
              <button
                v-if="mainUrl && tryonUrl"
                type="button"
                class="photo-action-btn"
                @click="switchTab(activeTab === 'main' ? 'tryon' : 'main')"
              >
                <i class="fa-solid fa-repeat"></i>
                {{ activeTab === 'main' ? 'ดูรูปลองใส่' : 'ดูรูปสินค้า' }}
              </button>
              <button
                type="button"
                class="photo-action-btn primary"
                :disabled="isCopying"
                @click="copyImageToClipboard"
              >
                <i class="fa-solid fa-copy"></i> {{ copyLabel }}
              </button>
              <button
                type="button"
                class="photo-action-btn"
                :disabled="isDownloading"
                @click="downloadImageAsJpg"
              >
                <i
                  class="fa-solid"
                  :class="isDownloading ? 'fa-spinner fa-spin' : (downloadLabel === 'บันทึก .jpg แล้ว!' ? 'fa-check' : 'fa-download')"
                ></i>
                {{ downloadLabel }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import {
  CAPTURE_FEEDBACK_REASONS,
  buildCaptureFeedbackPath,
  downloadProductImageAsJpg,
  getSafeProductImageUrl,
} from "../utils/productImageUtils";
import {
  fetchCaptureFeedback,
  saveCaptureFeedback,
} from "../utils/captureFeedbackSync";

const props = defineProps({
  itemId: { type: [Number, String], required: true },
  imageUrl: { type: String, default: "" },
  tryonImageUrl: { type: String, default: "" },
  videoId: { type: String, default: "" },
  dateLabel: { type: String, default: "" },
  sessionTitle: { type: String, default: "" },
});

const mainUrl = computed(() => getSafeProductImageUrl(props.imageUrl));
const tryonUrl = computed(() => getSafeProductImageUrl(props.tryonImageUrl));
const canSendFeedback = computed(() => Boolean(buildCaptureFeedbackPath(props.videoId, props.itemId)));
const activeTab = ref("main");
const loadError = ref(false);
const showLightbox = ref(false);
const isCopying = ref(false);
const copyLabel = ref("คัดลอกรูป");
let copyResetTimer = null;
const isDownloading = ref(false);
const downloadLabel = ref("บันทึก");
let downloadResetTimer = null;

// 1-Click Photo Feedback state
const showFeedbackPicker = ref(false);
const selectedReasons = ref([]);
const isSavingFeedback = ref(false);
const feedbackStatus = ref("");
let feedbackStatusTimer = null;
let feedbackLoadSeq = 0;

const activeUrl = computed(() => {
  if (activeTab.value === "tryon" && tryonUrl.value) return tryonUrl.value;
  return mainUrl.value || tryonUrl.value || "";
});

async function loadExistingFeedback() {
  const seq = ++feedbackLoadSeq;
  selectedReasons.value = [];
  feedbackStatus.value = "";
  showFeedbackPicker.value = false;
  if (!canSendFeedback.value) return;
  const existing = await fetchCaptureFeedback(props.videoId, props.itemId);
  if (seq !== feedbackLoadSeq) return;
  if (existing && Array.isArray(existing.reasons)) {
    selectedReasons.value = [...existing.reasons];
  }
}

watch(
  () => [props.videoId, props.itemId, props.imageUrl, props.tryonImageUrl],
  () => {
    loadError.value = false;
    activeTab.value = mainUrl.value ? "main" : "tryon";
    showLightbox.value = false;
    loadExistingFeedback();
  },
  { immediate: true }
);

function setTransientFeedbackStatus(msg) {
  feedbackStatus.value = msg;
  if (feedbackStatusTimer) clearTimeout(feedbackStatusTimer);
  feedbackStatusTimer = setTimeout(() => {
    feedbackStatus.value = "";
  }, 2600);
}

async function persistFeedbackReasons(nextReasons) {
  if (!canSendFeedback.value || isSavingFeedback.value) return;
  isSavingFeedback.value = true;
  try {
    const res = await saveCaptureFeedback(props.videoId, props.itemId, {
      reasons: nextReasons,
      imageUrl: activeUrl.value,
      source: "web_viewer",
    });
    if (res.ok) {
      selectedReasons.value = res.cleared ? [] : [...nextReasons];
      setTransientFeedbackStatus(
        res.cleared ? "ล้างการแจ้งแล้ว" : "✓ บันทึกแล้ว — จะนำไปจูน AI แคปรูป"
      );
    } else {
      setTransientFeedbackStatus("บันทึกไม่สำเร็จ กรุณาลองใหม่");
    }
  } finally {
    isSavingFeedback.value = false;
  }
}

function toggleFeedbackReason(code) {
  const set = new Set(selectedReasons.value);
  if (set.has(code)) set.delete(code);
  else set.add(code);
  persistFeedbackReasons(Array.from(set));
}

function clearFeedback() {
  persistFeedbackReasons([]);
}

function switchTab(tab) {
  activeTab.value = tab;
  loadError.value = false;
}

function openLightbox() {
  if (!activeUrl.value || loadError.value) return;
  showLightbox.value = true;
}

function closeLightbox() {
  showLightbox.value = false;
}

function handleLightboxKeydown(e) {
  if (e.key === "Escape" && showLightbox.value) {
    e.stopImmediatePropagation();
    e.preventDefault();
    closeLightbox();
  }
}

async function copyImageToClipboard() {
  if (!activeUrl.value || isCopying.value) return;
  isCopying.value = true;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof ClipboardItem !== "undefined") {
      const resp = await fetch(activeUrl.value, { mode: "cors" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      // Convert WebP -> PNG via canvas for maximum clipboard compatibility (Windows LINE / Chrome)
      const bmp = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bmp, 0, 0);
      bmp.close();
      const pngBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png");
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
      copyLabel.value = "คัดลอกแล้ว!";
    } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(activeUrl.value);
      copyLabel.value = "คัดลอกลิงก์แล้ว";
    } else {
      window.open(activeUrl.value, "_blank", "noopener,noreferrer");
      copyLabel.value = "เปิดรูปแล้ว";
    }
  } catch {
    // Graceful fallback when CORS or clipboard permission is unavailable
    try {
      await navigator.clipboard?.writeText(activeUrl.value);
      copyLabel.value = "คัดลอกลิงก์แล้ว";
    } catch {
      window.open(activeUrl.value, "_blank", "noopener,noreferrer");
      copyLabel.value = "เปิดรูปแล้ว";
    }
  } finally {
    isCopying.value = false;
    if (copyResetTimer) clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      copyLabel.value = "คัดลอกรูป";
    }, 2000);
  }
}

async function downloadImageAsJpg() {
  if (!activeUrl.value || isDownloading.value) return;
  isDownloading.value = true;
  downloadLabel.value = "กำลังบันทึก...";
  try {
    const res = await downloadProductImageAsJpg(activeUrl.value, {
      itemId: props.itemId,
      isTryon: activeTab.value === "tryon",
      dateLabel: props.dateLabel,
      sessionTitle: props.sessionTitle,
    });
    downloadLabel.value = res.ok ? "บันทึก .jpg แล้ว!" : "เปิดรูปแล้ว";
  } catch {
    downloadLabel.value = "บันทึกไม่ได้";
  } finally {
    isDownloading.value = false;
    if (downloadResetTimer) clearTimeout(downloadResetTimer);
    downloadResetTimer = setTimeout(() => {
      downloadLabel.value = "บันทึก";
    }, 2000);
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleLightboxKeydown, true);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleLightboxKeydown, true);
  if (copyResetTimer) clearTimeout(copyResetTimer);
  if (downloadResetTimer) clearTimeout(downloadResetTimer);
  if (feedbackStatusTimer) clearTimeout(feedbackStatusTimer);
});
</script>

<style scoped>
.product-photo-section {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(251, 191, 36, 0.28);
}

.product-photo-thumb-wrap {
  position: relative;
  width: 78px;
  height: 104px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  border: 1.5px solid rgba(251, 191, 36, 0.5);
  background: #0b0f19;
  cursor: zoom-in;
  transition: transform 0.18s ease, border-color 0.18s ease;
}

.product-photo-thumb-wrap:hover {
  transform: scale(1.03) translateZ(0);
  border-color: #fde047;
}

.product-photo-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.product-photo-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #94a3b8;
  font-size: 0.7em;
  text-align: center;
  padding: 4px;
}

.product-photo-zoom-hint {
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.82);
  color: #fde047;
  font-size: 0.72em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.product-photo-controls {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-photo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.product-photo-title {
  font-size: 0.88em;
  font-weight: 700;
  color: #fde047;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.product-photo-mode-tabs {
  display: inline-flex;
  gap: 4px;
  background: rgba(2, 6, 23, 0.65);
  padding: 2px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.25);
}

.photo-mode-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 0.75em;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.photo-mode-btn.active {
  background: rgba(251, 191, 36, 0.2);
  color: #fef08a;
}

.product-photo-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.photo-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(30, 41, 59, 0.85);
  color: #e2e8f0;
  font-size: 0.8em;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease;
}

.photo-action-btn:hover {
  background: rgba(51, 65, 85, 0.95);
  border-color: rgba(251, 191, 36, 0.6);
  color: #ffffff;
}

.photo-action-btn.primary {
  background: rgba(180, 83, 9, 0.35);
  border-color: rgba(251, 191, 36, 0.65);
  color: #fef08a;
}

.photo-action-btn.primary:hover {
  background: rgba(217, 119, 6, 0.55);
  color: #ffffff;
}

.photo-action-btn.flagged {
  background: rgba(153, 27, 27, 0.42);
  border-color: rgba(248, 113, 113, 0.72);
  color: #fecaca;
}

.photo-action-btn.active {
  border-color: rgba(251, 191, 36, 0.7);
}

.photo-feedback-drawer {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px 8px;
  border-radius: 9px;
  background: rgba(2, 6, 23, 0.68);
  border: 1px solid rgba(248, 113, 113, 0.28);
}

.photo-feedback-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.photo-feedback-chip {
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(15, 23, 42, 0.9);
  color: #cbd5e1;
  font-size: 0.74em;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}

.photo-feedback-chip:hover {
  border-color: rgba(248, 113, 113, 0.65);
  color: #ffffff;
}

.photo-feedback-chip.selected {
  background: rgba(220, 38, 38, 0.32);
  border-color: #f87171;
  color: #fee2e2;
}

.photo-feedback-clear {
  padding: 3px 7px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: transparent;
  color: #94a3b8;
  font-size: 0.72em;
  cursor: pointer;
}

.photo-feedback-clear:hover {
  color: #f8fafc;
  border-color: rgba(148, 163, 184, 0.6);
}

.photo-feedback-status {
  font-size: 0.73em;
  color: #6ee7b7;
  font-weight: 600;
}

.product-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 12000;
  background: rgba(4, 7, 15, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.product-lightbox-content {
  position: relative;
  max-width: min(92vw, 540px);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.product-lightbox-close {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1.5px solid rgba(254, 240, 138, 0.65);
  background: #111827;
  color: #ffffff;
  font-size: 1rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 2;
}

.product-lightbox-img {
  max-width: 100%;
  max-height: 78vh;
  border-radius: 14px;
  border: 1.5px solid rgba(251, 191, 36, 0.55);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
  display: block;
}

.product-lightbox-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.25);
}

.product-lightbox-caption {
  color: #fde047;
  font-weight: 700;
  font-size: 0.95rem;
}

.product-lightbox-bar-actions {
  display: flex;
  gap: 8px;
}
</style>
