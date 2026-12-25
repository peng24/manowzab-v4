<template>
  <Teleport to="body">
    <div
      class="product-photo-toast-stack"
      aria-live="polite"
      aria-relevant="additions text"
    >
      <TransitionGroup name="photo-toast-slide">
        <aside
          v-for="toast in toasts"
          :key="toast.itemId"
          class="product-photo-toast"
          :class="{
            'is-paused': isToastPaused(toast),
            'is-updated': toast.isUpdated,
          }"
          role="status"
          :aria-label="`รูปสินค้ารายการที่ ${toast.itemId}`"
          @mouseenter="handleMouseEnter(toast.itemId)"
          @mouseleave="handleMouseLeave(toast.itemId)"
        >
          <div class="photo-toast-body">
            <!-- Left: Clear 3:4 Garment Card Thumbnail (120x160 on desktop) -->
            <div
              class="photo-toast-thumb"
              @click="openLightbox(toast.itemId)"
              title="คลิกเพื่อขยายดูรูปเต็มจอ"
            >
              <img
                v-if="!toast.loadError"
                :key="toast.triggerKey"
                :src="toast.displayUrl"
                :alt="`รูปสินค้ารายการที่ ${toast.itemId}`"
                class="photo-toast-img"
                decoding="async"
                @error="toast.loadError = true"
              />
              <div v-else class="photo-toast-fallback">
                <i class="fa-regular fa-image"></i>
                <span>โหลดไม่ได้</span>
              </div>
              <span
                :key="`sheen_${toast.triggerKey}`"
                class="photo-toast-sheen"
                aria-hidden="true"
              ></span>
              <span class="photo-toast-zoom-badge" aria-hidden="true">
                <i class="fa-solid fa-magnifying-glass-plus"></i>
              </span>
            </div>

            <!-- Right: Readable Info & Quick Actions -->
            <div class="photo-toast-content">
              <!-- Row 1: Status + Item # + Countdown + Close -->
              <div class="photo-toast-header">
                <div class="photo-toast-title-group">
                  <span
                    class="photo-toast-dot"
                    :class="{ updated: toast.isUpdated }"
                    aria-hidden="true"
                  ></span>
                  <span class="photo-toast-badge">
                    {{ toast.isUpdated ? "อัปเดตรูป" : "รูปใหม่" }}
                  </span>
                  <span class="photo-toast-item-num">#{{ toast.itemId }}</span>
                </div>

                <div class="photo-toast-header-right">
                  <span
                    class="photo-toast-countdown"
                    :title="
                      isToastPaused(toast)
                        ? 'หยุดนับเวลาชั่วคราวขณะชี้เมาส์'
                        : `ปิดอัตโนมัติใน ${getRemainingSeconds(toast)} วินาที`
                    "
                  >
                    <i v-if="isToastPaused(toast)" class="fa-solid fa-pause"></i>
                    <template v-else>{{ getRemainingSeconds(toast) }}วิ</template>
                  </span>
                  <button
                    type="button"
                    class="photo-toast-close"
                    @click="dismissToast(toast.itemId)"
                    title="ปิดการแจ้งเตือนนี้"
                    aria-label="ปิดการแจ้งเตือนรูปสินค้า"
                  >
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>

              <!-- Row 2: Price & Garment Specs -->
              <div class="photo-toast-specs">
                <span v-if="getLivePrice(toast.itemId) > 0" class="photo-toast-price">
                  ฿{{ getLivePrice(toast.itemId).toLocaleString() }}
                </span>
                <span
                  v-if="getLiveDetails(toast.itemId)"
                  class="photo-toast-details"
                  :title="getLiveDetails(toast.itemId)"
                >
                  {{ getLiveDetails(toast.itemId) }}
                </span>
                <span
                  v-else-if="getLivePrice(toast.itemId) <= 0"
                  class="photo-toast-details muted"
                >
                  บันทึกรูปสินค้าลงระบบแล้ว
                </span>
              </div>

              <!-- Row 3: Live Owner Status -->
              <div
                class="photo-toast-owner-row"
                :title="
                  getLiveOwner(toast.itemId)
                    ? `ผู้จอง: ${getLiveOwner(toast.itemId)}`
                    : 'รายการนี้ยังว่างอยู่'
                "
              >
                <template v-if="getLiveOwner(toast.itemId)">
                  <i class="fa-solid fa-user-check photo-toast-owner-icon sold"></i>
                  <span class="photo-toast-owner sold">
                    {{ getLiveOwner(toast.itemId) }}
                  </span>
                </template>
                <template v-else>
                  <i class="fa-solid fa-tag photo-toast-owner-icon vacant"></i>
                  <span class="photo-toast-owner vacant">ยังว่างอยู่</span>
                </template>
              </div>

              <!-- Row 4: Crisp Action Pills -->
              <div class="photo-toast-actions">
                <button
                  type="button"
                  class="photo-toast-btn primary"
                  @click="openLightbox(toast.itemId)"
                  title="ขยายดูรูปเต็มจอ"
                >
                  <i class="fa-solid fa-expand"></i>
                  <span>ขยาย</span>
                </button>
                <button
                  type="button"
                  class="photo-toast-btn"
                  :class="{ success: toast.copySuccess }"
                  :disabled="toast.isCopying"
                  @click="copyImageToClipboard(toast.itemId)"
                  :title="toast.copySuccess ? 'คัดลอกรูปแล้ว!' : 'คัดลอกรูปภาพ'"
                >
                  <i
                    class="fa-solid"
                    :class="
                      toast.isCopying
                        ? 'fa-spinner fa-spin'
                        : toast.copySuccess
                          ? 'fa-check'
                          : 'fa-copy'
                    "
                  ></i>
                  <span>{{ toast.copySuccess ? "แล้ว!" : "คัดลอก" }}</span>
                </button>
                <button
                  type="button"
                  class="photo-toast-btn icon-only"
                  @click="jumpToStockCard(toast.itemId)"
                  title="เลื่อนไปที่การ์ดรายการนี้"
                  aria-label="เลื่อนไปที่การ์ดรายการนี้"
                >
                  <i class="fa-solid fa-location-crosshairs"></i>
                </button>
                <button
                  type="button"
                  class="photo-toast-btn icon-only"
                  :class="{ flagged: toast.flagReasons.length > 0 }"
                  @click="toggleFlagPicker(toast.itemId)"
                  :title="toast.flagReasons.length > 0 ? 'แจ้งรูปเพี้ยนแล้ว (คลิกเพื่อแก้ไข)' : 'แจ้งรูปเพี้ยนเพื่อจูน AI'"
                  aria-label="แจ้งรูปเพี้ยน"
                >
                  <i :class="toast.flagReasons.length > 0 ? 'fa-solid fa-flag' : 'fa-regular fa-flag'"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Compact 1-Click Photo Issue Strip (expands only when flag icon is clicked) -->
          <div v-if="toast.isFlagOpen" class="photo-toast-flag-tray">
            <div class="photo-toast-flag-chips">
              <button
                v-for="r in CAPTURE_FEEDBACK_REASONS"
                :key="r.code"
                type="button"
                class="photo-toast-flag-chip"
                :class="{ selected: toast.flagReasons.includes(r.code) }"
                :disabled="toast.isSavingFlag"
                @click="toggleToastFlagReason(toast.itemId, r.code)"
              >
                {{ r.icon }} {{ r.label }}
              </button>
            </div>
            <div v-if="toast.flagNote" class="photo-toast-flag-note">{{ toast.flagNote }}</div>
          </div>

          <!-- Bottom GPU-Only Countdown Progress Bar -->
          <div class="photo-toast-progress-track" aria-hidden="true">
            <div
              :key="toast.triggerKey"
              class="photo-toast-progress-fill"
              :style="{ '--toast-duration': `${durationMs}ms` }"
            ></div>
          </div>
        </aside>
      </TransitionGroup>
    </div>

    <!-- Fullscreen Lightbox (Esc closes safely) -->
    <div
      v-if="lightboxToast"
      class="photo-toast-lightbox-overlay"
      @click.self="closeLightbox"
    >
      <div class="photo-toast-lightbox-content">
        <button
          type="button"
          class="photo-toast-lightbox-close"
          @click="closeLightbox"
          title="ปิด (Esc)"
          aria-label="ปิดหน้าต่างขยายรูป"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
        <img
          :src="lightboxToast.displayUrl"
          :alt="`รูปสินค้ารายการที่ ${lightboxToast.itemId}`"
          class="photo-toast-lightbox-img"
          decoding="async"
        />
        <div class="photo-toast-lightbox-bar">
          <span class="photo-toast-lightbox-caption">
            รายการที่ #{{ lightboxToast.itemId }}
            <template v-if="getLiveOwner(lightboxToast.itemId)">
              • {{ getLiveOwner(lightboxToast.itemId) }}
            </template>
          </span>
          <div class="photo-toast-lightbox-actions">
            <button
              type="button"
              class="photo-toast-lb-btn primary"
              :disabled="lightboxToast.isCopying"
              @click="copyImageToClipboard(lightboxToast.itemId)"
            >
              <i
                class="fa-solid"
                :class="lightboxToast.copySuccess ? 'fa-check' : 'fa-copy'"
              ></i>
              {{ lightboxToast.copySuccess ? "คัดลอกแล้ว!" : "คัดลอกรูป" }}
            </button>
            <button
              type="button"
              class="photo-toast-lb-btn"
              :disabled="lightboxToast.isDownloading"
              @click="downloadToastImage(lightboxToast.itemId)"
            >
              <i
                class="fa-solid"
                :class="lightboxToast.isDownloading ? 'fa-spinner fa-spin' : (lightboxToast.downloadSuccess ? 'fa-check' : 'fa-download')"
              ></i>
              {{ lightboxToast.downloadSuccess ? "บันทึก .jpg แล้ว!" : "บันทึก" }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useStockStore } from "../stores/stock";
