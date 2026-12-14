<template>
  <div class="pg-layout">
    <!-- 🍋 Minimalist Splash while checking Firebase auth session -->
    <AuthSplash v-if="!authStore.authReady" />

    <!-- 🔒 High-Security Authentication Gate -->
    <AuthGate v-else-if="!authStore.isAuthenticated" />

    <template v-else>
      <!-- TOP NAVIGATION BAR -->
      <header class="pg-nav-bar">
        <div class="pg-nav-brand">
          <button
            type="button"
            class="pg-mobile-sidebar-btn"
            @click="mobileSidebarOpen = !mobileSidebarOpen"
            title="เลือกไลฟ์สด / ไลฟ์ย้อนหลัง"
          >
            <i class="fa-solid" :class="mobileSidebarOpen ? 'fa-xmark' : 'fa-bars'"></i>
            <span>เลือกไลฟ์</span>
          </button>
          <a :href="baseUrl" class="pg-brand-link">
            <i class="fa-solid fa-bolt pg-brand-icon"></i>
            <span class="pg-brand-name">MANOWZAB</span>
          </a>
          <span class="pg-nav-divider">/</span>
          <span class="pg-nav-title">
            <i class="fa-solid fa-images"></i> รวมรูปสินค้า & แจ้งรูปเพี้ยน
          </span>
        </div>

        <div class="pg-nav-actions">
          <a :href="baseUrl" class="pg-nav-btn">
            <i class="fa-solid fa-house"></i> หน้าหลัก
          </a>
          <a :href="`${baseUrl}history/`" class="pg-nav-btn">
            <i class="fa-solid fa-clock-rotate-left"></i> ประวัติการขาย
          </a>
          <a :href="`${baseUrl}shipping/`" class="pg-nav-btn">
            <i class="fa-solid fa-truck-fast"></i> รายการจัดส่ง
          </a>
          <a :href="`${baseUrl}address/`" class="pg-nav-btn">
            <i class="fa-solid fa-address-book"></i> สมุดที่อยู่
          </a>
          <button class="pg-nav-btn pg-nav-logout" @click="handleLogout">
            <i class="fa-solid fa-arrow-right-from-bracket"></i> ออกจากระบบ
          </button>
        </div>
      </header>
      <UpdatePrompt :has-header-pill="false" />

      <!-- BODY: SIDEBAR + GALLERY WORKSPACE -->
      <div class="pg-body">
        <div
          v-if="mobileSidebarOpen"
          class="pg-mobile-backdrop"
          @click="mobileSidebarOpen = false"
        ></div>

        <!-- SIDEBAR: Active Live + Past Livestreams -->
        <aside class="pg-sidebar" :class="{ 'mobile-open': mobileSidebarOpen }">
          <div class="pg-sidebar-head">
            <div class="pg-sidebar-title">
              <span>เลือกรอบไลฟ์</span>
              <span v-if="filteredSessions.length > 0" class="pg-count-pill">
                {{ filteredSessions.length }}
              </span>
            </div>
            <button
              type="button"
              class="pg-sidebar-refresh"
              :disabled="isLoadingSessions"
              @click="loadSessionsList"
              title="รีเฟรชรายการไลฟ์"
            >
              <i class="fa-solid fa-rotate-right" :class="{ 'fa-spin': isLoadingSessions }"></i>
            </button>
          </div>

          <!-- Pinned Active Live Session -->
          <div
            v-if="activeVideoId && activeVideoId !== 'demo'"
            class="pg-active-live-card"
            :class="{ active: selectedVideoId === activeVideoId }"
            @click="selectSession(activeVideoId, activeSessionMeta)"
          >
            <div class="pg-active-live-top">
              <span class="pg-live-chip">🔴 ไลฟ์ปัจจุบัน (สด)</span>
              <span class="pg-live-vid">{{ activeVideoId }}</span>
            </div>
            <div class="pg-active-live-title">
              {{ activeSessionMeta.title || "ไลฟ์ที่เปิดอยู่บนหน้าหลัก" }}
            </div>
          </div>

          <!-- Sidebar Search -->
          <div class="pg-sidebar-search">
            <i class="fa-solid fa-magnifying-glass pg-sidebar-search-icon"></i>
            <input
              v-model="sidebarQuery"
              type="text"
              class="pg-sidebar-search-input"
              placeholder="ค้นหาวันที่ / ชื่อไลฟ์ / ID..."
              @keydown.esc="sidebarQuery = ''"
            />
            <button
              v-if="sidebarQuery"
              type="button"
              class="pg-sidebar-search-clear"
              @click="sidebarQuery = ''"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div v-if="isLoadingSessions" class="pg-sidebar-msg">
            <i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรายการไลฟ์...
          </div>

          <div v-else class="pg-sidebar-list">
            <div
              v-for="s in filteredSessions"
              :key="s.videoId"
              class="pg-session-item"
              :class="{ active: selectedVideoId === s.videoId }"
              @click="selectSession(s.videoId, s)"
            >
              <div class="pg-session-top">
                <span class="pg-session-date">
                  <i class="fa-regular fa-calendar"></i> {{ formatDate(s.timestamp) }}
                </span>
                <span v-if="s.videoId === activeVideoId" class="pg-mini-live">สด</span>
                <span v-else-if="s.totalItems > 0" class="pg-session-sold">
                  {{ s.totalItems }} ตัว
                </span>
              </div>
              <div class="pg-session-title" :title="s.title || s.videoId">
                {{ s.title || "ไม่มีชื่อไลฟ์" }}
              </div>
              <div class="pg-session-sub">
                <span class="pg-session-vid">{{ s.videoId }}</span>
                <span v-if="s.totalSales > 0" class="pg-session-sales">
                  ฿{{ Number(s.totalSales).toLocaleString() }}
                </span>
              </div>
            </div>

            <div v-if="filteredSessions.length === 0" class="pg-sidebar-msg">
              ไม่พบรายการไลฟ์ที่ตรงกับคำค้นหา
            </div>
          </div>
        </aside>

        <!-- MAIN WORKSPACE -->
        <main class="pg-main">
          <div v-if="!selectedVideoId" class="pg-empty-main">
            <i class="fa-regular fa-images pg-empty-main-icon"></i>
            <h2>เลือกรอบไลฟ์ที่ต้องการตรวจรูปสินค้า</h2>
            <p>
              เลือกไลฟ์ปัจจุบันหรือไลฟ์ย้อนหลังจากแถบด้านซ้าย
              เพื่อดูรูปรายการทั้งหมด แจ้งรูปเพี้ยน และเชื่อมคู่รูปซ้ำได้ทันที
            </p>
          </div>

          <div v-else class="pg-workspace">
            <!-- Selected Session Header -->
            <div class="pg-session-header">
              <div class="pg-session-header-left">
                <span
                  class="pg-mode-badge"
                  :class="isViewingActiveLive ? 'is-live' : 'is-past'"
                >
                  {{ isViewingActiveLive ? "🔴 ไลฟ์ปัจจุบัน (อัปเดตสด)" : "📜 ไลฟ์ย้อนหลัง" }}
                </span>
                <div class="pg-session-heading-text">
                  <h1 class="pg-session-h1">
                    {{ selectedMeta.title || "รายการรูปสินค้า" }}
                  </h1>
                  <div class="pg-session-meta-row">
                    <span v-if="selectedDateLabel" class="pg-meta-pill">
                      <i class="fa-regular fa-calendar"></i> {{ selectedDateLabel }}
                    </span>
                    <span class="pg-meta-pill mono">{{ selectedVideoId }}</span>
                    <span v-if="feedbackSummary.count > 0" class="pg-meta-pill pill-warn">
                      🚩 แจ้งแล้ว {{ feedbackSummary.count }} รายการ
                      <template v-if="feedbackSummary.duplicateCount > 0">
                        (รูปซ้ำ {{ feedbackSummary.duplicateCount }})
                      </template>
                    </span>
                  </div>
                </div>
              </div>

              <div class="pg-session-header-right">
                <a
                  :href="`https://www.youtube.com/watch?v=${encodeURIComponent(selectedVideoId)}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="pg-hdr-btn"
                  title="เปิดคลิปไลฟ์บน YouTube"
                >
                  <i class="fa-brands fa-youtube" style="color: #f87171;"></i> ดูคลิป YouTube
                </a>
                <a
                  :href="`${baseUrl}history/`"
                  class="pg-hdr-btn"
                  title="ไปหน้าประวัติการขาย"
                >
                  <i class="fa-solid fa-clock-rotate-left"></i> หน้าประวัติ
                </a>
              </div>
            </div>

            <div v-if="isLoadingStock" class="pg-loading-box">
              <i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลดรูปสินค้าของไลฟ์นี้...
            </div>

            <ProductPhotoGallery
              v-else
              ref="galleryRef"
              :video-id="selectedVideoId"
              :items-map="stockSnapshot"
              :stock-size="selectedStockSize"
              :session-title="selectedMeta.title || ''"
              :session-date-label="selectedDateLabel"
              @feedback-change="handleFeedbackChange"
              @refresh="reloadSelectedSession"
            />
          </div>
        </main>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onUnmounted, ref, watch } from "vue";
