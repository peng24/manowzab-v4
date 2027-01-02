import { describe, it, expect, vi, beforeEach } from "vitest";
import { setActivePinia, createPinia } from "pinia";
import { createChatBridgeRelayServer } from "../../chrome-extension-chat-bridge/relay-server.mjs";
import {
  shouldAcceptBridgeMessage,
  normalizeBridgeChatPayload,
} from "../utils/chatBridgeUtils";
import { useNicknameStore } from "../stores/nickname";
import { useChatProcessor } from "../composables/useChatProcessor";

const mocks = vi.hoisted(() => ({
  stockData: {},
  sentChats: [],
  stock: null,
  chat: null,
  system: {
    currentVideoId: "E2E_LIVE_TONIGHT",
    shippingCycle: "today",
    isSoundOn: true,
    isConnected: false,
  },
  update: vi.fn().mockResolvedValue(),
  push: vi.fn().mockResolvedValue(),
}));

mocks.stock = {
  stockSize: 50,
  get stockData() {
    return mocks.stockData;
  },
  processOrder: vi.fn(async (itemId, displayName, uid, _avatar, _phonetic, _realName) => {
    const slot = mocks.stockData[itemId];
    if (!slot || !slot.owner) {
      mocks.stockData[itemId] = { owner: displayName, uid, queue: [], price: 60, time: Date.now() };
      return { success: true, action: "claimed" };
    }
    slot.queue = slot.queue || [];
    slot.queue.push({ owner: displayName, uid });
    return { success: true, action: "queued", queuePosition: slot.queue.length };
  }),
  processCancel: vi.fn(async (itemId, uid) => {
    const slot = mocks.stockData[itemId];
    if (!slot || slot.uid !== uid) return { success: false };
    const previousOwner = slot.owner;
    if (slot.queue && slot.queue.length > 0) {
      const next = slot.queue.shift();
      slot.owner = next.owner;
      slot.uid = next.uid;
      return { success: true, action: "promoted", previousOwner, newOwner: next.owner, newOwnerUid: next.uid };
    }
    delete mocks.stockData[itemId];
    return { success: true, action: "cleared", previousOwner };
  }),
  updateStockSize: vi.fn(),
  findMostRecentItemForUser: vi.fn(),
};

mocks.chat = {
  seenMessageIds: {},
  sendMessageToFirebase: vi.fn(async (_vid, msg) => {
    mocks.chat.seenMessageIds[msg.id] = true;
    mocks.sentChats.push(msg);
  }),
};

vi.mock("../stores/stock", () => ({ useStockStore: () => mocks.stock }));
vi.mock("../stores/chat", () => ({ useChatStore: () => mocks.chat }));
vi.mock("../stores/system", () => ({ useSystemStore: () => mocks.system }));
vi.mock("../stores/voiceLearning", () => ({ useVoiceLearningStore: () => ({}) }));
vi.mock("../stores/blacklist", () => ({ useBlacklistStore: () => ({ isBanned: () => false }) }));
vi.mock("../stores/customer", () => ({
  useCustomerStore: () => ({ addressBook: {}, deliveryByNormKey: {} }),
}));
vi.mock("../composables/useFirebase", () => ({ db: {} }));
vi.mock("../composables/useAudio", () => ({
  useAudio: () => ({ queueAudio: vi.fn(), playSfx: vi.fn(), resetVoice: vi.fn() }),
}));
vi.mock("../services/YouTubeLiveChat", () => ({ extractMessageRuns: () => null }));
vi.mock("../utils/deliverySync", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    resolveDeliveryUid: vi.fn().mockResolvedValue("delivery-e2e"),
  };
});
vi.mock("../utils/smartAnswerUtils", () => ({ isSmartQuestionText: () => false }));
vi.mock("../utils/logger", () => ({ logger: new Proxy({}, { get: () => vi.fn() }) }));
vi.mock("sweetalert2", () => ({ default: { mixin: () => ({ fire: vi.fn() }), fire: vi.fn() } }));
vi.mock("firebase/database", () => ({
  ref: (_db, path) => ({ path }),
  update: (...args) => mocks.update(...args),
  push: (...args) => mocks.push(...args),
  set: vi.fn().mockResolvedValue(),
  get: vi.fn().mockResolvedValue({ val: () => null }),
  onValue: vi.fn(),
  onChildAdded: vi.fn(),
  query: vi.fn(),
  limitToLast: vi.fn(),
}));