import { useSystemStore } from "../stores/system";
import { useNicknameStore } from "../stores/nickname";
import {
  CAPTURE_FEEDBACK_REASONS,
  buildProductImageMap,
  createPhotoToastCountdown,
  detectNewProductImages,
  downloadProductImageAsJpg,
  getSafeProductImageUrl,
} from "../utils/productImageUtils";
import { saveCaptureFeedback } from "../utils/captureFeedbackSync";
import { formatFullStockDetails } from "../utils/stockSizeUtils";

const MAX_VISIBLE_TOASTS = 2;

const props = defineProps({
  /** Auto-dismiss duration in ms (default 12s — balanced for live stream cadence) */
  durationMs: {
    type: Number,
    default: 12000,
  },
});

const stockStore = useStockStore();
const systemStore = useSystemStore();
const nicknameStore = useNicknameStore();

const toasts = ref([]);
const lightboxToastId = ref(null);

/** @type {Map<number, any>} */
const copyResetTimers = new Map();

let triggerSeq = 0;
let lastVideoId = "";
let hydratedVideoId = "";
let seenImageMap = new Map();

const lightboxToast = computed(() => {
  if (lightboxToastId.value === null) return null;
  return toasts.value.find((t) => t.itemId === lightboxToastId.value) || null;
});

