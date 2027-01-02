import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { setActivePinia, createPinia } from "pinia";
import {
  shouldAcceptBridgeMessage,
  normalizeBridgeChatPayload,
  parseViewerCountText,
  shouldAcceptBridgeMeta,
  shouldApplyBridgeLiveTitle,
} from "../utils/chatBridgeUtils";
import {
  buildCustomerDirectory,
  extractQuickCommandQuery,
  filterCustomerSuggestions,
  applyCustomerSuggestion,
} from "../utils/quickCommandAutocomplete";
import { useNicknameStore } from "../stores/nickname";
import { createChatBridgeRelayServer } from "../../chrome-extension-chat-bridge/relay-server.mjs";

describe("Chrome Extension Chat Bridge utilities", () => {
  it("guards unauthenticated, demo board, and active YouTube API auto-duplicates", () => {
    expect(
      shouldAcceptBridgeMessage({
        payload: { text: "12", mode: "auto" },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: false,
        isAuthenticated: false,
      }),
    ).toEqual({ ok: false, reason: "unauthenticated" });

    expect(
      shouldAcceptBridgeMessage({
        payload: { text: "12", mode: "auto" },
        currentVideoId: "demo",
        isYouTubeApiConnected: false,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: false, reason: "no_active_board" });

    expect(
      shouldAcceptBridgeMessage({
        payload: { text: "12", mode: "auto" },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: true,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: false, reason: "youtube_api_active" });

    // Manual click-to-send still works even when API is active
    expect(
      shouldAcceptBridgeMessage({
        payload: { text: "12", mode: "click" },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: true,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: true, reason: "ok" });

    // Manual Board Mode (API disconnected) accepts Auto relay
    expect(
      shouldAcceptBridgeMessage({
        payload: { text: "12", mode: "auto" },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: false,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: true, reason: "ok" });
  });

  it("normalizes YouTube DOM chat payloads with UC channelId, microsecond timestamps, and runs", () => {
    const usec = String(Date.UTC(2026, 11, 30, 13, 15, 0) * 1000);
    const item = normalizeBridgeChatPayload({
      id: "LCC.EhwKGkN",
      text: " 12 เอาค่ะ ",
      authorName: "@kwang_123",
      channelId: "UC1234567890abcdefghijkl",
      avatar: "https://yt3.ggpht.com/avatar.jpg",
      isChatOwner: false,
      isChatModerator: false,
      publishedAt: usec,
      runs: [{ text: "12 เอาค่ะ" }],
    });

    expect(item).toEqual({
      id: "LCC.EhwKGkN",
      snippet: {
        displayMessage: "12 เอาค่ะ",
        publishedAt: "2026-12-30T13:15:00.000Z",
        textMessageDetails: { messageText: "12 เอาค่ะ" },
        messageRuns: [{ text: "12 เอาค่ะ" }],
      },
      authorDetails: {
        channelId: "UC1234567890abcdefghijkl",
        displayName: "@kwang_123",
        profileImageUrl: "https://yt3.ggpht.com/avatar.jpg",
        isChatOwner: false,
        isChatModerator: false,
      },
    });
  });

  it("falls back to @handle as channelId and strips unsafe avatar schemes", () => {
    const item = normalizeBridgeChatPayload(
      {
        id: "msg_2",
        text: "ส่งเลย",
        authorName: "@somrit_99",
        channelId: "",
        avatar: "javascript:alert(1)",
      },
      { nowMs: Date.UTC(2026, 11, 30, 14, 0, 0) },
    );

    expect(item.authorDetails.channelId).toBe("@somrit_99");
    expect(item.authorDetails.profileImageUrl).toBe("");
    expect(item.snippet.publishedAt).toBe("2026-12-30T14:00:00.000Z");
  });

  it("ships a valid MV3 manifest and all declared extension files & icons", () => {
    const extRoot = path.resolve(process.cwd(), "chrome-extension-chat-bridge");
    const manifestPath = path.join(extRoot, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

    expect(manifest.manifest_version).toBe(3);
    expect(fs.existsSync(path.join(extRoot, manifest.background.service_worker))).toBe(true);
    expect(fs.existsSync(path.join(extRoot, manifest.action.default_popup))).toBe(true);
    for (const iconPath of Object.values(manifest.icons)) {
      expect(fs.existsSync(path.join(extRoot, iconPath))).toBe(true);
    }
    for (const cs of manifest.content_scripts) {
      for (const jsFile of cs.js) {
        expect(fs.existsSync(path.join(extRoot, jsFile))).toBe(true);
      }
    }

    // Regression guards for real-live audit findings (#1-#4)
    const headerSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/Header.vue"),
      "utf8",
    );
    expect(headerSrc).toContain('"system/activeVideoTitle": finalTitle');
    expect(headerSrc).toContain("async function finishManualLive()");

    const readerSrc = fs.readFileSync(path.join(extRoot, "youtube-chat-reader.js"), "utf8");
    expect(readerSrc).toContain("function isStreamMismatched()");
    expect(readerSrc).toContain("if (isStreamMismatched()) return false;");

    const webBridgeSrc = fs.readFileSync(path.join(extRoot, "manowzab-bridge.js"), "utf8");
    expect(webBridgeSrc).toContain("shipping|history|address|photos|banner");

    const bgSrc = fs.readFileSync(path.join(extRoot, "background.js"), "utf8");
    expect(bgSrc).toContain("return mainTabs.length > 0 ? mainTabs[0] : null;");
  });
});

describe("Quick Command Customer Autocomplete", () => {
  const dir = buildCustomerDirectory({
    nicknames: {
      UC_KWANG: { nick: "พี่กวาง", realName: "@kwang_123" },
      UC_SOMRIT: { nick: "สมฤทธิ์", realName: "@somrit_99" },
    },
    deliveryByNormKey: {
      พี่กวาง: { name: "พี่กวาง", totalSpent: 4200 },
      สมฤทธิ์: { name: "สมฤทธิ์", totalSpent: 1500 },
    },
    addressBook: {
      มะระ: { customerName: "มะระ" },
    },
  });

  it("extracts customer name query while ignoring pure numbers and cancel commands", () => {
    expect(extractQuickCommandQuery("12 กว")).toEqual({ prefix: "12 ", query: "กว" });
    expect(extractQuickCommandQuery("14 15 @som")).toEqual({ prefix: "14 15 ", query: "@som" });
    expect(extractQuickCommandQuery("สมฤ")).toEqual({ prefix: "", query: "สมฤ" });
    expect(extractQuickCommandQuery("12")).toEqual({ prefix: "12", query: "" });
    expect(extractQuickCommandQuery("ยกเลิก 8")).toEqual({ prefix: "ยกเลิก 8", query: "" });
    expect(extractQuickCommandQuery("สมฤทธิ์ ส่งเลย").query).toBe("");
  });

  it("matches customers by Thai nickname or @handle and applies selection cleanly", () => {
    const byNick = filterCustomerSuggestions(dir, "กว");
    expect(byNick[0].name).toBe("พี่กวาง");
    expect(byNick[0].primaryHandle).toBe("@kwang_123");

    const byHandle = filterCustomerSuggestions(dir, "@som");
    expect(byHandle[0].name).toBe("สมฤทธิ์");

    expect(applyCustomerSuggestion("12 กว", "พี่กวาง")).toBe("12 พี่กวาง");
    expect(applyCustomerSuggestion("14 15 @som", "สมฤทธิ์")).toBe("14 15 สมฤทธิ์");
    expect(applyCustomerSuggestion("สมฤ", "สมฤทธิ์")).toBe("สมฤทธิ์ ");
  });
});

describe("nicknameStore @handle reverse-lookup", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("resolves nickname & phonetic by @handle even when stored only under UC... channelId", () => {
    const store = useNicknameStore();
    store.nicknames = {
      UC_KWANG_01: {
        nick: "พี่กวาง",
        realName: "@Kwang_Shop",
        phonetic: "พี่กวางคนสวย",
      },
      plain_corrupt: {
        nick: "ชื่อผิด",
      },
    };
    store.rebuildHandleIndex(store.nicknames);

    expect(store.hasNickname("@kwang_shop", "@kwang_shop")).toBe(true);
    expect(store.getNickname("@kwang_shop", "@kwang_shop")).toBe("พี่กวาง");
    expect(store.getPhoneticName("@kwang_shop", "@kwang_shop")).toBe("พี่กวางคนสวย");

    // Plain names on synthetic/manual UIDs must NEVER be hijacked
    expect(store.hasNickname("manual", "plain_corrupt")).toBe(false);
    expect(store.getNickname("manual", "plain_corrupt")).toBe("plain_corrupt");
  });
});

describe("Cross-Profile Local Relay Server (relay-server.mjs)", () => {
  it("delivers YouTube chat from Profile A to Profile B long-poll instantaneously with mode & board ACK sync", async () => {
    const server = createChatBridgeRelayServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      // 1. Profile B registers active Manowzab board ACK
      const ackRes = await fetch(`${base}/ack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: { currentVideoId: "GACOlp6MsQY", isConnected: false, needsBoard: false },
        }),
      }).then((r) => r.json());
      expect(ackRes.manowzabOnline).toBe(true);
      expect(ackRes.lastWebappAck.currentVideoId).toBe("GACOlp6MsQY");

      // 2. Profile B starts long-polling for new chats (since=0)
      const pollPromise = fetch(`${base}/poll?since=0&timeout=3000`).then((r) => r.json());

      // 3. Profile A sends a live chat message from YouTube Studio
      const sendRes = await fetch(`${base}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            id: "yt_cross_1",
            text: "12 เอาค่ะ",
            authorName: "@kwang_123",
            channelId: "UC_KWANG",
            mode: "auto",
          },
        }),
      }).then((r) => r.json());

      expect(sendRes.ok).toBe(true);
      expect(sendRes.delivered).toBe(1);
      expect(sendRes.via).toBe("relay");

      // 4. Profile B receives it immediately from long-poll
      const pollData = await pollPromise;
      expect(pollData.ok).toBe(true);
      expect(pollData.messages).toHaveLength(1);
      expect(pollData.messages[0].payload.authorName).toBe("@kwang_123");
      expect(pollData.messages[0].payload.text).toBe("12 เอาค่ะ");
      expect(pollData.status.sentCount).toBe(1);

      // 5. Mode sync & count reset across profiles
      const modeRes = await fetch(`${base}/mode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "click" }),
      }).then((r) => r.json());
      expect(modeRes.mode).toBe("click");

      const resetRes = await fetch(`${base}/reset`, { method: "POST" }).then((r) => r.json());
      expect(resetRes.sentCount).toBe(0);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("preserves strict FIFO chronological order for concurrent buyer bursts via /chat-batch", async () => {
    const server = createChatBridgeRelayServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      await fetch(`${base}/ack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: { currentVideoId: "LIVE_TONIGHT", needsBoard: false } }),
      });

      const pollPromise = fetch(`${base}/poll?since=0&timeout=3000`).then((r) => r.json());

      const baseTs = Date.UTC(2026, 11, 30, 14, 0, 0);
      const burst = [
        { id: "m1", text: "12", authorName: "@buyer1", publishedAt: baseTs, domSeq: 1, mode: "auto" },
        { id: "m2", text: "12", authorName: "@buyer2", publishedAt: baseTs, domSeq: 2, mode: "auto" },
        { id: "m3", text: "12", authorName: "@buyer3", publishedAt: baseTs + 10, domSeq: 3, mode: "auto" },
        { id: "m4", text: "12", authorName: "@buyer4", publishedAt: baseTs + 10, domSeq: 4, mode: "auto" },
        { id: "m5", text: "12", authorName: "@buyer5", publishedAt: baseTs + 25, domSeq: 5, mode: "auto" },
      ];

      const batchRes = await fetch(`${base}/chat-batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloads: burst }),
      }).then((r) => r.json());

      expect(batchRes.ok).toBe(true);
      expect(batchRes.count).toBe(5);
      expect(batchRes.delivered).toBe(5);

      const pollData = await pollPromise;
      expect(pollData.messages.map((m) => m.payload.id)).toEqual(["m1", "m2", "m3", "m4", "m5"]);
      expect(pollData.messages.map((m) => m.seq)).toEqual([1, 2, 3, 4, 5]);

      // 6. Test POST /meta instant wakeup for live title & concurrent viewers
      const metaPollPromise = fetch(`${base}/poll?since=5&timeout=3000`).then((r) => r.json());
      const metaRes = await fetch(`${base}/meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            videoId: "GACOlp6MsQY",
            title: "🔴 ไลฟ์สดมะนาวแซ่บคืนนี้",
            concurrent: 94,
            isLive: true,
            source: "youtube-studio",
          },
        }),
      }).then((r) => r.json());
      expect(metaRes.latestMeta.concurrent).toBe(94);
      expect(metaRes.latestMeta.title).toBe("🔴 ไลฟ์สดมะนาวแซ่บคืนนี้");

      const metaPoll = await metaPollPromise;
      expect(metaPoll.status.latestMeta.concurrent).toBe(94);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