describe("End-to-End Backup Live Chat Pipeline (YouTube DOM -> Relay -> Bridge -> ChatProcessor)", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    mocks.stockData = {};
    mocks.sentChats = [];
    mocks.chat.seenMessageIds = {};
    mocks.system.currentVideoId = "E2E_LIVE_TONIGHT";
    mocks.system.isConnected = false;

    const nickStore = useNicknameStore();
    nickStore.nicknames = {
      UC_KWANG_01: { nick: "พี่กวาง", realName: "@kwang_shop", phonetic: "พี่กวาง" },
      UC_SOMRIT_99: { nick: "สมฤทธิ์", realName: "@somrit_99", phonetic: "คุณสมฤทธิ์" },
    };
    nickStore.rebuildHandleIndex(nickStore.nicknames);
  });

  it("processes a real competing-buyer live burst in exact FIFO order with @handle nickname matching, queuing, cancel-promotion, and shipping", async () => {
    const server = createChatBridgeRelayServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      // 1. Profile B (Manowzab Manual Board Mode) registers active board ACK
      const ack = await fetch(`${base}/ack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            currentVideoId: "E2E_LIVE_TONIGHT",
            isConnected: false,
            needsBoard: false,
            supportsBatch: true,
          },
        }),
      }).then((r) => r.json());
      expect(ack.manowzabOnline).toBe(true);

      // 2. Profile B starts long-poll
      const pollPromise = fetch(`${base}/poll?since=0&timeout=3000`).then((r) => r.json());

      // 3. Profile A (YouTube Studio Extension) sends an ordered burst of 5 customer messages
      const t0 = Date.now();
      const ytBatch = [
        // Customer 1: @kwang_shop (ONLY @handle, no UC... -> tests @handle reverse-lookup!)
        { id: "e2e_1", text: "12", authorName: "@kwang_shop", channelId: "@kwang_shop", publishedAt: t0, domSeq: 1, mode: "auto" },
        // Customer 2: @somrit_99 competes for #12 10ms later -> MUST queue #1 behind พี่กวาง
        { id: "e2e_2", text: "12", authorName: "@somrit_99", channelId: "UC_SOMRIT_99", publishedAt: t0 + 10, domSeq: 2, mode: "auto" },
        // Customer 3: New customer multi-buys 15 and 16
        { id: "e2e_3", text: "15 16", authorName: "@new_buyer88", channelId: "UC_NEW_88", publishedAt: t0 + 20, domSeq: 3, mode: "auto" },
        // Customer 1 cancels #12 -> MUST promote สมฤทธิ์ to owner of #12!
        { id: "e2e_4", text: "ยกเลิก 12", authorName: "@kwang_shop", channelId: "@kwang_shop", publishedAt: t0 + 30, domSeq: 4, mode: "auto" },
        // Customer 2 requests shipping
        { id: "e2e_5", text: "ส่งเลย", authorName: "@somrit_99", channelId: "UC_SOMRIT_99", publishedAt: t0 + 40, domSeq: 5, mode: "auto" },
      ];

      const postRes = await fetch(`${base}/chat-batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payloads: ytBatch }),
      }).then((r) => r.json());
      expect(postRes.delivered).toBe(5);

      // 4. Profile B receives ordered batch from Relay and feeds into real App.vue -> useChatProcessor
      const pollData = await pollPromise;
      expect(pollData.messages).toHaveLength(5);

      const { processMessage } = useChatProcessor();
      const promises = [];
      for (const entry of pollData.messages) {
        const decision = shouldAcceptBridgeMessage({
          payload: entry.payload,
          currentVideoId: mocks.system.currentVideoId,
          isYouTubeApiConnected: mocks.system.isConnected,
          isAuthenticated: true,
        });
        expect(decision.ok).toBe(true);
        const item = normalizeBridgeChatPayload(entry.payload);
        promises.push(processMessage(item, mocks.system.currentVideoId));
      }
      await Promise.all(promises);

      // 5. Verify exact chronological Firebase chat order (1 -> 2 -> 3 -> 4 -> 5)
      expect(mocks.sentChats.map((c) => c.id)).toEqual(["e2e_1", "e2e_2", "e2e_3", "e2e_4", "e2e_5"]);

      // 6. Verify @handle reverse-lookup resolved @kwang_shop -> พี่กวาง
      expect(mocks.sentChats[0].displayName).toBe("พี่กวาง");
      expect(mocks.sentChats[1].displayName).toBe("สมฤทธิ์");
      expect(mocks.sentChats[2].displayName).toBe("@new_buyer88");

      // 7. Verify stock outcome: #12 claimed by พี่กวาง, queued by สมฤทธิ์, cancelled by พี่กวาง -> promoted to สมฤทธิ์!
      expect(mocks.stockData[12].owner).toBe("สมฤทธิ์");
      expect(mocks.stockData[12].uid).toBe("UC_SOMRIT_99");
      expect(mocks.stockData[15].owner).toBe("@new_buyer88");
      expect(mocks.stockData[16].owner).toBe("@new_buyer88");

      // 8. Verify shipping intent detected on e2e_5
      expect(mocks.sentChats[4].type).toBe("shipping");
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