function findToast(itemId) {
  return toasts.value.find((t) => t.itemId === itemId) || null;
}

function isToastPaused(toast) {
  if (!toast) return false;
  return Boolean(toast.isHovered || toast.isFlagOpen || lightboxToastId.value === toast.itemId);
}

const countdown = createPhotoToastCountdown({
  isPaused: (itemId) => isToastPaused(findToast(itemId)),
  onTick: (itemId, remainingMs) => {
    const active = findToast(itemId);
    if (active) active.remainingMs = remainingMs;
  },
  onExpire: (itemId) => {
    dismissToast(itemId);
  },
});

function getRemainingSeconds(toast) {
  return Math.max(1, Math.ceil((toast?.remainingMs ?? props.durationMs) / 1000));
}

function getLiveStockItem(itemId) {
  return stockStore.stockData?.[itemId] || null;
}

function getLivePrice(itemId) {
  const raw = Number(getLiveStockItem(itemId)?.price);
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
}

function getLiveDetails(itemId) {
  return formatFullStockDetails(getLiveStockItem(itemId));
}

function getLiveOwner(itemId) {
  const item = getLiveStockItem(itemId);
  if (!item?.owner) return "";
  return nicknameStore.getNickname(item.uid, item.owner) || item.owner;
}

function clearCopyResetTimer(itemId) {
  const timer = copyResetTimers.get(itemId);
  if (timer) {
    clearTimeout(timer);
    copyResetTimers.delete(itemId);
  }
}

