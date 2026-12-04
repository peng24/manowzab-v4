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
        <a
          class="photo-action-btn"
          :href="activeUrl"
          target="_blank"
          rel="noopener noreferrer"
          :download="`manowzab_${itemId}.webp`"
          title="เปิด / บันทึกรูปภาพ"
        >
          <i class="fa-solid fa-download"></i> บันทึก
        </a>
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
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { getSafeProductImageUrl } from "../utils/productImageUtils";

const props = defineProps({
  itemId: { type: [Number, String], required: true },
  imageUrl: { type: String, default: "" },
  tryonImageUrl: { type: String, default: "" },
});

const mainUrl = computed(() => getSafeProductImageUrl(props.imageUrl));
const tryonUrl = computed(() => getSafeProductImageUrl(props.tryonImageUrl));
const activeTab = ref("main");
const loadError = ref(false);
const showLightbox = ref(false);
const isCopying = ref(false);
const copyLabel = ref("คัดลอกรูป");
let copyResetTimer = null;

const activeUrl = computed(() => {
  if (activeTab.value === "tryon" && tryonUrl.value) return tryonUrl.value;
  return mainUrl.value || tryonUrl.value || "";
});

watch(
  () => [props.itemId, props.imageUrl, props.tryonImageUrl],
  () => {
    loadError.value = false;
    activeTab.value = mainUrl.value ? "main" : "tryon";
    showLightbox.value = false;
  }
);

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

onMounted(() => {
  window.addEventListener("keydown", handleLightboxKeydown, true);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleLightboxKeydown, true);
  if (copyResetTimer) clearTimeout(copyResetTimer);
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