import { ref as dbRef, get, onValue } from "firebase/database";
import Swal from "sweetalert2";
import { db } from "../composables/useFirebase";
import { useAuthStore } from "../stores/auth";
import AuthSplash from "../components/AuthSplash.vue";
import UpdatePrompt from "../components/UpdatePrompt.vue";
import ProductPhotoGallery from "../components/ProductPhotoGallery.vue";

const AuthGate = defineAsyncComponent(() => import("../components/AuthGate.vue"));

const baseUrl = import.meta.env.BASE_URL || "/";
const authStore = useAuthStore();

const activeVideoId = ref("");
const activeLiveTitle = ref("");
const sessionsList = ref([]);
const isLoadingSessions = ref(false);
const sidebarQuery = ref("");
const mobileSidebarOpen = ref(false);

const selectedVideoId = ref("");
const selectedMeta = ref({ title: "", timestamp: 0, totalItems: 0, totalSales: 0 });
const stockSnapshot = ref({});
const selectedStockSize = ref(50);
const isLoadingStock = ref(false);
const feedbackSummary = ref({ count: 0, duplicateCount: 0, withPhoto: 0 });
const galleryRef = ref(null);

let unsubActiveVideo = null;
let unsubLiveStock = null;
let unsubLiveSize = null;
let loadSessionSeq = 0;