function clearToastTimers(itemId, includeCopy = false) {
  countdown.clear(itemId);
  if (includeCopy) {
    clearCopyResetTimer(itemId);
  }
}

function startCountdownForToast(itemId, ms) {
  const toast = findToast(itemId);
  if (!toast) return;
  countdown.start(itemId, ms);
}

function pauseToastCountdown(itemId) {
  countdown.pause(itemId);
}

function resumeToastCountdown(itemId) {
  const toast = findToast(itemId);
  if (!toast || isToastPaused(toast)) return;
  if (toast.remainingMs <= 0) {
    dismissToast(itemId);
    return;
  }
  startCountdownForToast(itemId, toast.remainingMs);
}

function showPhotoToast(event) {
  const safeUrl = getSafeProductImageUrl(event?.displayUrl || event?.imageUrl);
  const itemId = parseInt(event?.itemId, 10);
  if (!safeUrl || !Number.isFinite(itemId) || itemId < 1) return;

  triggerSeq += 1;
  const triggerKey = `${itemId}_${triggerSeq}`;

  const existingIdx = toasts.value.findIndex((t) => t.itemId === itemId);
  if (existingIdx !== -1) {
    const existing = toasts.value[existingIdx];
    existing.displayUrl = safeUrl;
    existing.isUpdated = Boolean(event?.isUpdated);
    existing.isTryon = Boolean(event?.isTryon);
    existing.loadError = false;
    existing.copySuccess = false;
    existing.triggerKey = triggerKey;
    existing.remainingMs = props.durationMs;

    // Move updated toast to newest slot
    if (existingIdx !== toasts.value.length - 1) {
      toasts.value.splice(existingIdx, 1);
      toasts.value.push(existing);
    }

    if (!isToastPaused(existing)) {
      startCountdownForToast(itemId, props.durationMs);
    } else {
      clearToastTimers(itemId);
    }
    return;
  }

  // Evict oldest toast if stack exceeds MAX_VISIBLE_TOASTS
  while (toasts.value.length >= MAX_VISIBLE_TOASTS) {
    const oldest = toasts.value[0];
    if (!oldest) break;
    // Never evict the toast currently open in Lightbox if another can be evicted
    if (lightboxToastId.value === oldest.itemId && toasts.value.length > 1) {
      dismissToast(toasts.value[1].itemId);
    } else {
      dismissToast(oldest.itemId);
    }
  }

  const nextToast = {
    itemId,
    displayUrl: safeUrl,
    isUpdated: Boolean(event?.isUpdated),
    isTryon: Boolean(event?.isTryon),
    triggerKey,
    loadError: false,
    isHovered: false,
    isFlagOpen: false,
    isSavingFlag: false,
    flagReasons: [],
    flagNote: "",
    isCopying: false,
    copySuccess: false,
    isDownloading: false,
    downloadSuccess: false,
    remainingMs: props.durationMs,
  };

  toasts.value.push(nextToast);
  startCountdownForToast(itemId, props.durationMs);
}

function dismissToast(itemId) {
  clearToastTimers(itemId, true);
  if (lightboxToastId.value === itemId) {
    lightboxToastId.value = null;
  }
  const idx = toasts.value.findIndex((t) => t.itemId === itemId);
  if (idx !== -1) {
    toasts.value.splice(idx, 1);
  }
}

function dismissAllToasts() {
  countdown.clearAll();
  for (const itemId of Array.from(copyResetTimers.keys())) {
    clearCopyResetTimer(itemId);
  }
  lightboxToastId.value = null;
  toasts.value = [];
}

function handleMouseEnter(itemId) {
  const toast = findToast(itemId);
  if (!toast) return;
  toast.isHovered = true;
  pauseToastCountdown(itemId);
}

function handleMouseLeave(itemId) {
  const toast = findToast(itemId);
  if (!toast) return;
  toast.isHovered = false;
  resumeToastCountdown(itemId);
}

