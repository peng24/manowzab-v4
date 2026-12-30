<template>
  <Teleport to="body">
    <Transition name="tts-quota-fade">
      <div v-if="isOpen" class="tts-quota-overlay" @click.self="close">
        <div class="tts-quota-modal" role="dialog" aria-modal="true" aria-label="โควตา API และเสียงอ่าน">
          <!-- Header -->
          <div class="tts-quota-header">
            <div class="tts-quota-title-row">
              <div class="tts-quota-title-group">
                <div class="tts-header-icon">
                  <i class="fa-solid fa-gauge-high"></i>
                </div>
                <div>
                  <div class="tts-quota-title">
                    <span>โควตา API &amp; เสียงอ่าน</span>
                    <span class="tts-month-pill">{{ activeTab === 'youtube' ? thaiDateLabel : thaiMonthLabel }}</span>
                  </div>
                  <p class="tts-quota-subtitle">
                    ซิงค์รวมทุกเครื่อง • รีเซ็ตอัตโนมัติตามเวลา Google Cloud (Pacific Time)
                  </p>
                </div>
              </div>
              <button type="button" class="tts-quota-close" @click="close" title="ปิด (Esc)">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <!-- Segmented View Tabs -->
            <div v-if="systemStore.googleCloudTtsEnabled" class="quota-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'all'"
                :class="['quota-tab', { active: activeTab === 'all' }]"
                @click="activeTab = 'all'"
              >
                <i class="fa-solid fa-layer-group"></i>
                <span>ภาพรวม</span>
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'youtube'"
                :class="['quota-tab', { active: activeTab === 'youtube' }]"
                @click="activeTab = 'youtube'"
              >
                <i class="fa-brands fa-youtube yt-icon"></i>
                <span>YouTube</span>
                <span :class="['tab-pct', `level-${yt.level}`]">{{ Math.round(yt.percent) }}%</span>
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="activeTab === 'tts'"
                :class="['quota-tab', { active: activeTab === 'tts' }]"
                @click="activeTab = 'tts'"
              >
                <i class="fa-solid fa-volume-high tts-icon"></i>
                <span>เสียง TTS</span>
                <span :class="['tab-pct', `level-${ttsOverallLevel}`]">{{ Math.round(activeTtsPercent) }}%</span>
              </button>
            </div>
          </div>

          <div class="tts-quota-body">
            <!-- Dual KPI Overview Strip (shown on Overview tab when Cloud TTS is enabled) -->
            <div v-if="activeTab === 'all' && systemStore.googleCloudTtsEnabled" class="quota-overview-grid">
              <button
                type="button"
                class="overview-kpi-card"
                :class="`level-${yt.level}`"
                @click="activeTab = 'youtube'"
              >
                <div class="kpi-top">
                  <span class="kpi-label"><i class="fa-brands fa-youtube yt-icon"></i> YouTube รายวัน</span>
                  <span class="kpi-pct">{{ yt.percent }}%</span>
                </div>
                <div class="kpi-bar">
                  <div class="kpi-bar-fill yt" :style="{ width: `${Math.min(100, yt.percent)}%` }"></div>
                </div>
                <div class="kpi-meta">
                  <span>{{ formatCompactChars(yt.used) }} / 10k</span>
                  <span class="kpi-est">{{ ytEstimatedLabel }}</span>
                </div>
              </button>

              <button
                type="button"
                class="overview-kpi-card"
                :class="`level-${ttsOverallLevel}`"
                @click="activeTab = 'tts'"
              >
                <div class="kpi-top">
                  <span class="kpi-label"><i class="fa-solid fa-volume-high tts-icon"></i> TTS รายเดือน</span>
                  <span class="kpi-pct">{{ activeTtsPercent }}%</span>
                </div>
                <div class="kpi-bar">
                  <div class="kpi-bar-fill tts" :style="{ width: `${Math.min(100, activeTtsPercent)}%` }"></div>
                </div>
                <div class="kpi-meta">
                  <span>{{ formatCompactChars(activeTtsStatus.used) }} / {{ formatCompactChars(activeTtsStatus.monthlyLimit) }}</span>
                  <span class="kpi-est">{{ ttsShortModeLabel }}</span>
                </div>
              </button>
            </div>

            <!-- ==================== SECTION 1: YOUTUBE DATA API V3 ==================== -->
            <section v-if="showYoutubeSection" class="quota-section">
              <div class="section-heading">
                <div class="section-heading-left">
                  <span class="section-icon yt"><i class="fa-brands fa-youtube"></i></span>
                  <div>
                    <div class="section-title">YouTube Data API v3 <span class="project-chip">MyChatApp</span></div>
                    <div class="section-sub">รีเซ็ตทุกวัน: <strong>{{ nextYtResetLabel }}</strong></div>
                  </div>
                </div>
                <span class="est-live-pill" :class="`level-${yt.level}`" title="ประมาณเวลาไลฟ์ที่เหลือจากระยะดึงแชท 6–8 วิ">
                  <i class="fa-regular fa-clock"></i> ไลฟ์ได้ {{ ytEstimatedLabel }}
                </span>
              </div>

              <div class="tts-tier-card yt-card" :class="`level-${yt.level}`">
                <div class="tier-top">
                  <div>
                    <div class="tier-name">
                      <span class="tier-badge yt">1 โปรเจกต์</span>
                      <span>โควตาฟรีประจำวัน ({{ thaiDateLabel }})</span>
                    </div>
                    <div class="tier-sub">ระยะดึงแชทอัตโนมัติ 6–8 วิ • เครื่องรองอ่านผ่าน Firebase ฟรี (0 units)</div>
                  </div>
                  <div class="tier-percent">{{ yt.percent }}%</div>
                </div>

                <div class="tier-bar-wrap">
                  <div class="tier-bar-fill yt-fill" :style="{ width: `${Math.min(100, yt.percent)}%` }"></div>
                  <div class="tier-threshold-mark" style="left: 90%;" title="จุดเตือน 90% (9,000 units)"></div>
                </div>

                <div class="tier-numbers">
                  <span>ใช้แล้ว <strong>{{ yt.used.toLocaleString() }}</strong> / {{ yt.dailyLimit.toLocaleString() }} units</span>
                  <span>คงเหลือ <strong>{{ yt.remaining.toLocaleString() }}</strong> units</span>
                </div>

                <div class="yt-breakdown-row">
                  <span class="yt-chip" title="liveChatMessages.list = 5 units/ครั้ง">
                    <i class="fa-solid fa-comments"></i> แชทสด <b>{{ yt.liveChatCalls.toLocaleString() }}</b>
                  </span>
                  <span class="yt-chip" title="videos.list = 1 unit/ครั้ง">
                    <i class="fa-solid fa-eye"></i> คนดู/ไลฟ์ <b>{{ yt.videoCalls.toLocaleString() }}</b>
                  </span>
                  <span class="yt-chip" title="channels.list = 1 unit/ครั้ง">
                    <i class="fa-solid fa-bell"></i> ผู้ติดตาม <b>{{ yt.channelCalls.toLocaleString() }}</b>
                  </span>
                </div>
              </div>

              <!-- YouTube Calibration / Reset -->
              <div class="tts-calibration-box">
                <div class="calib-header">
                  <button type="button" class="calib-toggle-btn" @click="showYtCalibration = !showYtCalibration">
                    <i class="fa-solid fa-sliders"></i>
                    <span>ปรับตัวเลข YouTube ให้ตรงกับ Google Cloud</span>
                    <i :class="showYtCalibration ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
                  </button>
                  <button type="button" class="calib-reset-btn" @click="handleResetYoutube">
                    <i class="fa-solid fa-rotate-left"></i> รีเซ็ต 0
                  </button>
                </div>
                <div v-if="showYtCalibration" class="calib-inputs yt-calib">
                  <label>
                    <span>YouTube ใช้แล้ววันนี้ (units)</span>
                    <input v-model.number="editYtUsed" type="number" min="0" max="10000" step="100" />
                  </label>
                  <button type="button" class="calib-save-btn" @click="handleSaveYoutubeCalibration">
                    บันทึกค่า
                  </button>
                </div>
              </div>
            </section>

            <!-- ==================== SECTION 2: GOOGLE CLOUD TTS ==================== -->
            <section v-if="showTtsSection" class="quota-section">
              <div class="section-heading">
                <div class="section-heading-left">
                  <span class="section-icon tts"><i class="fa-solid fa-volume-high"></i></span>
                  <div>
                    <div class="section-title">โควตาเสียงอ่าน TTS <span class="project-chip gold">{{ thaiMonthLabel }}</span></div>
                    <div class="section-sub">รีเซ็ตทุกวันที่ 1: <strong>{{ nextTtsResetLabel }}</strong></div>
                  </div>
                </div>
              </div>

              <!-- Current Mode Summary -->
              <div class="tts-status-banner" :class="`level-${ttsOverallLevel}`">
                <i :class="ttsOverallLevel === 'danger' ? 'fa-solid fa-circle-exclamation' : ttsOverallLevel === 'warn' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-circle-check'"></i>
                <span>{{ statusHeadline }}</span>
              </div>

              <!-- Chirp 3: HD Card -->
              <div class="tts-tier-card" :class="[`level-${chirp3.level}`, { 'is-active-tier': isChirpActive }]">
                <div class="tier-top">
                  <div>
                    <div class="tier-name">
                      <span class="tier-badge chirp">A / C</span>
                      <span>Chirp 3: HD (Achernar &amp; Aoede)</span>
                      <span v-if="isChirpActive" class="tier-live-tag">กำลังใช้งาน</span>
                    </div>
                    <div class="tier-sub">สลับไป Standard-A อัตโนมัติเมื่อถึง 90% ({{ chirp3.autoSwitchThreshold.toLocaleString() }})</div>
                  </div>
                  <div class="tier-percent">{{ chirp3.percent }}%</div>
                </div>
                <div class="tier-bar-wrap">
                  <div class="tier-bar-fill" :style="{ width: `${Math.min(100, chirp3.percent)}%` }"></div>
                  <div class="tier-threshold-mark" style="left: 90%;" title="จุดสลับอัตโนมัติ 90%"></div>
                </div>
                <div class="tier-numbers">
                  <span>ใช้แล้ว <strong>{{ chirp3.used.toLocaleString() }}</strong> / {{ chirp3.monthlyLimit.toLocaleString() }}</span>
                  <span>เหลือก่อนสลับ <strong>{{ chirp3.remainingBeforeSwitch.toLocaleString() }}</strong></span>
                </div>
              </div>

              <!-- Standard-A Card -->
              <div class="tts-tier-card" :class="[`level-${standard.level}`, { 'is-active-tier': isStandardActive }]">
                <div class="tier-top">
                  <div>
                    <div class="tier-name">
                      <span class="tier-badge standard">S</span>
                      <span>Google Standard (สำรอง)</span>
                      <span v-if="isStandardActive" class="tier-live-tag">กำลังใช้งาน</span>
                    </div>
                    <div class="tier-sub">สลับไปเสียงในเครื่องอัตโนมัติเมื่อถึง 90% ({{ standard.autoSwitchThreshold.toLocaleString() }})</div>
                  </div>
                  <div class="tier-percent">{{ standard.percent }}%</div>
                </div>
                <div class="tier-bar-wrap">
                  <div class="tier-bar-fill" :style="{ width: `${Math.min(100, standard.percent)}%` }"></div>
                  <div class="tier-threshold-mark" style="left: 90%;" title="จุดสลับอัตโนมัติ 90%"></div>
                </div>
                <div class="tier-numbers">
                  <span>ใช้แล้ว <strong>{{ standard.used.toLocaleString() }}</strong> / {{ standard.monthlyLimit.toLocaleString() }}</span>
                  <span>เหลือก่อนสลับ <strong>{{ standard.remainingBeforeSwitch.toLocaleString() }}</strong></span>
                </div>
              </div>

              <!-- Auto-switch Toggle -->
              <label class="tts-autoswitch-row">
                <div>
                  <div class="autoswitch-title">สลับไปใช้อันอื่นอัตโนมัติเมื่อใกล้เต็ม (90%)</div>
                  <div class="autoswitch-desc">Chirp 3: HD ➔ Standard-A ➔ เสียงในเครื่อง (ฟรี)</div>
                </div>
                <input
                  type="checkbox"
                  class="tts-switch-input"
                  :checked="systemStore.ttsAutoSwitchEnabled"
                  @change="onToggleAutoSwitch($event.target.checked)"
                />
              </label>

              <!-- TTS Calibration / Reset -->
              <div class="tts-calibration-box">
                <div class="calib-header">
                  <button type="button" class="calib-toggle-btn" @click="showCalibration = !showCalibration">
                    <i class="fa-solid fa-sliders"></i>
                    <span>ปรับตัวเลข TTS ให้ตรงกับ Google Cloud</span>
                    <i :class="showCalibration ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'"></i>
                  </button>
                  <button type="button" class="calib-reset-btn" @click="handleResetTts">
                    <i class="fa-solid fa-rotate-left"></i> รีเซ็ต 0
                  </button>
                </div>
                <div v-if="showCalibration" class="calib-inputs">
                  <label>
                    <span>Chirp 3: HD ใช้แล้ว</span>
                    <input v-model.number="editChirp3" type="number" min="0" step="1000" />
                  </label>
                  <label>
                    <span>Standard ใช้แล้ว</span>
                    <input v-model.number="editStandard" type="number" min="0" step="1000" />
                  </label>
                  <button type="button" class="calib-save-btn" @click="handleSaveCalibration">
                    บันทึกค่า
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import Swal from "sweetalert2";
import { useSystemStore } from "../stores/system";
import { getNextTtsResetLabel, formatThaiQuotaMonth, formatCompactChars } from "../utils/ttsQuota";
import {
  getNextYoutubeResetLabel,
  formatThaiQuotaDate,
  formatEstimatedLiveTime,
} from "../utils/youtubeQuota";