const activeSessionMeta = computed(() => {
  const fromHistory = sessionsList.value.find((s) => s.videoId === activeVideoId.value);
  return {
    videoId: activeVideoId.value,
    title: fromHistory?.title || activeLiveTitle.value || "ไลฟ์ปัจจุบัน",
    timestamp: fromHistory?.timestamp || Date.now(),
    totalItems: fromHistory?.totalItems || 0,
    totalSales: fromHistory?.totalSales || 0,
  };
});

const isViewingActiveLive = computed(
  () => Boolean(selectedVideoId.value) && selectedVideoId.value === activeVideoId.value
);

const selectedDateLabel = computed(() =>
  selectedMeta.value?.timestamp ? formatDate(selectedMeta.value.timestamp) : ""
);

const filteredSessions = computed(() => {
  const q = sidebarQuery.value.trim().toLowerCase();
  if (!q) return sessionsList.value;
  return sessionsList.value.filter((s) => {
    const title = (s.title || "").toLowerCase();
    const vid = (s.videoId || "").toLowerCase();
    const dateStr = formatDate(s.timestamp).toLowerCase();
    return title.includes(q) || vid.includes(q) || dateStr.includes(q);
  });
});

function formatDate(ts) {
  if (!ts) return "ไม่ระบุวันที่";
  try {
    return new Date(ts).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "2-digit",
    });
  } catch {
    return "";
  }
}

function detachSessionListeners() {
  if (unsubLiveStock) {
    unsubLiveStock();
    unsubLiveStock = null;
  }
  if (unsubLiveSize) {
    unsubLiveSize();
    unsubLiveSize = null;
  }
}

function teardownAllListeners() {
  detachSessionListeners();
  if (unsubActiveVideo) {
    unsubActiveVideo();
    unsubActiveVideo = null;
  }
}