describe("Bridge Live Metadata (Viewers + Real Title, API stays primary)", () => {
  it("parses Thai and English concurrent viewer strings accurately", () => {
    expect(parseViewerCountText("กำลังดูอยู่ 92 คน")).toBe(92);
    expect(parseViewerCountText("1,234 watching now")).toBe(1234);
    expect(parseViewerCountText("1.5K watching")).toBe(1500);
    expect(parseViewerCountText("1.2 พัน คนกำลังดู")).toBe(1200);
    expect(parseViewerCountText(87)).toBe(87);
    expect(parseViewerCountText("ไม่มีตัวเลข")).toBeNull();
  });

  it("defers strictly to official YouTube API when connected and enforces Video ID lock", () => {
    expect(
      shouldAcceptBridgeMeta({
        payload: { videoId: "GACOlp6MsQY", concurrent: 88 },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: true,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: false, reason: "youtube_api_active" });

    expect(
      shouldAcceptBridgeMeta({
        payload: { videoId: "OTHER123456", concurrent: 88 },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: false,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: false, reason: "video_id_mismatch" });

    expect(
      shouldAcceptBridgeMeta({
        payload: { videoId: "GACOlp6MsQY", concurrent: 88 },
        currentVideoId: "GACOlp6MsQY",
        isYouTubeApiConnected: false,
        isAuthenticated: true,
      }),
    ).toEqual({ ok: true, reason: "ok" });
  });

  it("replaces placeholder manual title with real YouTube title without overwriting custom titles", () => {
    expect(
      shouldApplyBridgeLiveTitle("ไลฟ์สด 2 ม.ค. 70 (โหมดสำรอง)", "🔴 ไลฟ์สดมะนาวแซ่บคืนนี้", "GACOlp6MsQY"),
    ).toBe(true);
    expect(
      shouldApplyBridgeLiveTitle("รอกระแสข้อมูล...", "🔴 ไลฟ์สดมะนาวแซ่บคืนนี้", "GACOlp6MsQY"),
    ).toBe(true);
    expect(
      shouldApplyBridgeLiveTitle("ไลฟ์สด 2 ม.ค. 70 (โหมดสำรอง)", "YouTube Studio", "GACOlp6MsQY"),
    ).toBe(false);
    expect(
      shouldApplyBridgeLiveTitle("ชื่อที่แอดมินตั้งเอง", "🔴 ไลฟ์สดมะนาวแซ่บคืนนี้", "GACOlp6MsQY"),
    ).toBe(false);
  });
});
