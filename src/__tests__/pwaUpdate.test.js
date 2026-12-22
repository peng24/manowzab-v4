import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ref, nextTick } from "vue";
import { createPinia, setActivePinia } from "pinia";

import {
  normalizeVersion,
  compareSemver,
  isNewerVersion,
  cleanChangelogLine,
  extractChangelogHeadline,
  buildVersionJsonUrl,
  parseRemoteVersionMeta,
  formatUpdateBannerCopy,
} from "../utils/pwaUpdateUtils";

const mockNeedRefresh = ref(false);
const mockOfflineReady = ref(false);
const mockUpdateServiceWorker = vi.fn().mockResolvedValue(undefined);
let lastRegisterSwOptions = null;

vi.mock("virtual:pwa-register/vue", () => ({
  useRegisterSW: vi.fn((options = {}) => {
    lastRegisterSwOptions = options;
    return {
      needRefresh: mockNeedRefresh,
      offlineReady: mockOfflineReady,
      updateServiceWorker: mockUpdateServiceWorker,
    };
  }),
}));

const mockSwalFire = vi.fn().mockResolvedValue({ isConfirmed: false });
vi.mock("sweetalert2", () => ({
  default: {
    fire: (...args) => mockSwalFire(...args),
    isVisible: () => false,
    close: vi.fn(),
  },
}));

vi.mock("../composables/useFirebase", () => ({
  db: {},
  auth: {},
}));

import { useSystemStore } from "../stores/system";
import {
  useAppUpdate,
  __resetAppUpdateForTests,
  UPDATE_RELOAD_FALLBACK_MS,
} from "../composables/useAppUpdate";

describe("pwaUpdateUtils", () => {
  it("normalizes and compares semver strings accurately", () => {
    expect(normalizeVersion("v5.14.8")).toBe("5.14.8");
    expect(normalizeVersion(" V5.14.7 ")).toBe("5.14.7");
    expect(compareSemver("5.14.8", "5.14.7")).toBe(1);
    expect(compareSemver("5.15.0", "5.14.9")).toBe(1);
    expect(compareSemver("6.0.0", "5.99.99")).toBe(1);
    expect(compareSemver("5.14.7", "5.14.7")).toBe(0);
    expect(compareSemver("5.14.6", "5.14.7")).toBe(-1);
    expect(compareSemver("invalid", "5.14.7")).toBe(0);

    expect(isNewerVersion("5.14.8", "5.14.7")).toBe(true);
    expect(isNewerVersion("5.14.7", "5.14.7")).toBe(false);
    expect(isNewerVersion("5.14.6", "5.14.7")).toBe(false);

    // CalVer (YY.M.PATCH) transition from legacy 5.x.x & monthly/yearly rollovers
    expect(compareSemver("26.12.0", "5.20.4")).toBe(1);
    expect(isNewerVersion("26.12.0", "5.20.4")).toBe(true);
    expect(isNewerVersion("26.12.1", "26.12.0")).toBe(true);
    expect(isNewerVersion("27.1.0", "26.12.9")).toBe(true);
    expect(isNewerVersion("26.12.0", "27.1.0")).toBe(false);
  });

  it("extracts clean one-line Thai changelog headline without markdown noise", () => {
    const entry = {
      version: "5.14.8",
      date: "2026-12-14",
      changes: {
        improved: [
          "อัปเกรด **ระบบแจ้งเตือนอัปเดต PWA** (`UpdatePrompt.vue`, `Header.vue`) — ย้ายเป็นแถบบางใต้ Header ไม่บังช่องค้นหา",
        ],
      },
    };
    const headline = extractChangelogHeadline(entry, 120);
    expect(headline).not.toContain("**");
    expect(headline).not.toContain("`");
    expect(headline).not.toContain("UpdatePrompt.vue");
    expect(headline).toContain("อัปเกรด ระบบแจ้งเตือนอัปเดต PWA");
    expect(cleanChangelogLine("a".repeat(200), 30).length).toBeLessThanOrEqual(30);
  });

  it("builds cache-busted version.json URL for root and GitHub Pages base paths", () => {
    expect(buildVersionJsonUrl("/", 12345)).toBe("/version.json?t=12345");
    expect(buildVersionJsonUrl("/manowzab-v4/", 12345)).toBe(
      "/manowzab-v4/version.json?t=12345",
    );
    expect(buildVersionJsonUrl("/manowzab-v4", 12345)).toBe(
      "/manowzab-v4/version.json?t=12345",
    );
  });

  it("parses remote version.json metadata and formats banner copy with proper Thai spelling", () => {
    const meta = parseRemoteVersionMeta(
      { version: "5.14.8", date: "2026-12-14", summary: "ปรับปรุง **ระบบอัปเดต** ใหม่" },
      "5.14.7",
    );
    expect(meta).toEqual({
      version: "5.14.8",
      date: "2026-12-14",
      summary: "ปรับปรุง ระบบอัปเดต ใหม่",
      isNewer: true,
    });

    const idleCopy = formatUpdateBannerCopy({
      currentVersion: "5.14.7",
      remoteMeta: meta,
      isConnected: false,
      isUpdating: false,
    });
    expect(idleCopy.title).toBe("มีเวอร์ชันใหม่พร้อมใช้งาน");
    expect(idleCopy.versionTag).toBe("v5.14.7 → v5.14.8");
    expect(idleCopy.pillLabel).toBe("อัปเดต v5.14.8");
    expect(idleCopy.liveNotice).toBe("");

    const liveCopy = formatUpdateBannerCopy({
      currentVersion: "5.14.7",
      remoteMeta: meta,
      isConnected: true,
      isUpdating: false,
    });
    expect(liveCopy.liveNotice).toContain("กำลังไลฟ์อยู่");
  });
});

