<template>
  <Transition name="update-bar-reveal">
    <div
      v-if="appUpdate.isBannerVisible.value"
      class="pwa-update-bar"
      :class="{
        'is-live': isLiveConnected,
        'is-updating': appUpdate.isUpdating.value,
      }"
      role="status"
      aria-live="polite"
    >
      <div class="pwa-update-main">
        <span class="pwa-update-icon" aria-hidden="true">
          <i class="fa-solid fa-cloud-arrow-down"></i>
        </span>

        <div class="pwa-update-text">
          <span class="pwa-update-title">{{ copy.title }}</span>
          <span class="pwa-update-version">{{ copy.versionTag }}</span>
          <span
            v-if="copy.summary"
            class="pwa-update-summary"
            :title="copy.summary"
          >
            {{ copy.summary }}
          </span>
          <span
            v-if="copy.liveNotice"
            class="pwa-update-live-chip"
            title="กำลังเชื่อมต่อไลฟ์สดอยู่ สามารถกด ไว้ทีหลัง เพื่อย่อเก็บไปที่แถบด้านบนแล้วค่อยอัปเดตหลังจบไลฟ์ได้"
          >
            <i class="fa-solid fa-tower-broadcast"></i>
            <span>{{ copy.liveNotice }}</span>
          </span>
        </div>
      </div>

      <div class="pwa-update-actions">
        <button
          type="button"
          class="pwa-btn-refresh"
          :disabled="appUpdate.isUpdating.value"
          @click="handleUpdate"
        >
          <i class="fa-solid fa-rotate"></i>
          <span>{{ copy.buttonLabel }}</span>
        </button>

        <button
          type="button"
          class="pwa-btn-later"
          :disabled="appUpdate.isUpdating.value"
          :title="
            hasHeaderPill
              ? 'ซ่อนแถบนี้และย่อเก็บเป็นป้ายอัปเดตข้างเลขเวอร์ชันด้านบน'
              : 'ซ่อนการแจ้งเตือนนี้ไว้ก่อน'
          "
          @click="handleMinimize"
        >
          <span>ไว้ทีหลัง</span>
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from "vue";
import { useAppUpdate } from "../composables/useAppUpdate";
import { useSystemStore } from "../stores/system";
import { formatUpdateBannerCopy } from "../utils/pwaUpdateUtils";

const props = defineProps({
  hasHeaderPill: {
    type: Boolean,
    default: true,
  },
});

const appUpdate = useAppUpdate();
const systemStore = useSystemStore();

const isLiveConnected = computed(() => Boolean(systemStore.isConnected));

const copy = computed(() =>
  formatUpdateBannerCopy({
    currentVersion: appUpdate.currentVersion,
    remoteMeta: appUpdate.remoteMeta.value,
    isConnected: isLiveConnected.value,
    isUpdating: appUpdate.isUpdating.value,
  }),
);

async function handleUpdate() {
  await appUpdate.applyUpdate({ requireConfirmIfLive: true });
}

function handleMinimize() {
  appUpdate.minimizeUpdate();
}
</script>

<style scoped>
/* Docked slim update bar in normal flex flow (zero overlap with search bar, stock grid, chat, or photo toasts) */
.pwa-update-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  padding: 7px 14px;
  flex-shrink: 0;
  background: linear-gradient(90deg, #0b2420 0%, #0f1f2b 52%, #0c1724 100%);
  border-bottom: 1px solid rgba(16, 185, 129, 0.35);
  color: #ecfdf5;
  font-family: "Kanit", sans-serif;
  position: relative;
  z-index: 95;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
}

.pwa-update-bar.is-live {
  background: linear-gradient(90deg, #1d1a0d 0%, #142029 55%, #0c1724 100%);
  border-bottom-color: rgba(245, 158, 11, 0.42);
}

.pwa-update-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;
}

.pwa-update-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.38);
  color: #34d399;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.pwa-update-bar.is-live .pwa-update-icon {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(245, 158, 11, 0.4);
  color: #fbbf24;
}

.pwa-update-text {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
  font-size: 0.88rem;
  line-height: 1.3;
}

.pwa-update-title {
  font-weight: 600;
  color: #f8fafc;
  white-space: nowrap;
}

.pwa-update-version {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.18);
  border: 1px solid rgba(52, 211, 153, 0.38);
  color: #6ee7b7;
  font-family: "JetBrains Mono", "Consolas", monospace;
  font-size: 0.76rem;
  font-weight: 600;
  white-space: nowrap;
}

.pwa-update-summary {
  color: #cbd5e1;
  font-size: 0.82rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 42vw;
}

.pwa-update-live-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(251, 191, 36, 0.42);
  color: #fde68a;
  font-size: 0.76rem;
  font-weight: 500;
  white-space: nowrap;
}

.pwa-update-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.pwa-btn-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #10b981;
  color: #052e16;
  border: 1px solid rgba(110, 231, 183, 0.5);
  padding: 5px 13px;
  border-radius: 7px;
  cursor: pointer;
  font-family: "Kanit", sans-serif;
  font-weight: 600;
  font-size: 0.84rem;
  white-space: nowrap;
  transition: background-color 0.18s ease, transform 0.15s ease, opacity 0.18s ease;
}

.pwa-btn-refresh:hover:not(:disabled) {
  background: #34d399;
  transform: translateY(-1px);
}

.pwa-btn-refresh:active:not(:disabled) {
  transform: translateY(0);
}

.pwa-btn-refresh:disabled {
  opacity: 0.65;
  cursor: wait;
}

.pwa-btn-later {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
  border: 1px solid rgba(148, 163, 184, 0.25);
  padding: 5px 10px;
  border-radius: 7px;
  cursor: pointer;
  font-family: "Kanit", sans-serif;
  font-weight: 500;
  font-size: 0.8rem;
  white-space: nowrap;
  transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.pwa-btn-later:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
  border-color: rgba(203, 213, 225, 0.45);
}

.pwa-btn-later:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Finite GPU-only reveal transition (60fps / 165Hz safe) */
.update-bar-reveal-enter-active,
.update-bar-reveal-leave-active {
  transition: opacity 0.2s ease-out, transform 0.2s ease-out;
}

.update-bar-reveal-enter-from,
.update-bar-reveal-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 1120px) {
  .pwa-update-summary {
    display: none;
  }
}

@media (max-width: 680px) {
  .pwa-update-bar {
    flex-wrap: wrap;
    padding: 8px 10px;
    gap: 8px;
  }

  .pwa-update-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .pwa-update-live-chip {
    font-size: 0.72rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .update-bar-reveal-enter-active,
  .update-bar-reveal-leave-active,
  .pwa-btn-refresh,
  .pwa-btn-later {
    transition: none;
  }
}
</style>
