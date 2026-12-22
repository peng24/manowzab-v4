import { ref, computed, watch } from "vue";
import { useRegisterSW } from "virtual:pwa-register/vue";
import Swal from "sweetalert2";
import pkg from "../../package.json";
import { useSystemStore } from "../stores/system";
import { logger } from "../utils/logger";
import {
  buildVersionJsonUrl,
  parseRemoteVersionMeta,
  normalizeVersion,
} from "../utils/pwaUpdateUtils";

export const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
export const MIN_AUTO_CHECK_GAP_MS = 60 * 1000; // throttle tab-focus / online checks to 60s
export const UPDATE_RELOAD_FALLBACK_MS = 3500; // fallback reload if controllerchange stalls across tabs
export const UPDATE_INSTALLING_FALLBACK_MS = 12000; // allow installing SW enough time to precache assets before fallback reload
export const VERSION_FETCH_TIMEOUT_MS = 6000;

let singletonState = null;

function isBrowserRuntime() {
  return (
    typeof window !== "undefined" &&
    typeof document !== "undefined" &&
    typeof document.addEventListener === "function"
  );
}

/**
 * Shared singleton composable managing Manowzab PWA updates across Header,
 * UpdatePrompt, and standalone MPA pages (/shipping, /history, /address, /photos).
 */
