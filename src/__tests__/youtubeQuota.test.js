import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";
import {
  YOUTUBE_QUOTA_DAILY_LIMIT,
  getCurrentYoutubeQuotaDate,
  getNextYoutubeResetTimestamp,
  getNextYoutubeResetLabel,
  formatThaiQuotaDate,
  normalizeYoutubeUsage,
  getYoutubeQuotaStatus,
  formatEstimatedLiveTime,
} from "../utils/youtubeQuota";

if (typeof localStorage === "undefined" || !localStorage.getItem) {
  let store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
}

vi.mock("firebase/database", () => ({
  ref: vi.fn((_db, path) => ({ path })),
  onValue: vi.fn(() => vi.fn()),
  get: vi.fn().mockResolvedValue({ exists: () => false, val: () => ({}) }),
  set: vi.fn().mockResolvedValue(true),
  update: vi.fn().mockResolvedValue(true),
  runTransaction: vi.fn().mockResolvedValue({ committed: true }),
  onDisconnect: vi.fn(() => ({ remove: vi.fn() })),
}));

vi.mock("../composables/useFirebase", () => ({
  db: {},
}));

describe("YouTube Quota Utilities", () => {
  it("resolves Pacific Time daily key across PST and PDT reset boundaries", () => {
    // 2026-12-30 14:59 Bangkok (UTC+7) == 2026-12-29 23:59 PST
    expect(getCurrentYoutubeQuotaDate(new Date("2026-12-30T14:59:00+07:00"))).toBe("2026-12-29");
    // 2026-12-30 15:00 Bangkok (UTC+7) == 2026-12-30 00:00 PST
    expect(getCurrentYoutubeQuotaDate(new Date("2026-12-30T15:00:00+07:00"))).toBe("2026-12-30");
    // 2026-07-15 13:59 Bangkok (UTC+7) == 2026-07-14 23:59 PDT
    expect(getCurrentYoutubeQuotaDate(new Date("2026-07-15T13:59:00+07:00"))).toBe("2026-07-14");
    // 2026-07-15 14:00 Bangkok (UTC+7) == 2026-07-15 00:00 PDT
    expect(getCurrentYoutubeQuotaDate(new Date("2026-07-15T14:00:00+07:00"))).toBe("2026-07-15");
  });

  it("computes next Pacific midnight reset timestamp, Thai label, and Thai date", () => {
    const nowPst = new Date("2026-12-30T10:00:00+07:00"); // 2026-12-29 19:00 PST
    expect(getNextYoutubeResetTimestamp(nowPst)).toBe(
      new Date("2026-12-30T15:00:00+07:00").getTime()
    );
    expect(getNextYoutubeResetLabel(nowPst)).toContain("15:00 น. (เวลาไทย)");

    const nowPdt = new Date("2026-07-15T15:00:00+07:00"); // 2026-07-15 01:00 PDT
    expect(getNextYoutubeResetTimestamp(nowPdt)).toBe(
      new Date("2026-07-16T14:00:00+07:00").getTime()
    );
    expect(getNextYoutubeResetLabel(nowPdt)).toContain("14:00 น. (เวลาไทย)");

    expect(formatThaiQuotaDate("2026-12-30")).toContain("2569");
  });

  it("normalizes usage records and resets stale dates cleanly", () => {
    expect(
      normalizeYoutubeUsage(
        { date: "2026-12-29", used: 4200, liveChatCalls: 800, videoCalls: 150, channelCalls: 50 },
        "2026-12-30"
      )
    ).toEqual({
      date: "2026-12-30",
      used: 0,
      liveChatCalls: 0,
      videoCalls: 0,
      channelCalls: 0,
      updatedAt: 0,
    });

    expect(
      normalizeYoutubeUsage(
        { date: "2026-12-30", used: 1234.4, liveChatCalls: 240, videoCalls: 20, channelCalls: 14 },
        "2026-12-30"
      )
    ).toMatchObject({
      date: "2026-12-30",
      used: 1234,
      liveChatCalls: 240,
      videoCalls: 20,
      channelCalls: 14,
    });
  });

  it("computes ok / warn (70%) / danger (90%) levels and estimated live duration", () => {
    const date = "2026-12-30";
    expect(getYoutubeQuotaStatus({ date, used: 0 })).toMatchObject({
      dailyLimit: YOUTUBE_QUOTA_DAILY_LIMIT,
      used: 0,
      remaining: 10_000,
      percent: 0,
      level: "ok",
      estimatedMinutesLeft: 200,
    });
    expect(getYoutubeQuotaStatus({ date, used: 7_000 })).toMatchObject({
      level: "warn",
      isWarning: true,
      isNearLimit: false,
      remaining: 3_000,
      estimatedMinutesLeft: 60,
    });
    expect(getYoutubeQuotaStatus({ date, used: 9_000 })).toMatchObject({
      level: "danger",
      isNearLimit: true,
      remaining: 1_000,
      estimatedMinutesLeft: 20,
    });

    expect(formatEstimatedLiveTime(200)).toBe("~3 ชม. 20 น.");
    expect(formatEstimatedLiveTime(60)).toBe("~1 ชม.");
    expect(formatEstimatedLiveTime(45)).toBe("~45 น.");
    expect(formatEstimatedLiveTime(0)).toBe("โควตาใกล้เต็ม");
  });
});

