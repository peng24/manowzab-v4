import { describe, it, expect, vi, afterEach } from "vitest";
import {
  YouTubeLiveChat,
  computeNextChatPollDelay,
  extractMessageRuns,
  isLiveChatEndedError,
} from "../services/YouTubeLiveChat";

describe("YouTubeLiveChat - extractMessageRuns", () => {
  it("extracts plain string from textMessageDetails", () => {
    const item = {
      snippet: {
        textMessageDetails: {
          messageText: "CF 25 จ้า",
        },
        displayMessage: "CF 25 จ้า",
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "CF 25 จ้า" }]);
  });

  it("extracts runs array with emojis", () => {
    const item = {
      snippet: {
        textMessageDetails: {
          messageText: [
            { text: "สวัสดีครับ " },
            { emoji: { emojiId: "custom_wave", image: { url: "https://example.com/wave.png" } } },
          ],
        },
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs.length).toBe(2);
    expect(runs[0].text).toBe("สวัสดีครับ ");
    expect(runs[1].emoji.emojiId).toBe("custom_wave");
  });

  it("extracts altText from superStickerDetails (e.g. YouTube greeting sticker)", () => {
    const item = {
      snippet: {
        type: "superStickerEvent",
        superStickerDetails: {
          superStickerMetadata: {
            altText: "ทักทาย",
          },
        },
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "ทักทาย" }]);
  });

  it("falls back to 'ส่งสติกเกอร์' if superSticker has no altText", () => {
    const item = {
      snippet: {
        type: "superStickerEvent",
        superStickerDetails: {},
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "ส่งสติกเกอร์" }]);
  });

  it("extracts userComment from superChatDetails", () => {
    const item = {
      snippet: {
        type: "superChatEvent",
        superChatDetails: {
          userComment: "ขอบคุณมากครับ",
        },
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "ขอบคุณมากครับ" }]);
  });

  it("extracts userComment from memberMilestoneChatDetails", () => {
    const item = {
      snippet: {
        type: "memberMilestoneChatEvent",
        memberMilestoneChatDetails: {
          userComment: "สมาชิก 6 เดือนแล้วจ้า",
        },
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "สมาชิก 6 เดือนแล้วจ้า" }]);
  });

  it("falls back to displayMessage if no specific details exist", () => {
    const item = {
      snippet: {
        displayMessage: "ทักทาย",
      },
    };
    const runs = extractMessageRuns(item);
    expect(runs).toEqual([{ text: "ทักทาย" }]);
  });
});