function readInitialVideoIdFromUrl() {
  try {
    const fromSearch = new URLSearchParams(window.location.search).get("v")?.trim();
    if (fromSearch) return fromSearch;
    const rawHash = (window.location.hash || "").replace(/^#/, "");
    if (rawHash) {
      const fromHash = new URLSearchParams(rawHash).get("v")?.trim();
      if (fromHash) return fromHash;
    }
  } catch {
    // Ignore malformed URL
  }
  return "";
}

function updateUrlQuery(vid) {
  try {
    const url = new URL(window.location.href);
    if (vid) url.searchParams.set("v", vid);
    else url.searchParams.delete("v");
    window.history.replaceState({}, "", url.toString());
  } catch {
    // Ignore history API issues
  }
}

async function loadSessionsList() {
  isLoadingSessions.value = true;
  try {
    const [histSnap, activeSnap, titleSnap] = await Promise.all([
      get(dbRef(db, "history")),
      get(dbRef(db, "system/activeVideo")),
      get(dbRef(db, "system/liveTitle")),
    ]);

    const curActive = typeof activeSnap.val() === "string" ? activeSnap.val().trim() : "";
    activeVideoId.value = curActive;
    activeLiveTitle.value = typeof titleSnap.val() === "string" ? titleSnap.val().trim() : "";

    const rawHist = histSnap.val();
    const list = [];
    if (rawHist && typeof rawHist === "object") {
      for (const [vid, val] of Object.entries(rawHist)) {
        if (!vid || vid === "demo" || !val || typeof val !== "object") continue;
        list.push({
          videoId: vid,
          title: val.title || "",
          timestamp: Number(val.timestamp) || 0,
          totalItems: Number(val.totalItems) || 0,
          totalSales: Number(val.totalSales) || 0,
        });
      }
    }
    list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    sessionsList.value = list;

    // Auto-select from ?v= (or #v= fallback), else active live, else latest history
    if (!selectedVideoId.value) {
      const queryVid = readInitialVideoIdFromUrl();
      if (queryVid && queryVid !== "demo") {
        const match = list.find((s) => s.videoId === queryVid);
        await selectSession(queryVid, match || { title: queryVid === curActive ? activeLiveTitle.value : "", timestamp: 0 });
      } else if (curActive && curActive !== "demo") {
        await selectSession(curActive, activeSessionMeta.value);
      } else if (list.length > 0) {
        await selectSession(list[0].videoId, list[0]);
      }
    }
  } catch (err) {
    console.warn("[PhotoGalleryPage] Failed to load sessions:", err);
  } finally {
    isLoadingSessions.value = false;
  }
}

async function selectSession(videoId, meta = {}) {
  const vid = typeof videoId === "string" ? videoId.trim() : "";
  if (!vid || vid === "demo") return;

  mobileSidebarOpen.value = false;
  detachSessionListeners();

  const seq = ++loadSessionSeq;
  selectedVideoId.value = vid;
  const known = sessionsList.value.find((s) => s.videoId === vid);
  selectedMeta.value = {
    title: meta.title || known?.title || (vid === activeVideoId.value ? activeLiveTitle.value : ""),
    timestamp: meta.timestamp || known?.timestamp || 0,
    totalItems: meta.totalItems ?? known?.totalItems ?? 0,
    totalSales: meta.totalSales ?? known?.totalSales ?? 0,
  };
  updateUrlQuery(vid);

  isLoadingStock.value = true;
  stockSnapshot.value = {};
  selectedStockSize.value = 50;

  if (vid === activeVideoId.value) {
    // Live session: attach real-time listeners so incoming AI photos appear immediately
    let firstStockLoaded = false;
    unsubLiveSize = onValue(dbRef(db, `settings/${vid}/stockSize`), (snap) => {
      if (seq !== loadSessionSeq) return;
      const sz = parseInt(snap.val(), 10);
      if (Number.isFinite(sz) && sz > 0) selectedStockSize.value = sz;
    });
    unsubLiveStock = onValue(
      dbRef(db, `stock/${vid}`),
      (snap) => {
        if (seq !== loadSessionSeq) return;
        stockSnapshot.value = snap.val() || {};
        if (!firstStockLoaded) {
          firstStockLoaded = true;
          isLoadingStock.value = false;
        }
      },
      (err) => {
        console.warn("[PhotoGalleryPage] Live stock listener warning:", err);
        if (seq === loadSessionSeq) isLoadingStock.value = false;
      }
    );
  } else {
    // Past livestream: fast one-shot read
    try {
      const [stockSnap, sizeSnap] = await Promise.all([
        get(dbRef(db, `stock/${vid}`)),
        get(dbRef(db, `settings/${vid}/stockSize`)),
      ]);
      if (seq !== loadSessionSeq) return;
      stockSnapshot.value = stockSnap.val() || {};
      const sz = parseInt(sizeSnap.val(), 10);
      selectedStockSize.value = Number.isFinite(sz) && sz > 0 ? sz : 50;
    } catch (err) {
      console.warn("[PhotoGalleryPage] Past session load warning:", err);
    } finally {
      if (seq === loadSessionSeq) isLoadingStock.value = false;
    }
  }
}

async function reloadSelectedSession() {
  if (!selectedVideoId.value) return;
  if (!isViewingActiveLive.value) {
    await selectSession(selectedVideoId.value, selectedMeta.value);
  }
}

function handleFeedbackChange(summary) {
  feedbackSummary.value = {
    count: summary?.count || 0,
    duplicateCount: summary?.duplicateCount || 0,
    withPhoto: summary?.withPhoto || 0,
  };
}

function initPage() {
  if (!authStore.isAuthenticated) return;
  if (!unsubActiveVideo) {
    unsubActiveVideo = onValue(dbRef(db, "system/activeVideo"), (snap) => {
      const v = typeof snap.val() === "string" ? snap.val().trim() : "";
      activeVideoId.value = v;
    });
  }
  loadSessionsList();
}

async function handleLogout() {
  const res = await Swal.fire({
    title: "ออกจากระบบ?",
    text: "คุณต้องการออกจากระบบ ใช่หรือไม่",
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "ออกจากระบบ",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#334155",
  });
  if (res.isConfirmed) {
    teardownAllListeners();
    await authStore.logout();
  }
}

watch(
  () => authStore.isAuthenticated,
  (isAuth) => {
    if (isAuth) initPage();
    else teardownAllListeners();
  },
  { immediate: true }
);

onUnmounted(() => {
  teardownAllListeners();
});
</script>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background: #0b1120;
  color: #f1f5f9;
  font-family: "Kanit", "Noto Sans Thai", "Sarabun", sans-serif;
  -webkit-font-smoothing: antialiased;
}
</style>