function clearStaleHoverStates() {
  for (const toast of [...toasts.value]) {
    if (toast.isHovered) {
      toast.isHovered = false;
      resumeToastCountdown(toast.itemId);
    }
  }
}

function handleVisibilityChange() {
  if (document.visibilityState !== "visible") return;
  countdown.syncActive();
  for (const toast of [...toasts.value]) {
    if (!isToastPaused(toast) && !countdown.hasActive(toast.itemId)) {
      resumeToastCountdown(toast.itemId);
    }
  }
}

function openLightbox(itemId) {
  const toast = findToast(itemId);
  if (!toast || toast.loadError) return;
  toast.isHovered = false;
  lightboxToastId.value = itemId;
  pauseToastCountdown(itemId);
}

function closeLightbox() {
  const id = lightboxToastId.value;
  lightboxToastId.value = null;
  if (id !== null) {
    resumeToastCountdown(id);
  }
}

function jumpToStockCard(itemId) {
  window.dispatchEvent(
    new CustomEvent("manowzab:jump-to-item", {
      detail: { itemId },
    })
  );
}

function toggleFlagPicker(itemId) {
  const toast = findToast(itemId);
  if (!toast) return;
  toast.isFlagOpen = !toast.isFlagOpen;
  if (toast.isFlagOpen) {
    pauseToastCountdown(itemId);
  } else {
    resumeToastCountdown(itemId);
  }
}

async function toggleToastFlagReason(itemId, code) {
  const toast = findToast(itemId);
  if (!toast || toast.isSavingFlag) return;
  const set = new Set(toast.flagReasons || []);
  if (set.has(code)) set.delete(code);
  else set.add(code);
  const nextReasons = Array.from(set);

  toast.isSavingFlag = true;
  try {
    const res = await saveCaptureFeedback(systemStore.currentVideoId, itemId, {
      reasons: nextReasons,
      imageUrl: toast.displayUrl,
      source: "web_toast",
    });
    if (res.ok) {
      toast.flagReasons = res.cleared ? [] : nextReasons;
      toast.flagNote = res.cleared ? "ล้างการแจ้งแล้ว" : "✓ แจ้งแล้ว — เก็บเข้า Log จูน AI";
    } else {
      toast.flagNote = "บันทึกไม่สำเร็จ";
    }
  } finally {
    toast.isSavingFlag = false;
  }
}

async function copyImageToClipboard(itemId) {
  const toast = findToast(itemId);
  const url = toast?.displayUrl;
  if (!toast || !url || toast.isCopying) return;
  toast.isCopying = true;
  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof ClipboardItem !== "undefined"
    ) {
      const resp = await fetch(url, { mode: "cors" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const bmp = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bmp, 0, 0);
      bmp.close();
      const pngBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))),
          "image/png"
        );
      });
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlob }),
      ]);
      toast.copySuccess = true;
    } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      toast.copySuccess = true;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  } catch {
    try {
      await navigator.clipboard?.writeText(url);
      toast.copySuccess = true;
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  } finally {
    toast.isCopying = false;
    if (findToast(itemId)) {
      clearCopyResetTimer(itemId);
      const timer = setTimeout(() => {
        copyResetTimers.delete(itemId);
        const active = findToast(itemId);
        if (active) active.copySuccess = false;
      }, 2000);
      copyResetTimers.set(itemId, timer);
    }
  }
}

async function downloadToastImage(itemId) {
  const toast = findToast(itemId);
  const url = toast?.displayUrl;
  if (!toast || !url || toast.isDownloading) return;
  toast.isDownloading = true;
  try {
    const res = await downloadProductImageAsJpg(url, {
      itemId: toast.itemId,
      isTryon: Boolean(toast.isTryon),
      sessionTitle: systemStore.liveTitle || "",
    });
    if (res.ok) {
      toast.downloadSuccess = true;
      setTimeout(() => {
        const active = findToast(itemId);
        if (active) active.downloadSuccess = false;
      }, 2000);
    }
  } finally {
    toast.isDownloading = false;
  }
}

function handleKeydown(e) {
  if (e.key === "Escape" && lightboxToastId.value !== null) {
    e.stopImmediatePropagation();
    e.preventDefault();
    closeLightbox();
  }
}