const systemStore = useSystemStore();
const isOpen = ref(false);
const activeTab = ref("all");
const showCalibration = ref(false);
const showYtCalibration = ref(false);
const editChirp3 = ref(0);
const editStandard = ref(0);
const editYtUsed = ref(0);

const thaiMonthLabel = computed(() => formatThaiQuotaMonth(systemStore.ttsUsage.month));
const nextTtsResetLabel = computed(() => {
  void systemStore.ttsUsage.month;
  return getNextTtsResetLabel();
});

const yt = computed(() => systemStore.youtubeQuotaStatus);
const thaiDateLabel = computed(() => formatThaiQuotaDate(systemStore.youtubeUsage.date));
const nextYtResetLabel = computed(() => {
  void systemStore.youtubeUsage.date;
  return getNextYoutubeResetLabel();
});
const ytEstimatedLabel = computed(() => formatEstimatedLiveTime(yt.value.estimatedMinutesLeft));

const chirp3 = computed(() => systemStore.chirp3QuotaStatus);
const standard = computed(() => systemStore.standardQuotaStatus);
const isChirpActive = computed(() => systemStore.ttsVoiceMode === "achernar" || systemStore.ttsVoiceMode === "chirp3");
const isStandardActive = computed(() => systemStore.ttsVoiceMode === "standard");