describe("System Store - YouTube Quota Tracking & Host Role", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("accumulates liveChat/videos/channels usage and flushes atomically via runTransaction", async () => {
    const { runTransaction } = await import("firebase/database");
    vi.mocked(runTransaction).mockClear();

    const { useSystemStore } = await import("../stores/system");
    const store = useSystemStore();

    store.recordYoutubeUsage("liveChat", 5);
    store.recordYoutubeUsage("liveChat", 5);
    store.recordYoutubeUsage("videos", 1);
    store.recordYoutubeUsage("channels", 1);

    expect(store.youtubeUsage).toMatchObject({
      used: 12,
      liveChatCalls: 2,
      videoCalls: 1,
      channelCalls: 1,
    });
    expect(runTransaction).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(5000);
    expect(runTransaction).toHaveBeenCalledTimes(1);
    const updater = vi.mocked(runTransaction).mock.calls[0][1];
    const currentDate = getCurrentYoutubeQuotaDate();
    expect(
      updater({
        date: currentDate,
        used: 500,
        liveChatCalls: 90,
        videoCalls: 40,
        channelCalls: 10,
      })
    ).toMatchObject({
      date: currentDate,
      used: 512,
      liveChatCalls: 92,
      videoCalls: 41,
      channelCalls: 11,
    });
  });

  it("resets YouTube usage automatically on Pacific Time daily rollover", async () => {
    vi.setSystemTime(new Date("2026-12-30T10:00:00+07:00")); // PT 2026-12-29
    const { useSystemStore } = await import("../stores/system");
    const store = useSystemStore();

    store.recordYoutubeUsage("liveChat", 500);
    expect(store.youtubeUsage.used).toBe(500);

    // Still PT 2026-12-29 at 14:59 ICT
    expect(store.ensureCurrentYoutubeQuotaDate(new Date("2026-12-30T14:59:00+07:00"))).toBe(false);
    expect(store.youtubeUsage.used).toBe(500);

    // PT 2026-12-30 begins at 15:00 ICT
    expect(store.ensureCurrentYoutubeQuotaDate(new Date("2026-12-30T15:00:00+07:00"))).toBe(true);
    expect(store.youtubeUsage).toMatchObject({
      date: "2026-12-30",
      used: 0,
      liveChatCalls: 0,
      videoCalls: 0,
      channelCalls: 0,
    });
  });

  it("supports calibration and reset of daily YouTube quota", async () => {
    const { update } = await import("firebase/database");
    vi.mocked(update).mockClear();

    const { useSystemStore } = await import("../stores/system");
    const store = useSystemStore();

    await store.setYoutubeUsageCalibration(4321);
    expect(store.youtubeUsage.used).toBe(4321);
    expect(store.youtubeQuotaStatus.percent).toBe(43.2);
    expect(update).toHaveBeenCalledTimes(1);

    await store.resetYoutubeUsageDay();
    expect(store.youtubeUsage).toMatchObject({
      used: 0,
      liveChatCalls: 0,
      videoCalls: 0,
      channelCalls: 0,
    });
  });

  it("tracks activeHostId inside initHostListener so secondary devices know Host is active", async () => {
    const { onValue } = await import("firebase/database");
    vi.mocked(onValue).mockImplementation((_ref, cb) => {
      cb({ val: () => "other_host_device_123" });
      return vi.fn();
    });

    const { useSystemStore } = await import("../stores/system");
    const store = useSystemStore();
    store.initHostListener();

    expect(store.activeHostId).toBe("other_host_device_123");
    expect(store.isHost).toBe(false);
  });

  it("claims Host with onDisconnect cleanup, handles atomic releaseHost, and stops cleanly on takeover", async () => {
    const { onValue, update, runTransaction } = await import("firebase/database");
    vi.mocked(update).mockClear();
    vi.mocked(runTransaction).mockClear();

    let hostListenerCb = null;
    vi.mocked(onValue).mockImplementation((_ref, cb) => {
      hostListenerCb = cb;
      return vi.fn();
    });

    const { useSystemStore } = await import("../stores/system");
    const store = useSystemStore();
    store.initHostListener();

    const removeMock = vi.fn().mockResolvedValue(true);
    const cancelMock = vi.fn().mockResolvedValue(true);
    await store.claimHost(() => ({ remove: removeMock, cancel: cancelMock }));

    expect(store.isHost).toBe(true);
    expect(store.activeHostId).toBe(store.myDeviceId);
    expect(update).toHaveBeenCalledWith(expect.anything(), {
      "system/hostId": store.myDeviceId,
    });
    expect(removeMock).toHaveBeenCalledTimes(1);

    // Another device takes over Host -> local Host must drop, cancel stale onDisconnect, and emit hostTakeoverEvent
    hostListenerCb({ val: () => "dev_new_host_999" });
    expect(store.isHost).toBe(false);
    expect(store.activeHostId).toBe("dev_new_host_999");
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(store.hostTakeoverEvent).toMatchObject({ newHostId: "dev_new_host_999" });

    // Re-claim and verify atomic releaseHost only clears when currentValue matches myDeviceId
    const cancelMock2 = vi.fn().mockResolvedValue(true);
    await store.claimHost(() => ({ remove: vi.fn(), cancel: cancelMock2 }));
    await store.releaseHost();

    expect(store.isHost).toBe(false);
    expect(cancelMock2).toHaveBeenCalledTimes(1);
    expect(runTransaction).toHaveBeenCalledTimes(1);
    const txUpdater = vi.mocked(runTransaction).mock.calls[0][1];
    expect(txUpdater(store.myDeviceId)).toBe("");
    expect(txUpdater("someone_else")).toBeUndefined();
  });
});

describe("YouTubeLiveChat - API Usage Reporting", () => {
  it("reports 5 quota units per liveChatMessages.list poll via onApiUsage", async () => {
    const { YouTubeLiveChat } = await import("../services/YouTubeLiveChat");
    const chat = new YouTubeLiveChat(["test-key"]);
    chat.liveChatId = "chat-123";
    chat.isPolling = true;
    const onApiUsage = vi.fn();
    chat.onApiUsage = onApiUsage;

    const origFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [],
        pollingIntervalMillis: 6000,
        nextPageToken: "tok-1",
      }),
    });

    try {
      await chat.loadChat(0, chat.pollGeneration);
      expect(onApiUsage).toHaveBeenCalledWith("liveChat", 5);
    } finally {
      chat.stopPolling();
      global.fetch = origFetch;
    }
  });
});
