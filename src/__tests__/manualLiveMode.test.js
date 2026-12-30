import { describe, it, expect } from "vitest";
import {
  sanitizeManualVideoId,
  buildDefaultManualLiveTitle,
  buildManualHistoryPatch,
  buildAdminCommandChatItem,
} from "../utils/manualLiveMode";

describe("manualLiveMode utilities (YouTube API Fallback)", () => {
  describe("sanitizeManualVideoId", () => {
    it("extracts 11-char video IDs from standard, live, short, and youtu.be URLs", () => {
      expect(sanitizeManualVideoId("https://www.youtube.com/watch?v=GACOlp6MsQY")).toBe("GACOlp6MsQY");
      expect(sanitizeManualVideoId("https://www.youtube.com/live/GACOlp6MsQY?si=abc123")).toBe("GACOlp6MsQY");
      expect(sanitizeManualVideoId("https://youtu.be/GACOlp6MsQY?t=12")).toBe("GACOlp6MsQY");
      expect(sanitizeManualVideoId("https://youtube.com/shorts/GACOlp6MsQY")).toBe("GACOlp6MsQY");
    });

    it("accepts plain video IDs and custom alphanumeric/underscore/dash board IDs", () => {
      expect(sanitizeManualVideoId("  GACOlp6MsQY  ")).toBe("GACOlp6MsQY");
      expect(sanitizeManualVideoId("live_2026_12_30-night")).toBe("live_2026_12_30-night");
    });

    it("rejects empty strings and Firebase-illegal key characters", () => {
      expect(sanitizeManualVideoId("")).toBe("");
      expect(sanitizeManualVideoId("   ")).toBe("");
      expect(sanitizeManualVideoId("bad.key")).toBe("");
      expect(sanitizeManualVideoId("bad#key")).toBe("");
      expect(sanitizeManualVideoId("bad$key")).toBe("");
      expect(sanitizeManualVideoId("bad/key")).toBe("");
      expect(sanitizeManualVideoId("bad[0]")).toBe("");
    });
  });

  describe("buildDefaultManualLiveTitle", () => {
    it("formats Thai Buddhist Era short date with fallback marker", () => {
      const sample = new Date(2026, 11, 30, 20, 0, 0); // 30 Dec 2026 -> BE 2569 -> 69
      expect(buildDefaultManualLiveTitle(sample)).toBe("ไลฟ์สด 30 ธ.ค. 69 (โหมดสำรอง)");
    });
  });

  describe("buildManualHistoryPatch", () => {
    it("populates defaults when history entry does not exist yet", () => {
      const now = new Date(2026, 11, 30, 20, 0, 0).getTime();
      const patch = buildManualHistoryPatch(null, { stockSize: 70, nowMs: now });
      expect(patch).toEqual({
        title: "ไลฟ์สด 30 ธ.ค. 69 (โหมดสำรอง)",
        timestamp: now,
        stockSize: 70,
        totalSales: 0,
      });
    });

    it("preserves existing title, timestamp, stockSize, and totalSales non-destructively", () => {
      const existing = {
        title: "ไลฟ์สดชุดเดรสคืนนี้",
        timestamp: 1700000000000,
        stockSize: 100,
        totalSales: 4850,
      };
      const patch = buildManualHistoryPatch(existing, {
        title: "ชื่อใหม่ไม่ควรทับ",
        stockSize: 50,
        nowMs: 1799999999999,
      });
      expect(patch).toEqual({});
    });

    it("fills only missing fields when existing history is partial", () => {
      const patch = buildManualHistoryPatch(
        { title: "ไลฟ์เดิม", totalSales: 1200 },
        { stockSize: 60, nowMs: 1790000000000 },
      );
      expect(patch).toEqual({
        timestamp: 1790000000000,
        stockSize: 60,
      });
    });
  });

  describe("buildAdminCommandChatItem", () => {
    it("returns null for blank or whitespace-only text", () => {
      expect(buildAdminCommandChatItem("")).toBeNull();
      expect(buildAdminCommandChatItem("   \n\t  ")).toBeNull();
    });

    it("builds a YouTube-compatible admin item with owner and moderator privileges", () => {
      const nowMs = Date.UTC(2026, 11, 30, 13, 0, 0);
      const item = buildAdminCommandChatItem("  12 พี่กวาง  ", { id: "cmd_1", nowMs });
      expect(item).toEqual({
        id: "cmd_1",
        snippet: {
          displayMessage: "12 พี่กวาง",
          publishedAt: new Date(nowMs).toISOString(),
        },
        authorDetails: {
          channelId: "UC_ADMIN_MANUAL",
          displayName: "แอดมิน (คีย์ด่วน)",
          profileImageUrl: "",
          isChatOwner: true,
          isChatModerator: true,
        },
      });
    });
  });
});