describe("YouTubeLiveChat - Fast Stream End Detection (offlineAt / liveChatEnded)", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("identifies liveChatEnded and liveChatNotFound API errors without confusing quotaExceeded", () => {
    expect(isLiveChatEndedError({
      code: 403,
      message: "The live chat is no longer live.",
      errors: [{ reason: "liveChatEnded" }],
    })).toBe(true);

    expect(isLiveChatEndedError({
      code: 404,
      message: "Chat not found",
      errors: [{ reason: "liveChatNotFound" }],
    })).toBe(true);

    expect(isLiveChatEndedError({
      code: 403,
      message: "The request cannot be completed because you have exceeded your quota.",
      errors: [{ reason: "quotaExceeded" }],
    })).toBe(false);
  });

  it("notifies onChatEnded and stops polling immediately on 403 liveChatEnded without rotating API keys", async () => {
    const chat = new YouTubeLiveChat(["key-1", "key-2"], 0);
    const onChatEnded = vi.fn();
    const onKeyRotate = vi.fn();
    chat.onChatEnded = onChatEnded;
    chat.onKeyRotate = onKeyRotate;
    chat.liveChatId = "chat-abc";
    chat.isPolling = true;
    chat.pollGeneration = 1;

    globalThis.fetch = vi.fn().mockResolvedValue({
      json: async () => ({
        error: {
          code: 403,
          message: "The live chat is no longer live.",
          errors: [{ reason: "liveChatEnded" }],
        },
      }),
    });

    await chat.loadChat(0, 1);

    expect(onChatEnded).toHaveBeenCalledTimes(1);
    expect(onChatEnded).toHaveBeenCalledWith({
      reason: "liveChatEnded",
      message: "The live chat is no longer live.",
    });
    expect(onKeyRotate).not.toHaveBeenCalled();
    expect(chat.isPolling).toBe(false);
    expect(chat.currentKeyIndex).toBe(0);
  });

  it("retries an unacknowledged item without repeating completed neighbors", async () => {
    const chat = new YouTubeLiveChat(["mock"]);
    chat.liveChatId = "room";
    chat.isPolling = true;
    const items = ["a", "b"].map(id => ({id, snippet: {publishedAt:"2026-12-01T10:00:00Z"}}));
    globalThis.fetch = vi.fn().mockResolvedValue({json: async () => ({ items })});
    chat.onMessage = vi.fn().mockRejectedValueOnce(new Error("transient")).mockResolvedValue(undefined);
    try {
      await chat.loadChat();
      clearTimeout(chat.timeoutId);
      await chat.loadChat();
      expect(chat.onMessage.mock.calls.map(([msg]) => msg.id)).toEqual(["a", "b", "a"]);
      expect(chat.failedDeliveries.size).toBe(0);
    } finally { chat.stopPolling(); }
  });

  it("processes final items first then notifies onChatEnded once when offlineAt is returned", async () => {
    const chat = new YouTubeLiveChat(["key-1"], 0);
    const events = [];
    chat.onMessage = vi.fn(() => events.push("message"));
    chat.onChatEnded = vi.fn((info) => events.push(`ended:${info.reason}`));
    chat.liveChatId = "chat-xyz";
    chat.isPolling = true;
    chat.pollGeneration = 1;
    chat.pollingInterval = 60000;

    globalThis.fetch = vi.fn().mockResolvedValue({
      json: async () => ({
        offlineAt: "2026-11-30T01:00:00.000Z",
        pollingIntervalMillis: 60000,
        items: [
          {
            id: "msg-last",
            snippet: { publishedAt: "2026-11-30T00:59:59.000Z", displayMessage: "ขอบคุณค่ะ" },
          },
        ],
      }),
    });

    await chat.loadChat(0, 1);
    chat.stopPolling();

    expect(events).toEqual(["message", "ended:offlineAt"]);
    expect(chat.onChatEnded).toHaveBeenCalledTimes(1);
  });

  it("enforces single-project 6s/8s adaptive polling floor and resets immediately when chat arrives", async () => {
    expect(computeNextChatPollDelay(2000, 0)).toBe(6000);
    expect(computeNextChatPollDelay(5000, 1)).toBe(6000);
    expect(computeNextChatPollDelay(5000, 2)).toBe(8000);
    expect(computeNextChatPollDelay(12000, 2)).toBe(12000);

    const chat = new YouTubeLiveChat(["single-project-key"], 0);
    chat.liveChatId = "chat-quota";
    chat.isPolling = true;
    chat.pollGeneration = 1;
    chat.onMessage = vi.fn().mockResolvedValue(undefined);

    const timeoutSpy = vi.spyOn(globalThis, "setTimeout");
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ json: async () => ({ pollingIntervalMillis: 3000, items: [] }) })
      .mockResolvedValueOnce({ json: async () => ({ pollingIntervalMillis: 3000, items: [] }) })
      .mockResolvedValueOnce({
        json: async () => ({
          pollingIntervalMillis: 3000,
          items: [{ id: "m1", snippet: { publishedAt: "2026-12-30T10:00:00Z", displayMessage: "12" } }],
        }),
      });

    try {
      await chat.loadChat(0, 1);
      clearTimeout(chat.timeoutId);
      expect(timeoutSpy).toHaveBeenLastCalledWith(expect.any(Function), 6000);

      await chat.loadChat(0, 1);
      clearTimeout(chat.timeoutId);
      expect(timeoutSpy).toHaveBeenLastCalledWith(expect.any(Function), 8000);

      await chat.loadChat(0, 1);
      clearTimeout(chat.timeoutId);
      expect(timeoutSpy).toHaveBeenLastCalledWith(expect.any(Function), 6000);
    } finally {
      chat.stopPolling();
    }
  });
});
