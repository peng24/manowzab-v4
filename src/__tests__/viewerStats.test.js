import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";
import {
  parseYouTubeViewerData,
  mergeViewerStats,
  formatViewerBadgeDisplay,
} from "../utils/viewerStatsUtils";
import { useSystemStore } from "../stores/system";

if (typeof window === "undefined") {
  global.window = global;
}
if (typeof localStorage === "undefined" || !localStorage.getItem) {
  const store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  };
}

vi.mock("firebase/database", () => ({
  ref: vi.fn(),
  onValue: vi.fn(() => vi.fn()),
  get: vi.fn().mockResolvedValue({ exists: () => false, val: () => null }),
  set: vi.fn().mockResolvedValue(true),
  update: vi.fn().mockResolvedValue(true),
  remove: vi.fn().mockResolvedValue(true),
  runTransaction: vi.fn().mockResolvedValue({ committed: true }),
}));

vi.mock("../composables/useFirebase", () => ({
  db: {},
}));

describe("viewerStatsUtils", () => {
  it("parses active live video with concurrentViewers and total viewCount", () => {
    const parsed = parseYouTubeViewerData({
      liveStreamingDetails: {
        activeLiveChatId: "chat-123",
        concurrentViewers: "87",
      },
      statistics: {
        viewCount: "642",
      },
    });
    expect(parsed).toEqual({
      concurrent: 87,
      totalViews: 642,
      isLive: true,
      isEnded: false,
    });
  });

  it("parses ended live video with viewCount fallback and concurrent = 0", () => {
    const parsed = parseYouTubeViewerData({
      liveStreamingDetails: {
        actualStartTime: "2026-12-20T12:00:00Z",
        actualEndTime: "2026-12-20T14:30:00Z",
      },
      statistics: {
        viewCount: "1485",
      },
    });
    expect(parsed).toEqual({
      concurrent: 0,
      totalViews: 1485,
      isLive: false,
      isEnded: true,
    });
  });

  it("merges stats while preserving peak and max totalViews", () => {
    const merged = mergeViewerStats(
      { concurrent: 95, peak: 120, totalViews: 500 },
      { concurrent: 82, peak: 82, totalViews: 650 },
    );
    expect(merged).toEqual({
      concurrent: 82,
      peak: 120,
      totalViews: 650,
    });
  });

  it("formats live badge with concurrent count and peak when peak > concurrent", () => {
    const badge = formatViewerBadgeDisplay({
      isConnected: true,
      isLiveFinished: false,
      viewerCount: 85,
      peakViewerCount: 112,
      totalViewCount: 640,
      hasActiveVideo: true,
    });
    expect(badge.mode).toBe("live");
    expect(badge.primaryValue).toBe("85");
    expect(badge.primaryLabel).toBe("คนดู");
    expect(badge.secondaryLabel).toBe("สูงสุด");
    expect(badge.secondaryValue).toBe("112");
    expect(badge.tooltip).toContain("85");
    expect(badge.tooltip).toContain("112");
    expect(badge.tooltip).toContain("640");
  });

  it("formats finished live badge with peak + totalViews when both recorded", () => {
    const badge = formatViewerBadgeDisplay({
      isConnected: false,
      isLiveFinished: true,
      viewerCount: 0,
      peakViewerCount: 94,
      totalViewCount: 1240,
      hasActiveVideo: true,
    });
    expect(badge.mode).toBe("replay");
    expect(badge.primaryLabel).toBe("สูงสุด");
    expect(badge.primaryValue).toBe("94");
    expect(badge.secondaryLabel).toBe("ยอดดู");
    expect(badge.secondaryValue).toBe("1,240");
  });

  it("formats ended live badge with totalViews fallback when no peak was recorded yet", () => {
    const badge = formatViewerBadgeDisplay({
      isConnected: false,
      isLiveFinished: true,
      viewerCount: 0,
      peakViewerCount: 0,
      totalViewCount: 1485,
      hasActiveVideo: true,
    });
    expect(badge.mode).toBe("replay");
    expect(badge.primaryLabel).toBe("ยอดดู");
    expect(badge.primaryValue).toBe("1,485");
    expect(badge.secondaryValue).toBe("");
  });

  it("formats idle state with dash instead of misleading 0", () => {
    const badge = formatViewerBadgeDisplay({
      isConnected: false,
      isLiveFinished: false,
      viewerCount: 0,
      peakViewerCount: 0,
      totalViewCount: 0,
      hasActiveVideo: false,
    });
    expect(badge.mode).toBe("idle");
    expect(badge.primaryValue).toBe("—");
  });
});

describe("System Store - Viewer Stats State", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("tracks concurrent, peak, and total views per video and resets on video change", () => {
    const store = useSystemStore();
    store.applyViewerStats("vid-1", { concurrent: 50, totalViews: 200 });
    expect(store.viewerCount).toBe(50);
    expect(store.peakViewerCount).toBe(50);
    expect(store.totalViewCount).toBe(200);

    store.applyViewerStats("vid-1", { concurrent: 35, totalViews: 310 });
    expect(store.viewerCount).toBe(35);
    expect(store.peakViewerCount).toBe(50);
    expect(store.totalViewCount).toBe(310);

    // Switching to another video resets previous video's peak
    store.applyViewerStats("vid-2", { concurrent: 0, totalViews: 890 });
    expect(store.viewerStatsVideoId).toBe("vid-2");
    expect(store.viewerCount).toBe(0);
    expect(store.peakViewerCount).toBe(0);
    expect(store.totalViewCount).toBe(890);

    store.resetViewerStats();
    expect(store.viewerStatsVideoId).toBe("");
    expect(store.totalViewCount).toBe(0);
  });
});