function handlePreviewEvent(e) {
  const detail = e?.detail;
  if (!detail) return;
  showPhotoToast({
    itemId: detail.itemId,
    displayUrl: detail.imageUrl || detail.displayUrl,
    isUpdated: Boolean(detail.isUpdated),
  });
}

// Watch active stock changes with strict hydration guard (zero false toasts on page load / stream switch)
watch(
  [
    () => stockStore.stockData,
    () => stockStore.loadedVideoId,
    () => systemStore.currentVideoId,
  ],
  ([nextStock, loadedVid, activeVid]) => {
    const cleanActive = typeof activeVid === "string" ? activeVid.trim() : "";

    if (!cleanActive || cleanActive === "demo") {
      if (lastVideoId || toasts.value.length > 0) {
        lastVideoId = "";
        hydratedVideoId = "";
        seenImageMap = new Map();
        dismissAllToasts();
      }
      return;
    }

    if (cleanActive !== lastVideoId) {
      lastVideoId = cleanActive;
      hydratedVideoId = "";
      seenImageMap = new Map();
      dismissAllToasts();
    }

    if (loadedVid !== cleanActive) {
      return;
    }

    if (hydratedVideoId !== cleanActive) {
      seenImageMap = buildProductImageMap(nextStock);
      hydratedVideoId = cleanActive;
      return;
    }

    const { events, nextImageMap } = detectNewProductImages(seenImageMap, nextStock);
    seenImageMap = nextImageMap;

    if (events.length > 0) {
      // Show up to MAX_VISIBLE_TOASTS newest events (oldest-first so newest lands on top)
      const batch = events.slice(0, MAX_VISIBLE_TOASTS).reverse();
      batch.forEach((ev) => showPhotoToast(ev));
    }
  },
  { immediate: true }
);

onMounted(() => {
  window.addEventListener("keydown", handleKeydown, true);
  window.addEventListener("manowzab:preview-photo-toast", handlePreviewEvent);
  window.addEventListener("blur", clearStaleHoverStates);
  document.addEventListener("mouseleave", clearStaleHoverStates);
  document.addEventListener("visibilitychange", handleVisibilityChange);
});

onUnmounted(() => {
  dismissAllToasts();
  window.removeEventListener("keydown", handleKeydown, true);
  window.removeEventListener("manowzab:preview-photo-toast", handlePreviewEvent);
  window.removeEventListener("blur", clearStaleHoverStates);
  document.removeEventListener("mouseleave", clearStaleHoverStates);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
});
</script>

<style scoped>
/* Bottom-left Toast Stack Container */
.product-photo-toast-stack {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 860;
  display: flex;
  flex-direction: column-reverse;
  gap: 10px;
  width: 392px;
  max-width: calc(100vw - 40px);
  pointer-events: none;
}

.product-photo-toast {
  pointer-events: auto;
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  background: linear-gradient(
    145deg,
    rgba(17, 24, 39, 0.97) 0%,
    rgba(10, 14, 26, 0.98) 100%
  );
  border: 1px solid rgba(251, 191, 36, 0.42);
  border-left: 4px solid #10b981;
  box-shadow:
    0 16px 38px rgba(0, 0, 0, 0.65),
    0 0 0 1px rgba(255, 255, 255, 0.05),
    inset 0 1px 0 rgba(254, 240, 138, 0.12);
  color: #f8fafc;
  user-select: none;
  will-change: transform, opacity;
}

.product-photo-toast.is-updated {
  border-left-color: #fbbf24;
}

.product-photo-toast.is-paused {
  border-color: rgba(254, 240, 138, 0.78);
  border-left-color: #fde047;
}

.photo-toast-body {
  display: flex;
  align-items: stretch;
  gap: 13px;
  padding: 10px 12px 10px 10px;
}

/* Left: Large, Crystal-Clear 3:4 Thumbnail (120x160) */
.photo-toast-thumb {
  position: relative;
  width: 120px;
  height: 160px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  background: #070a12;
  border: 1.5px solid rgba(251, 191, 36, 0.48);
  cursor: zoom-in;
}