export function useAppUpdate() {
  if (singletonState) {
    return singletonState;
  }

  const currentVersion = normalizeVersion(pkg.version);
  const remoteMeta = ref(null);
  const hasRemoteNewer = ref(false);
  const isMinimized = ref(false);
  const isChecking = ref(false);
  const isUpdating = ref(false);
  const updateError = ref("");
  const lastCheckedAt = ref(0);
  const minimizedDuringLive = ref(false);

  let swRegistration = null;
  let periodicTimer = null;
  let reloadFallbackTimer = null;
  let didReload = false;
  let isControllerListenerBound = false;
  let lifecycleBound = false;

  const needRefresh = ref(false);
  const offlineReady = ref(false);
  let updateServiceWorkerFn = async () => {};

  function triggerSingleReload() {
    if (didReload || typeof window === "undefined") return;
    didReload = true;
    if (reloadFallbackTimer) {
      clearTimeout(reloadFallbackTimer);
      reloadFallbackTimer = null;
    }
    window.location.reload();
  }

  function bindControllerChangeOnce() {
    if (
      isControllerListenerBound ||
      typeof navigator === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }
    isControllerListenerBound = true;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (isUpdating.value) {
        triggerSingleReload();
      }
    });
  }

  async function fetchRemoteVersionMeta() {
    if (typeof fetch !== "function" || typeof window === "undefined") {
      return null;
    }

    const baseUrl = import.meta.env.BASE_URL || "/";
    const url = buildVersionJsonUrl(baseUrl, Date.now());
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), VERSION_FETCH_TIMEOUT_MS)
      : null;

    try {
      const response = await fetch(url, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
        signal: controller?.signal,
      });
      if (!response.ok) return null;
      const contentType = response.headers?.get("content-type") || "";
      if (contentType && !contentType.includes("json")) return null;
      const payload = await response.json();
      const parsed = parseRemoteVersionMeta(payload, currentVersion);
      if (!parsed) return null;

      remoteMeta.value = parsed;
      hasRemoteNewer.value = parsed.isNewer;
      return parsed;
    } catch {
      return null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  async function checkForUpdates({ silent = true, force = false } = {}) {
    if (isChecking.value || isUpdating.value) {
      return { hasUpdate: hasUpdate.value, skipped: true };
    }

    const now = Date.now();
    if (!force && silent && lastCheckedAt.value && now - lastCheckedAt.value < MIN_AUTO_CHECK_GAP_MS) {
      return { hasUpdate: hasUpdate.value, throttled: true };
    }

    isChecking.value = true;
    updateError.value = "";
    lastCheckedAt.value = now;

    try {
      // 1. Trigger browser SW script byte-diff check if registered
      if (swRegistration && typeof swRegistration.update === "function") {
        try {
          await swRegistration.update();
          if (swRegistration.waiting) {
            needRefresh.value = true;
          }
        } catch (swErr) {
          logger.warn("[PWA Update] swRegistration.update() warning:", swErr);
        }
      }

      // 2. Fetch uncached version.json to learn exact target version & headline
      const meta = await fetchRemoteVersionMeta();

      // If version.json reports a newer version, poke SW once more to pick up new bundle
      if (meta?.isNewer && swRegistration && typeof swRegistration.update === "function") {
        try {
          await swRegistration.update();
          if (swRegistration.waiting) {
            needRefresh.value = true;
          }
        } catch {
          // ignore
        }
      }

      const found = Boolean(needRefresh.value || hasRemoteNewer.value);
      if (found && !silent) {
        isMinimized.value = false;
      }

      if (!silent) {
        if (found) {
          const nextVer = remoteMeta.value?.version ? ` v${remoteMeta.value.version}` : "";
          Swal.fire({
            toast: true,
            position: "top-end",
            icon: "info",
            title: `พบเวอร์ชันใหม่${nextVer} พร้อมอัปเดต`,
            showConfirmButton: false,
            timer: 2600,
          });
        } else {
          Swal.fire({
            toast: true,
            position: "top-end",
            icon: "success",
            title: `ใช้เวอร์ชันล่าสุดแล้ว (v${currentVersion})`,
            showConfirmButton: false,
            timer: 2400,
          });
        }
      }

      return { hasUpdate: found, remoteMeta: remoteMeta.value };
    } finally {
      isChecking.value = false;
    }
  }

  function initServiceWorkerRegistration() {
    if (!isBrowserRuntime()) return;

    try {
      const reg = useRegisterSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          swRegistration = registration;

          // If a waiting SW already exists on startup, fetch metadata right away
          if (registration.waiting) {
            needRefresh.value = true;
            fetchRemoteVersionMeta();
          }

          // Background periodic check every 15 minutes
          if (periodicTimer) clearInterval(periodicTimer);
          periodicTimer = setInterval(() => {
            if (typeof navigator !== "undefined" && navigator.onLine === false) return;
            checkForUpdates({ silent: true });
          }, UPDATE_CHECK_INTERVAL_MS);
        },
        onRegisterError(err) {
          logger.warn("[PWA Update] Service Worker registration error:", err);
        },
      });

      if (reg?.needRefresh) {
        watch(
          reg.needRefresh,
          (val) => {
            needRefresh.value = Boolean(val);
            if (val) {
              fetchRemoteVersionMeta();
            }
          },
          { immediate: true },
        );
      }

      if (reg?.offlineReady) {
        watch(
          reg.offlineReady,
          (val) => {
            offlineReady.value = Boolean(val);
          },
          { immediate: true },
        );
      }

      if (typeof reg?.updateServiceWorker === "function") {
        updateServiceWorkerFn = reg.updateServiceWorker;
      }
    } catch (err) {
      logger.warn("[PWA Update] useRegisterSW fallback:", err);
    }

    if (!lifecycleBound) {
      lifecycleBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          checkForUpdates({ silent: true });
        }
      });
      window.addEventListener("online", () => {
        checkForUpdates({ silent: true });
      });
    }
  }

  initServiceWorkerRegistration();

  const hasUpdate = computed(() => Boolean(needRefresh.value || hasRemoteNewer.value));
  const isBannerVisible = computed(() => hasUpdate.value && !isMinimized.value);
  const isHeaderBadgeVisible = computed(() => hasUpdate.value && isMinimized.value);

  // Auto-restore the slim update bar after a live stream disconnects if user snoozed during live
  try {
    const systemStore = useSystemStore();
    watch(
      () => systemStore.isConnected,
      (connected, prevConnected) => {
        if (prevConnected && !connected && hasUpdate.value && minimizedDuringLive.value) {
          minimizedDuringLive.value = false;
          isMinimized.value = false;
        }
      },
    );
  } catch {
    // Pinia might not be active in isolated unit tests
  }

  function minimizeUpdate() {
    isMinimized.value = true;
    try {
      const systemStore = useSystemStore();
      minimizedDuringLive.value = Boolean(systemStore.isConnected);
    } catch {
      minimizedDuringLive.value = false;
    }
  }

  function restoreBanner() {
    isMinimized.value = false;
    minimizedDuringLive.value = false;
  }

  const appScope = () => new URL(import.meta.env.BASE_URL || "/", window.location.href).href;

  async function clearAppCachesSafely() {
    if (typeof caches === "undefined" || typeof caches.keys !== "function") return;
    try {
      const keys = await caches.keys();
      const ownKeys = keys.filter(key => key.startsWith("manowzab-v4-") ||
        (key.startsWith("workbox-precache-") && key.endsWith("-" + appScope())));
      await Promise.all(ownKeys.map(key => caches.delete(key)));
    } catch (err) {
      logger.warn("[PWA Update] Cache clear warning:", err);
    }
  }

  async function unregisterStaleServiceWorkers() {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
    } catch (err) {
      logger.warn("[PWA Update] Failed to unregister stale SW:", err);
    }
  }

  function scheduleReloadFallback(delayMs = UPDATE_RELOAD_FALLBACK_MS) {
    if (reloadFallbackTimer) clearTimeout(reloadFallbackTimer);
    reloadFallbackTimer = setTimeout(() => {
      triggerSingleReload();
    }, delayMs);
  }

  async function applyUpdate({ requireConfirmIfLive = true } = {}) {
    if (isUpdating.value) return false;

    let isLiveNow = false;
    try {
      const systemStore = useSystemStore();
      isLiveNow = Boolean(systemStore.isConnected);
    } catch {
      isLiveNow = false;
    }

    if (requireConfirmIfLive && isLiveNow) {
      const nextLabel = remoteMeta.value?.version
        ? `เป็น v${remoteMeta.value.version}`
        : "เป็นเวอร์ชันใหม่";
      const result = await Swal.fire({
        title: "กำลังเชื่อมต่อไลฟ์สดอยู่",
        text: `การอัปเดต${nextLabel}จะรีโหลดหน้าเว็บและตัดการเชื่อมต่อแชทไลฟ์ชั่วคราว แนะนำให้อัปเดตหลังจบไลฟ์ หรือกดยืนยันหากต้องการอัปเดตทันที`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "อัปเดตและรีโหลดทันที",
        cancelButtonText: "ไว้หลังจบไลฟ์",
        confirmButtonColor: "#10b981",
        cancelButtonColor: "#334155",
      });
      if (!result.isConfirmed) {
        minimizeUpdate();
        return false;
      }
    }

    isUpdating.value = true;
    updateError.value = "";
    bindControllerChangeOnce();

    // Multi-tab / stalled-SW safety fallback: ensure the page actually refreshes
    scheduleReloadFallback(UPDATE_RELOAD_FALLBACK_MS);

    try {
      if (needRefresh.value) {
        await updateServiceWorkerFn(true);
      } else if (swRegistration?.waiting) {
        swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
      } else if (swRegistration && typeof swRegistration.update === "function") {
        await swRegistration.update();
        if (swRegistration.waiting) {
          swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
        } else if (swRegistration.installing) {
          // Give the installing SW enough time to finish precaching so we don't reload back into the old version!
          scheduleReloadFallback(UPDATE_INSTALLING_FALLBACK_MS);
          const installingWorker = swRegistration.installing;
          installingWorker.addEventListener("statechange", () => {
            if (installingWorker.state === "installed") {
              installingWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        } else {
          // Remote version.json updated before SW detected waiting worker:
          // MUST unregister stale SW + clear caches so the first reload fetches the fresh version!
          await unregisterStaleServiceWorkers();
          await clearAppCachesSafely();
          triggerSingleReload();
        }
      } else {
        await unregisterStaleServiceWorkers();
        await clearAppCachesSafely();
        triggerSingleReload();
      }
      return true;
    } catch (err) {
      logger.warn("[PWA Update] applyUpdate error, falling back to reload:", err);
      updateError.value = "กำลังรีโหลดเพื่อรับเวอร์ชันล่าสุด...";
      await unregisterStaleServiceWorkers();
      await clearAppCachesSafely();
      triggerSingleReload();
      return true;
    }
  }

  /**
   * True Force Update (used by Header dropdown "บังคับอัปเดต"):
   * Activates waiting SW or unregisters stuck SW, clears Workbox caches (preserving localStorage/Firebase), and reloads.
   */
  async function forceClearAndReload() {
    let isLiveNow = false;
    try {
      const systemStore = useSystemStore();
      isLiveNow = Boolean(systemStore.isConnected);
    } catch {
      isLiveNow = false;
    }

    const res = await Swal.fire({
      title: isLiveNow ? "กำลังเชื่อมต่อไลฟ์สด — บังคับอัปเดต?" : "บังคับอัปเดตระบบ?",
      text: isLiveNow
        ? "ระบบจะล้างแคช Service Worker และโหลดหน้าเว็บใหม่ทันที (ต้องกดเชื่อมต่อแชทไลฟ์ใหม่) ข้อมูลการจองในฐานข้อมูลจะไม่สูญหาย"
        : "ระบบจะล้างแคชแอปและดึงเวอร์ชันล่าสุดจากเซิร์ฟเวอร์ ข้อมูลการจองและการตั้งค่าจะไม่สูญหาย",
      icon: isLiveNow ? "warning" : "question",
      showCancelButton: true,
      confirmButtonText: "ใช่, อัปเดตเลย",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#334155",
    });

    if (!res.isConfirmed) return false;

    isUpdating.value = true;
    try {
      try {
        localStorage.removeItem("app_version");
      } catch {
        // ignore
      }

      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(
            registrations.filter(reg => reg.scope === appScope()).map(async (reg) => {
              if (reg.waiting) {
                reg.waiting.postMessage({ type: "SKIP_WAITING" });
              }
              await reg.unregister();
            }),
          );
        } catch (err) {
          logger.warn("[PWA Update] SW unregister warning:", err);
        }
      }

      await clearAppCachesSafely();
      triggerSingleReload();
      return true;
    } catch (err) {
      logger.warn("[PWA Update] forceClearAndReload fallback:", err);
      triggerSingleReload();
      return true;
    }
  }

  singletonState = {
    currentVersion,
    needRefresh,
    offlineReady,
    remoteMeta,
    hasRemoteNewer,
    hasUpdate,
    isMinimized,
    isBannerVisible,
    isHeaderBadgeVisible,
    isChecking,
    isUpdating,
    updateError,
    lastCheckedAt,
    checkForUpdates,
    minimizeUpdate,
    restoreBanner,
    applyUpdate,
    forceClearAndReload,
  };

  return singletonState;
}

/**
 * Test-only helper to reset singleton between unit test cases.
 */
export function __resetAppUpdateForTests() {
  singletonState = null;
}