<style scoped>
.pg-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #0b1120;
  color: #f1f5f9;
}

/* Top Nav */
.pg-nav-bar {
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 18px;
  background: #0f172a;
  border-bottom: 1px solid rgba(251, 191, 36, 0.22);
}

.pg-nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.pg-mobile-sidebar-btn {
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  background: rgba(245, 158, 11, 0.16);
  color: #fde68a;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.8rem;
  cursor: pointer;
}

.pg-brand-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  text-decoration: none;
  color: #fde68a;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.pg-brand-icon {
  color: #fbbf24;
}

.pg-nav-divider {
  color: #475569;
}

.pg-nav-title {
  color: #e2e8f0;
  font-weight: 600;
  font-size: 0.94rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pg-nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pg-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  background: rgba(30, 41, 59, 0.7);
  color: #cbd5e1;
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.pg-nav-btn:hover {
  background: rgba(51, 65, 85, 0.9);
  color: #fff;
}

.pg-nav-logout {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.3);
}

/* Body Layout */
.pg-body {
  flex: 1;
  display: flex;
  min-height: 0;
  position: relative;
}

.pg-mobile-backdrop {
  display: none;
}

/* Sidebar */
.pg-sidebar {
  width: 280px;
  flex-shrink: 0;
  background: #0f172a;
  border-right: 1px solid rgba(148, 163, 184, 0.14);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  height: calc(100vh - 56px);
  position: sticky;
  top: 56px;
  overflow: hidden;
}

.pg-sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pg-sidebar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  color: #fde68a;
  font-size: 0.92rem;
}

.pg-count-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.2);
  color: #fde68a;
  font-size: 0.74rem;
}

.pg-sidebar-refresh {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(30, 41, 59, 0.75);
  color: #cbd5e1;
  cursor: pointer;
}

.pg-active-live-card {
  padding: 10px 11px;
  border-radius: 10px;
  border: 1px solid rgba(248, 113, 113, 0.45);
  background: rgba(127, 29, 29, 0.28);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.pg-active-live-card.active {
  border-color: rgba(251, 191, 36, 0.85);
  background: rgba(180, 83, 9, 0.32);
}

.pg-active-live-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.pg-live-chip {
  font-size: 0.74rem;
  font-weight: 800;
  color: #fecaca;
}

.pg-live-vid {
  font-size: 0.7rem;
  color: #94a3b8;
  font-family: monospace;
}

.pg-active-live-title {
  font-size: 0.82rem;
  font-weight: 600;
  color: #f8fafc;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pg-sidebar-search {
  position: relative;
  display: flex;
  align-items: center;
}

.pg-sidebar-search-icon {
  position: absolute;
  left: 10px;
  color: #64748b;
  font-size: 0.78rem;
  pointer-events: none;
}

.pg-sidebar-search-input {
  width: 100%;
  padding: 7px 26px 7px 28px;
  border-radius: 8px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 0.8rem;
  font-family: inherit;
  outline: none;
  user-select: text;
}

.pg-sidebar-search-clear {
  position: absolute;
  right: 6px;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
}

.pg-sidebar-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 2px;
}