const activeTtsStatus = computed(() => systemStore.activeQuotaStatus || chirp3.value);
const activeTtsPercent = computed(() => activeTtsStatus.value.percent);
const ttsShortModeLabel = computed(() => {
  if (systemStore.ttsVoiceMode === "native") return "เสียงเครื่องฟรี";
  if (systemStore.ttsVoiceMode === "standard") return "Standard-A";
  return "Chirp 3: HD";
});

const ttsOverallLevel = computed(() => {
  if (chirp3.value.isNearLimit || standard.value.isNearLimit) return "danger";
  if (chirp3.value.isWarning || standard.value.isWarning) return "warn";
  return "ok";
});

const showYoutubeSection = computed(() => {
  if (!systemStore.googleCloudTtsEnabled) return true;
  return activeTab.value === "all" || activeTab.value === "youtube";
});

const showTtsSection = computed(() => {
  if (!systemStore.googleCloudTtsEnabled) return false;
  return activeTab.value === "all" || activeTab.value === "tts";
});

const statusHeadline = computed(() => {
  const mode = systemStore.ttsVoiceMode;
  if (mode === "native") {
    return standard.value.isNearLimit
      ? "โควตา Google Cloud ใกล้เต็มแล้ว — กำลังใช้เสียงในเครื่อง (ฟรีไม่จำกัด)"
      : "กำลังใช้เสียงในเครื่อง (ไม่ใช้โควตา Google Cloud)";
  }
  if (mode === "standard") {
    if (standard.value.isNearLimit) {
      return "คำเตือน: โควตา Standard-A ใกล้เต็ม (>= 90%) — แนะนำสลับเป็นเสียงในเครื่อง";
    }
    return chirp3.value.isNearLimit
      ? "โควตา Chirp 3: HD ใกล้เต็ม (>= 90%) — สลับมาใช้ Standard-A แล้ว"
      : "กำลังใช้ Google Cloud Standard (th-TH-Standard-A)";
  }
  const voiceLabel = mode === "achernar" ? "Achernar" : "Aoede";
  if (chirp3.value.isNearLimit) {
    return `คำเตือน: โควตา Chirp 3: HD (${voiceLabel}) ใกล้เต็ม (>= 90%)`;
  }
  if (chirp3.value.isWarning) {
    return `ใกล้ถึงเกณฑ์เตือน — กำลังใช้ Chirp 3: HD (${voiceLabel})`;
  }
  return `ปกติ — กำลังใช้ Chirp 3: HD (${voiceLabel})`;
});