describe("useAppUpdate composable behavior", () => {
  let reloadMock;
  let swListeners;
  let mockRegistrations;
  let deletedCaches;

  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
    __resetAppUpdateForTests();
    mockNeedRefresh.value = false;
    mockOfflineReady.value = false;
    mockUpdateServiceWorker.mockClear();
    mockSwalFire.mockReset().mockResolvedValue({ isConfirmed: false });
    lastRegisterSwOptions = null;

    reloadMock = vi.fn();
    swListeners = {};
    mockRegistrations = [];
    deletedCaches = [];

    vi.stubGlobal("window", {
      location: { reload: reloadMock, href: "https://peng24.github.io/manowzab-v4/" },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal("document", {
      visibilityState: "visible",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal("navigator", {
      onLine: true,
      serviceWorker: {
        addEventListener: vi.fn((evt, cb) => {
          swListeners[evt] = cb;
        }),
        getRegistrations: vi.fn(async () => mockRegistrations),
      },
    });
    vi.stubGlobal("caches", {
      keys: vi.fn(async () => ["workbox-precache-v2-old", "google-api-cache", "manowzab-v4-google-api-cache"]),
      delete: vi.fn(async (key) => {
        deletedCaches.push(key);
        return true;
      }),
    });
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({
        version: "99.12.9",
        date: "2026-12-22",
        summary: "อัปเดตระบบแจ้งเตือนใหม่",
      }),
    })));
    const store = {};
    vi.stubGlobal("localStorage", {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => {
        store[k] = String(v);
      },
      removeItem: (k) => {
        delete store[k];
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    __resetAppUpdateForTests();
  });

  it("minimizes to Header pill and auto-restores after live stream disconnects", async () => {
    const systemStore = useSystemStore();
    systemStore.isConnected = true;

    const appUpdate = useAppUpdate();
    mockNeedRefresh.value = true;
    await nextTick();

    expect(appUpdate.hasUpdate.value).toBe(true);
    expect(appUpdate.isBannerVisible.value).toBe(true);
    expect(appUpdate.isHeaderBadgeVisible.value).toBe(false);

    // User clicks "ไว้ทีหลัง" while live
    appUpdate.minimizeUpdate();
    expect(appUpdate.isBannerVisible.value).toBe(false);
    expect(appUpdate.isHeaderBadgeVisible.value).toBe(true);

    // Live disconnects -> banner gently re-appears automatically
    systemStore.isConnected = false;
    await nextTick();
    expect(appUpdate.isBannerVisible.value).toBe(true);
    expect(appUpdate.isHeaderBadgeVisible.value).toBe(false);
  });

  it("asks confirmation when updating mid-live and minimizes if user postpones", async () => {
    const systemStore = useSystemStore();
    systemStore.isConnected = true;

    const appUpdate = useAppUpdate();
    mockNeedRefresh.value = true;
    await nextTick();

    mockSwalFire.mockResolvedValueOnce({ isConfirmed: false });
    const started = await appUpdate.applyUpdate({ requireConfirmIfLive: true });

    expect(started).toBe(false);
    expect(mockSwalFire).toHaveBeenCalledTimes(1);
    expect(mockUpdateServiceWorker).not.toHaveBeenCalled();
    expect(reloadMock).not.toHaveBeenCalled();
    expect(appUpdate.isMinimized.value).toBe(true);
  });

  it("updates immediately without prompt when NOT live and reloads via fallback if controllerchange stalls", async () => {
    const systemStore = useSystemStore();
    systemStore.isConnected = false;

    const appUpdate = useAppUpdate();
    mockNeedRefresh.value = true;
    await nextTick();

    const started = await appUpdate.applyUpdate({ requireConfirmIfLive: true });
    expect(started).toBe(true);
    expect(mockSwalFire).not.toHaveBeenCalled();
    expect(mockUpdateServiceWorker).toHaveBeenCalledWith(true);
    expect(reloadMock).not.toHaveBeenCalled();

    // If another tab blocks controllerchange, fallback timer reloads cleanly
    vi.advanceTimersByTime(UPDATE_RELOAD_FALLBACK_MS + 50);
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it("detects newer version via uncached version.json on manual check", async () => {
    const appUpdate = useAppUpdate();
    const res = await appUpdate.checkForUpdates({ silent: false, force: true });

    expect(res.hasUpdate).toBe(true);
    expect(appUpdate.remoteMeta.value?.version).toBe("99.12.9");
    expect(appUpdate.isBannerVisible.value).toBe(true);
  });

  it("unregisters stale SW and clears caches when version.json is newer than SW (prevents double-update prompt)", async () => {
    const unregister = vi.fn().mockResolvedValue(true);
    mockRegistrations = [{ unregister }];

    const systemStore = useSystemStore();
    systemStore.isConnected = false;

    const appUpdate = useAppUpdate();
    await appUpdate.checkForUpdates({ silent: false, force: true });
    expect(mockNeedRefresh.value).toBe(false);

    const started = await appUpdate.applyUpdate({ requireConfirmIfLive: true });
    expect(started).toBe(true);
    expect(unregister).toHaveBeenCalledTimes(1);
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it("forceClearAndReload unregisters SW, clears caches, and reloads after confirmation", async () => {
    const postMessage = vi.fn();
    const unregister = vi.fn().mockResolvedValue(true);
    const other = vi.fn();
    mockRegistrations = [
      { scope: new URL(import.meta.env.BASE_URL, window.location.href).href, waiting: { postMessage }, unregister },
      { scope: "https://peng24.github.io/other/", unregister: other },
    ];
    mockSwalFire.mockResolvedValueOnce({ isConfirmed: true });

    const appUpdate = useAppUpdate();
    const ok = await appUpdate.forceClearAndReload();

    expect(ok).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    expect(unregister).toHaveBeenCalledTimes(1);
    expect(deletedCaches).toEqual(["manowzab-v4-google-api-cache"]);
    expect(other).not.toHaveBeenCalled();
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });
});

describe("PWA Update UI & Workbox structural invariants", () => {
  const ROOT = process.cwd();

  it("keeps UpdatePrompt docked in flow (not fixed top: 80px) with zero backdrop-filter or infinite animations", () => {
    const src = fs.readFileSync(
      path.join(ROOT, "src/components/UpdatePrompt.vue"),
      "utf8",
    );
    expect(src).not.toMatch(/position\s*:\s*fixed/);
    expect(src).not.toMatch(/top\s*:\s*80px/);
    expect(src).not.toMatch(/backdrop-filter\s*:\s*blur/i);
    expect(src).not.toMatch(/\binfinite\b/);
    expect(src).not.toContain("เวอร์ชั่น");
  });

  it("preserves vite.config.js Workbox MPA denylist, query ignore, and emits version.json", () => {
    const cfg = fs.readFileSync(path.join(ROOT, "vite.config.js"), "utf8");
    expect(cfg).toContain("navigateFallbackDenylist");
    expect(cfg).toContain("ignoreURLParametersMatching");
    expect(cfg).toContain("versionMetaPlugin");
    expect(cfg).toContain("version.json");
  });
});