.photo-toast-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.photo-toast-thumb:hover .photo-toast-img {
  transform: scale(1.04) translateZ(0);
}

.photo-toast-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  color: #94a3b8;
  font-size: 0.76rem;
}

/* One-shot GPU golden sheen (finite 1 iteration — 60fps safe) */
.photo-toast-sheen {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    112deg,
    transparent 20%,
    rgba(254, 240, 138, 0.24) 48%,
    transparent 76%
  );
  transform: translate3d(-120%, 0, 0);
  animation: photoToastSheen 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.12s 1 forwards;
}

@keyframes photoToastSheen {
  from {
    transform: translate3d(-120%, 0, 0);
    opacity: 0.9;
  }
  to {
    transform: translate3d(130%, 0, 0);
    opacity: 0;
  }
}

.photo-toast-zoom-badge {
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: rgba(9, 13, 24, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.55);
  color: #fef08a;
  font-size: 0.74rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.85;
  transition: opacity 0.16s ease, transform 0.16s ease;
  pointer-events: none;
}

.photo-toast-thumb:hover .photo-toast-zoom-badge {
  opacity: 1;
  transform: scale(1.08) translateZ(0);
}

/* Right: Toast Details Column */
.photo-toast-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 2px 0;
}

.photo-toast-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.photo-toast-title-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.photo-toast-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #10b981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.85);
  flex-shrink: 0;
}

.photo-toast-dot.updated {
  background: #fbbf24;
  box-shadow: 0 0 8px rgba(251, 191, 36, 0.85);
}

.photo-toast-badge {
  font-size: 0.8rem;
  font-weight: 700;
  color: #cbd5e1;
  white-space: nowrap;
}

.photo-toast-item-num {
  font-size: 1.06rem;
  font-weight: 800;
  color: #fde047;
  line-height: 1;
}

.photo-toast-header-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.photo-toast-countdown {
  font-size: 0.76rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #94a3b8;
  min-width: 26px;
  text-align: right;
}

.product-photo-toast.is-paused .photo-toast-countdown {
  color: #fde047;
}