function open(initialTab = "all") {
  systemStore.ensureCurrentQuotaMonth?.();
  systemStore.ensureCurrentYoutubeQuotaDate?.();
  editChirp3.value = systemStore.ttsUsage.chirp3;
  editStandard.value = systemStore.ttsUsage.standard;
  editYtUsed.value = systemStore.youtubeUsage.used;
  showCalibration.value = false;
  showYtCalibration.value = false;
  activeTab.value = systemStore.googleCloudTtsEnabled ? initialTab : "youtube";
  isOpen.value = true;
}

function close() {
  isOpen.value = false;
}

function onToggleAutoSwitch(checked) {
  systemStore.setTtsAutoSwitchEnabled(checked);
}

async function handleSaveCalibration() {
  await systemStore.setTtsUsageCalibration({
    chirp3: editChirp3.value,
    standard: editStandard.value,
  });
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: "อัปเดตตัวนับโควตา TTS แล้ว",
    showConfirmButton: false,
    timer: 1800,
  });
}

async function handleResetTts() {
  await systemStore.resetTtsUsageMonth();
  editChirp3.value = 0;
  editStandard.value = 0;
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "info",
    title: "รีเซ็ตตัวนับโควตา TTS เดือนนี้เป็น 0 แล้ว",
    showConfirmButton: false,
    timer: 1800,
  });
}