.pg-session-item {
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(30, 41, 59, 0.45);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.pg-session-item:hover {
  background: rgba(51, 65, 85, 0.55);
  border-color: rgba(251, 191, 36, 0.35);
}

.pg-session-item.active {
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(251, 191, 36, 0.75);
}

.pg-session-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.74rem;
}

.pg-session-date {
  color: #fde68a;
  font-weight: 700;
}

.pg-mini-live {
  padding: 1px 6px;
  border-radius: 999px;
  background: #dc2626;
  color: #fff;
  font-size: 0.68rem;
  font-weight: 800;
}

.pg-session-sold {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.18);
  color: #6ee7b7;
  font-size: 0.7rem;
  font-weight: 700;
}

.pg-session-title {
  font-size: 0.8rem;
  color: #e2e8f0;
  font-weight: 500;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.3;
}

.pg-session-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.72rem;
}

.pg-session-vid {
  color: #64748b;
  font-family: monospace;
}

.pg-session-sales {
  color: #fbbf24;
  font-weight: 700;
}

.pg-sidebar-msg {
  padding: 24px 12px;
  text-align: center;
  color: #94a3b8;
  font-size: 0.84rem;
}

/* Main Workspace */
.pg-main {
  flex: 1;
  min-width: 0;
  padding: 16px 20px 32px;
}

.pg-empty-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  padding: 80px 24px;
  color: #94a3b8;
}

.pg-empty-main-icon {
  font-size: 3rem;
  color: #475569;
}

.pg-empty-main h2 {
  margin: 0;
  color: #f1f5f9;
  font-size: 1.2rem;
}

.pg-workspace {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pg-session-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.9));
  border: 1px solid rgba(251, 191, 36, 0.24);
}

.pg-session-header-left {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.pg-mode-badge {
  align-self: flex-start;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
}

.pg-mode-badge.is-live {
  background: rgba(220, 38, 38, 0.22);
  border: 1px solid rgba(248, 113, 113, 0.55);
  color: #fecaca;
}

.pg-mode-badge.is-past {
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(251, 191, 36, 0.45);
  color: #fde68a;
}

.pg-session-h1 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 700;
  color: #f8fafc;
}

.pg-session-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}

.pg-meta-pill {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: #cbd5e1;
  font-size: 0.75rem;
}

.pg-meta-pill.mono {
  font-family: monospace;
  color: #94a3b8;
}

.pg-meta-pill.pill-warn {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(248, 113, 113, 0.55);
  color: #fecaca;
  font-weight: 700;
}

.pg-session-header-right {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pg-hdr-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 9px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(30, 41, 59, 0.8);
  color: #e2e8f0;
  text-decoration: none;
  font-size: 0.8rem;
  font-weight: 600;
}

.pg-hdr-btn:hover {
  background: rgba(51, 65, 85, 0.95);
  color: #fff;
}

.pg-loading-box {
  padding: 64px 20px;
  text-align: center;
  color: #94a3b8;
  font-size: 0.95rem;
}

@media (max-width: 900px) {
  .pg-mobile-sidebar-btn {
    display: inline-flex;
  }

  .pg-nav-divider,
  .pg-nav-title {
    display: none;
  }

  .pg-nav-actions {
    gap: 5px;
  }

  .pg-nav-btn {
    padding: 6px 8px;
    font-size: 0.76rem;
  }

  .pg-mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(2, 6, 23, 0.7);
  }

  .pg-sidebar {
    position: fixed;
    top: 52px;
    left: 0;
    bottom: 0;
    height: auto;
    z-index: 70;
    transform: translateX(-105%);
    transition: transform 0.2s ease;
  }

  .pg-sidebar.mobile-open {
    transform: translateX(0);
  }

  .pg-main {
    padding: 12px 12px 28px;
  }
}
</style>