.photo-toast-close {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(30, 41, 59, 0.78);
  color: #cbd5e1;
  font-size: 0.78rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.photo-toast-close:hover {
  background: rgba(239, 68, 68, 0.3);
  border-color: rgba(248, 113, 113, 0.65);
  color: #ffffff;
  transform: scale(1.06) translateZ(0);
}

/* Price & Details */
.photo-toast-specs {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.photo-toast-price {
  font-size: 1.12rem;
  font-weight: 800;
  color: #fbbf24;
  line-height: 1.1;
  letter-spacing: -0.01em;
}

.photo-toast-details {
  font-size: 0.86rem;
  font-weight: 600;
  color: #e2e8f0;
  line-height: 1.32;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.photo-toast-details.muted {
  color: #94a3b8;
  font-weight: 500;
  font-size: 0.8rem;
}

/* Live Owner Row */
.photo-toast-owner-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.photo-toast-owner-icon {
  font-size: 0.76rem;
  flex-shrink: 0;
}

.photo-toast-owner-icon.sold {
  color: #34d399;
}

.photo-toast-owner-icon.vacant {
  color: #fbbf24;
}

.photo-toast-owner {
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.photo-toast-owner.sold {
  color: #a7f3d0;
}

.photo-toast-owner.vacant {
  color: #94a3b8;
}

/* Action Buttons */
.photo-toast-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.photo-toast-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(30, 41, 59, 0.86);
  color: #e2e8f0;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition:
    transform 0.15s ease,
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.photo-toast-btn.icon-only {
  width: 30px;
  padding: 0;
  flex-shrink: 0;
}

.photo-toast-btn:hover {
  background: rgba(51, 65, 85, 0.96);
  border-color: rgba(251, 191, 36, 0.58);
  color: #ffffff;
  transform: translateY(-1px) translateZ(0);
}

.photo-toast-btn.primary {
  background: rgba(180, 83, 9, 0.38);
  border-color: rgba(251, 191, 36, 0.62);
  color: #fef08a;
}

.photo-toast-btn.primary:hover {
  background: rgba(217, 119, 6, 0.58);
  color: #ffffff;
}

.photo-toast-btn.success {
  background: rgba(16, 185, 129, 0.28);
  border-color: rgba(52, 211, 153, 0.72);
  color: #6ee7b7;
}

.photo-toast-btn.flagged {
  background: rgba(153, 27, 27, 0.48);
  border-color: rgba(248, 113, 113, 0.78);
  color: #fecaca;
}

.photo-toast-flag-tray {
  padding: 7px 10px 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(2, 6, 23, 0.75);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.photo-toast-flag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.photo-toast-flag-chip {
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.26);
  background: rgba(15, 23, 42, 0.92);
  color: #cbd5e1;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}

.photo-toast-flag-chip:hover {
  border-color: rgba(248, 113, 113, 0.65);
  color: #ffffff;
}

.photo-toast-flag-chip.selected {
  background: rgba(220, 38, 38, 0.34);
  border-color: #f87171;
  color: #fee2e2;
}

.photo-toast-flag-note {
  font-size: 0.71rem;
  color: #6ee7b7;
  font-weight: 600;
}

/* Bottom GPU-only Countdown Bar */
.photo-toast-progress-track {
  width: 100%;
  height: 3.5px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.photo-toast-progress-fill {
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, #f59e0b 0%, #fde047 65%, #fbbf24 100%);
  transform-origin: left center;
  will-change: transform;
  animation: photoToastBar var(--toast-duration, 12000ms) linear 1 forwards;
}

.product-photo-toast.is-paused .photo-toast-progress-fill {
  animation-play-state: paused;
}

@keyframes photoToastBar {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

/* Toast Slide-in / Slide-out GPU Transitions */
.photo-toast-slide-enter-active {
  transition:
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.26s ease-out;
}

.photo-toast-slide-leave-active {
  transition:
    transform 0.22s cubic-bezier(0.4, 0, 1, 1),
    opacity 0.2s ease-in;
}

.photo-toast-slide-move {
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}

.photo-toast-slide-enter-from {
  opacity: 0;
  transform: translate3d(-36px, 0, 0) scale(0.96);
}

.photo-toast-slide-leave-to {
  opacity: 0;
  transform: translate3d(-32px, 0, 0) scale(0.96);
}

/* Fullscreen Lightbox */
.photo-toast-lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 12000;
  background: rgba(4, 7, 15, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.photo-toast-lightbox-content {
  position: relative;
  max-width: min(92vw, 540px);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.photo-toast-lightbox-close {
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

.photo-toast-lightbox-img {
  max-width: 100%;
  max-height: 78vh;
  border-radius: 14px;
  border: 1.5px solid rgba(251, 191, 36, 0.55);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
  display: block;
}

.photo-toast-lightbox-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid rgba(148, 163, 184, 0.25);
}

.photo-toast-lightbox-caption {
  color: #fde047;
  font-weight: 700;
  font-size: 0.92rem;
}

.photo-toast-lightbox-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.photo-toast-lb-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(30, 41, 59, 0.85);
  color: #e2e8f0;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.photo-toast-lb-btn.primary {
  background: rgba(180, 83, 9, 0.42);
  border-color: rgba(251, 191, 36, 0.65);
  color: #fef08a;
}

/* Mobile Readable Layout */
@media (max-width: 768px) {
  .product-photo-toast-stack {
    left: 10px;
    right: 10px;
    bottom: 10px;
    width: auto;
    max-width: 100%;
  }

  .photo-toast-body {
    gap: 10px;
    padding: 8px 10px 8px 8px;
  }

  .photo-toast-thumb {
    width: 96px;
    height: 128px;
  }

  .photo-toast-price {
    font-size: 1rem;
  }

  .photo-toast-details {
    font-size: 0.8rem;
  }

  .photo-toast-btn {
    height: 28px;
    padding: 0 8px;
    font-size: 0.74rem;
  }

  .photo-toast-btn.icon-only {
    width: 28px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .photo-toast-slide-enter-active,
  .photo-toast-slide-leave-active,
  .photo-toast-slide-move,
  .photo-toast-img {
    transition-duration: 0.01ms;
  }

  .photo-toast-sheen {
    display: none;
  }
}
</style>