async function handleSaveYoutubeCalibration() {
  await systemStore.setYoutubeUsageCalibration(editYtUsed.value);
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: "อัปเดตตัวนับโควตา YouTube แล้ว",
    showConfirmButton: false,
    timer: 1800,
  });
}

async function handleResetYoutube() {
  await systemStore.resetYoutubeUsageDay();
  editYtUsed.value = 0;
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "info",
    title: "รีเซ็ตตัวนับโควตา YouTube วันนี้เป็น 0 แล้ว",
    showConfirmButton: false,
    timer: 1800,
  });
}

function onKeyDown(e) {
  if (e.key === "Escape" && isOpen.value) {
    close();
  }
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onUnmounted(() => window.removeEventListener("keydown", onKeyDown));

defineExpose({ open, close });
</script>

<style scoped>
.tts-quota-overlay {
  position: fixed;
  inset: 0;
  background: rgba(4, 7, 15, 0.86);
  z-index: 10050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.tts-quota-modal {
  width: 100%;
  max-width: 560px;
  max-height: 92vh;
  overflow-y: auto;
  background: linear-gradient(180deg, #111827 0%, #0b0f19 100%);
  border: 1px solid rgba(229, 184, 105, 0.24);
  border-radius: 18px;
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  color: #f8fafc;
  animation: modalPop 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalPop {
  0% { transform: scale(0.96); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.tts-quota-header {
  padding: 16px 20px 14px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.tts-quota-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.tts-quota-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tts-header-icon {
  width: 40px;
  height: 40px;
  border-radius: 11px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.32);
  color: #7dd3fc;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.tts-quota-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.05rem;
  font-weight: 700;
  color: #f8fafc;
  flex-wrap: wrap;
}

.tts-month-pill {
  font-size: 0.74rem;
  font-weight: 700;
  background: rgba(229, 184, 105, 0.14);
  color: #f3cf7a;
  border: 1px solid rgba(229, 184, 105, 0.35);
  border-radius: 999px;
  padding: 2px 9px;
}

.tts-quota-close {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.tts-quota-close:hover {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.35);
  color: #fecaca;
}

.tts-quota-subtitle {
  margin: 4px 0 0;
  font-size: 0.77rem;
  color: #94a3b8;
}

/* Segmented Tabs */
.quota-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 12px;
  padding: 4px;
  background: rgba(2, 6, 23, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 11px;
}

.quota-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #94a3b8;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.quota-tab:hover {
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.04);
}

.quota-tab.active {
  background: rgba(30, 41, 59, 0.92);
  border-color: rgba(229, 184, 105, 0.34);
  color: #f8fafc;
}

.yt-icon { color: #f87171; }
.tts-icon { color: #38bdf8; }

.tab-pct {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
}

.tab-pct.level-warn {
  background: rgba(245, 158, 11, 0.18);
  color: #fcd34d;
}

.tab-pct.level-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.tts-quota-body {
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Dual KPI Strip */
.quota-overview-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.overview-kpi-card {
  text-align: left;
  background: rgba(30, 41, 59, 0.62);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 13px;
  padding: 11px 13px;
  color: #f8fafc;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.overview-kpi-card:hover {
  border-color: rgba(229, 184, 105, 0.42);
  background: rgba(30, 41, 59, 0.85);
}

.overview-kpi-card.level-warn {
  border-color: rgba(245, 158, 11, 0.4);
}

.overview-kpi-card.level-danger {
  border-color: rgba(239, 68, 68, 0.5);
}

.kpi-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-bottom: 7px;
}

.kpi-label {
  font-size: 0.78rem;
  font-weight: 700;
  color: #cbd5e1;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.kpi-pct {
  font-family: var(--font-mono);
  font-weight: 800;
  font-size: 0.96rem;
  color: #6ee7b7;
}

.overview-kpi-card.level-warn .kpi-pct { color: #fcd34d; }
.overview-kpi-card.level-danger .kpi-pct { color: #fca5a5; }

.kpi-bar {
  height: 6px;
  background: rgba(2, 6, 23, 0.65);
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 7px;
}

.kpi-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}

.kpi-bar-fill.yt {
  background: linear-gradient(90deg, #fb7185, #f43f5e);
}

.kpi-bar-fill.tts {
  background: linear-gradient(90deg, #34d399, #38bdf8);
}

.overview-kpi-card.level-warn .kpi-bar-fill {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}

.overview-kpi-card.level-danger .kpi-bar-fill {
  background: linear-gradient(90deg, #ef4444, #f87171);
}

.kpi-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: #94a3b8;
  font-family: var(--font-mono);
}

.kpi-est {
  font-family: inherit;
  color: #e2e8f0;
  font-weight: 600;
}

/* Section Headers */
.quota-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.section-heading-left {
  display: flex;
  align-items: center;
  gap: 9px;
}

.section-icon {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  flex-shrink: 0;
}

.section-icon.yt {
  background: rgba(244, 63, 94, 0.14);
  border: 1px solid rgba(244, 63, 94, 0.35);
  color: #fb7185;
}

.section-icon.tts {
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #7dd3fc;
}

.section-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #f8fafc;
  display: flex;
  align-items: center;
  gap: 6px;
}

.project-chip {
  font-size: 0.69rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(244, 63, 94, 0.14);
  border: 1px solid rgba(244, 63, 94, 0.32);
  color: #fda4af;
}

.project-chip.gold {
  background: rgba(229, 184, 105, 0.14);
  border-color: rgba(229, 184, 105, 0.35);
  color: #f3cf7a;
}

.section-sub {
  font-size: 0.73rem;
  color: #94a3b8;
  margin-top: 1px;
}

.section-sub strong {
  color: #cbd5e1;
}

.est-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.32);
  color: #6ee7b7;
}

.est-live-pill.level-warn {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(245, 158, 11, 0.38);
  color: #fcd34d;
}

.est-live-pill.level-danger {
  background: rgba(239, 68, 68, 0.16);
  border-color: rgba(239, 68, 68, 0.38);
  color: #fca5a5;
}

/* Status Banner */
.tts-status-banner {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 13px;
  border-radius: 11px;
  font-size: 0.83rem;
  font-weight: 600;
}

.tts-status-banner.level-ok {
  background: rgba(16, 185, 129, 0.13);
  border: 1px solid rgba(16, 185, 129, 0.32);
  color: #6ee7b7;
}

.tts-status-banner.level-warn {
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.38);
  color: #fcd34d;
}

.tts-status-banner.level-danger {
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.38);
  color: #fca5a5;
}

/* Tier Cards */
.tts-tier-card {
  background: rgba(30, 41, 59, 0.56);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 13px;
  padding: 13px 15px;
  transition: border-color 0.2s ease;
}

.tts-tier-card.yt-card {
  border-color: rgba(244, 63, 94, 0.28);
  background: rgba(30, 41, 59, 0.7);
}

.tts-tier-card.is-active-tier {
  border-color: rgba(229, 184, 105, 0.38);
  background: rgba(30, 41, 59, 0.78);
}

.tier-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.tier-name {
  display: flex;
  align-items: center;
  gap: 7px;
  font-weight: 700;
  font-size: 0.89rem;
  flex-wrap: wrap;
}

.tier-badge {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  padding: 1px 7px;
  border-radius: 6px;
}

.tier-badge.yt {
  background: rgba(244, 63, 94, 0.2);
  color: #fda4af;
}

.tier-badge.chirp {
  background: rgba(56, 189, 248, 0.18);
  color: #7dd3fc;
}

.tier-badge.standard {
  background: rgba(148, 163, 184, 0.2);
  color: #e2e8f0;
}

.tier-live-tag {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(229, 184, 105, 0.16);
  color: #f3cf7a;
  border: 1px solid rgba(229, 184, 105, 0.35);
}

.tier-sub {
  font-size: 0.74rem;
  color: #94a3b8;
  margin-top: 3px;
}

.tier-percent {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  font-size: 1.04rem;
  color: #e2e8f0;
}

.tts-tier-card.level-warn .tier-percent { color: #fcd34d; }
.tts-tier-card.level-danger .tier-percent { color: #fca5a5; }

.tier-bar-wrap {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: rgba(2, 6, 23, 0.65);
  overflow: hidden;
  margin: 10px 0 8px;
}

.tier-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #34d399, #38bdf8);
  transition: width 0.25s ease;
}

.tier-bar-fill.yt-fill {
  background: linear-gradient(90deg, #38bdf8, #818cf8);
}

.tts-tier-card.level-warn .tier-bar-fill {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}

.tts-tier-card.level-danger .tier-bar-fill {
  background: linear-gradient(90deg, #ef4444, #f87171);
}

.tier-threshold-mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: rgba(253, 224, 71, 0.75);
}

.tier-numbers {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.76rem;
  color: #94a3b8;
  flex-wrap: wrap;
}

.tier-numbers strong {
  color: #f8fafc;
  font-family: var(--font-mono);
}

.yt-breakdown-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

.yt-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.73rem;
  color: #cbd5e1;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 8px;
  padding: 3px 8px;
}

.yt-chip b {
  color: #f8fafc;
  font-family: var(--font-mono);
}

/* Auto-switch & Calibration */
.tts-autoswitch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 12px;
  padding: 11px 14px;
  cursor: pointer;
}

.autoswitch-title {
  font-size: 0.85rem;
  font-weight: 700;
  color: #f8fafc;
}

.autoswitch-desc {
  font-size: 0.74rem;
  color: #94a3b8;
  margin-top: 2px;
}

.tts-switch-input {
  width: 18px;
  height: 18px;
  accent-color: #38bdf8;
  cursor: pointer;
  flex-shrink: 0;
}

.tts-calibration-box {
  background: rgba(15, 23, 42, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
  padding: 9px 12px;
}

.calib-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.calib-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background: transparent;
  border: none;
  color: #cbd5e1;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  padding: 3px 0;
}

.calib-toggle-btn:hover {
  color: #ffffff;
}

.calib-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.32);
  color: #fca5a5;
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}

.calib-reset-btn:hover {
  background: rgba(239, 68, 68, 0.24);
  color: #ffffff;
}

.calib-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  align-items: end;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
}

.calib-inputs.yt-calib {
  grid-template-columns: 1fr auto;
}

.calib-inputs label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.74rem;
  color: #94a3b8;
}

.calib-inputs input {
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f8fafc;
  padding: 7px 9px;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  width: 100%;
  box-sizing: border-box;
}

.calib-save-btn {
  background: #0ea5e9;
  border: none;
  color: #ffffff;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}

.calib-save-btn:hover {
  background: #0284c7;
}

.tts-quota-fade-enter-active,
.tts-quota-fade-leave-active {
  transition: opacity 0.16s ease;
}

.tts-quota-fade-enter-from,
.tts-quota-fade-leave-to {
  opacity: 0;
}

@media (max-width: 520px) {
  .quota-overview-grid {
    grid-template-columns: 1fr;
  }
  .calib-inputs {
    grid-template-columns: 1fr;
  }
}
</style>
