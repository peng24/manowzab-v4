import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";

if (typeof globalThis.localStorage === "undefined") {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}
import { useChatProcessor } from "../composables/useChatProcessor";
import { useStockStore } from "../stores/stock";
import { useSystemStore } from "../stores/system";
import {
  parseIntentDetails,
  extractCustomerSelfName,
  extractAdminCustomerName,
  parseShippingDateFromMessage,
  isHoldOnlyRequest,
  isReadyToShipSignal,
} from "../utils/chatParserUtils";
import {
  extractQueriedItemIds,
  resolveSmartAnswer,
} from "../utils/smartAnswerUtils";

// In-memory Firebase DB + hooks for real Pinia stockStore + useChatProcessor integration tests
const mem = vi.hoisted(() => ({
  dbData: {},
  writes: [],
  toasts: [],
  chats: [],
  onBeforeTx: null,
  failNextUpdate: false,
  deliveryByNormKey: {},
  nickHas: true,
  nickValue: "ลูกค้าทดสอบ",
  banned: false,
}));

function getAtPath(obj, pathStr) {
  const parts = String(pathStr || "").split("/").filter(Boolean);
  let cur = obj;
  for (const part of parts) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

function setAtPath(obj, pathStr, val) {
  const parts = String(pathStr || "").split("/").filter(Boolean);
  if (parts.length === 0) return;
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (val === null || val === undefined) delete cur[last];
  else cur[last] = JSON.parse(JSON.stringify(val));
}

vi.mock("firebase/database", () => ({
  ref: (_db, path) => ({ path: path || "" }),
  runTransaction: vi.fn(async (refObj, updater) => {
    if (mem.onBeforeTx) {
      const override = await mem.onBeforeTx(refObj.path);
      if (override === "fail") {
        throw new Error("simulated_tx_failure");
      }
    }
    const existing = getAtPath(mem.dbData, refObj.path);
    const cloned = existing === undefined ? null : JSON.parse(JSON.stringify(existing));
    const next = updater(cloned);
    if (next === undefined) {
      return { committed: false, snapshot: { val: () => existing ?? null } };
    }
    setAtPath(mem.dbData, refObj.path, next);
    mem.writes.push({ op: "tx", path: refObj.path, value: next });
    return { committed: true, snapshot: { val: () => next } };
  }),
  update: vi.fn(async (refObj, payload) => {
    if (mem.failNextUpdate) {
      mem.failNextUpdate = false;
      throw new Error("simulated_update_failure");
    }
    mem.writes.push({ op: "update", path: refObj.path, payload });
    const current = getAtPath(mem.dbData, refObj.path) || {};
    setAtPath(mem.dbData, refObj.path, { ...current, ...payload });
  }),
  push: vi.fn(async (refObj, payload) => {
    mem.writes.push({ op: "push", path: refObj.path, payload });
  }),
  set: vi.fn(async (refObj, payload) => {
    mem.writes.push({ op: "set", path: refObj.path, payload });
    setAtPath(mem.dbData, refObj.path, payload);
  }),
  remove: vi.fn(async (refObj) => {
    mem.writes.push({ op: "remove", path: refObj.path });
    setAtPath(mem.dbData, refObj.path, null);
  }),
  get: vi.fn(async (refObj) => {
    const val = getAtPath(mem.dbData, refObj.path);
    return { exists: () => val !== undefined && val !== null, val: () => val ?? null };
  }),
  onValue: vi.fn(() => () => {}),
  onChildAdded: vi.fn(() => () => {}),
  query: vi.fn((r) => r),
  limitToLast: vi.fn(() => ({})),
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
    resolveDeliveryUid: vi.fn(async (uid, name) => uid || `cust_${name}`),
    syncDeliveryCustomerForOwner: vi.fn().mockResolvedValue(),
  };
});
vi.mock("../utils/logger", () => ({ logger: new Proxy({}, { get: () => vi.fn() }) }));
vi.mock("sweetalert2", () => ({
  default: {
    mixin: () => ({
      fire: vi.fn((opts) => {
        mem.toasts.push(opts);
      }),
    }),
    fire: vi.fn((opts) => {
      mem.toasts.push(opts);
    }),
  },
}));
vi.mock("../stores/chat", () => ({
  useChatStore: () => ({
    seenMessageIds: {},
    sendMessageToFirebase: vi.fn(async (videoId, payload) => {
      mem.chats.push({ videoId, ...payload });
    }),
  }),
}));
vi.mock("../stores/nickname", () => ({
  useNicknameStore: () => ({
    nicknames: {},
    hasNickname: vi.fn(() => mem.nickHas),
    getNickname: vi.fn(() => mem.nickValue),
    getPhoneticName: vi.fn((_uid, name) => name),
  }),
}));
vi.mock("../stores/voiceLearning", () => ({
  useVoiceLearningStore: () => ({ initVoicePatterns: vi.fn(), triggerSelfLearning: vi.fn() }),
}));
vi.mock("../stores/blacklist", () => ({
  useBlacklistStore: () => ({ isBanned: () => mem.banned, banUser: vi.fn(), unbanUser: vi.fn() }),
}));
vi.mock("../stores/customer", () => ({
  useCustomerStore: () => ({
    addressBook: {},
    get deliveryByNormKey() {
      return mem.deliveryByNormKey;
    },
  }),
}));

let processor;
let stockStore;
let systemStore;
let seq = 0;

function seedStock(videoId, items) {
  mem.dbData.stock = mem.dbData.stock || {};
  mem.dbData.stock[videoId] = JSON.parse(JSON.stringify(items));
  if (systemStore.currentVideoId === videoId) {
    stockStore.stockData = JSON.parse(JSON.stringify(items));
  }
}

async function sendChat(text, { admin = false, uid = "user-1", displayName = null } = {}) {
  const name = displayName || (admin ? "Manowzab" : "ลูกค้าทดสอบ");
  const p = processor.processMessage({
    id: `wave-${++seq}`,
    snippet: { displayMessage: text, publishedAt: new Date().toISOString() },
    authorDetails: { channelId: uid, displayName: name, isChatOwner: admin },
  });
  await vi.advanceTimersByTimeAsync(90);
  await p;
  return mem.chats.at(-1) || null;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T20:00:00+07:00"));
  vi.clearAllMocks();
  setActivePinia(createPinia());

  mem.dbData = {};
  mem.writes = [];
  mem.toasts = [];
  mem.chats = [];
  mem.onBeforeTx = null;
  mem.failNextUpdate = false;
  mem.deliveryByNormKey = {};
  mem.nickHas = true;
  mem.nickValue = "ลูกค้าทดสอบ";
  mem.banned = false;

  systemStore = useSystemStore();
  systemStore.currentVideoId = "live-A";
  systemStore.shippingCycle = "today";
  systemStore.isSoundOn = false;

  stockStore = useStockStore();
  stockStore.stockSize = 100;
  processor = useChatProcessor();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Wave 1 (P0): Wrong-Item / Wrong-Person Cancel Protection", () => {
  function seedCustomerThreeItems() {
    const now = Date.now();
    seedStock("live-A", {
      12: { owner: "ลูกค้าทดสอบ", uid: "user-1", time: now - 20000, queue: [] },
      15: { owner: "ลูกค้าทดสอบ", uid: "user-1", time: now - 20000, queue: [] },
      99: { owner: "ลูกค้าทดสอบ", uid: "user-1", time: now - 10000, queue: [] },
    });
  }

  it.each(["ยกเลิก #15", "ยกเลิกรายการที่ 15", "ไม่เอาตัวที่ 15", "ขอยกเลิกเบอร์ 15 ค่ะ"])(
    "cancels ONLY #15 (never latest #99) for: %s",
    async (text) => {
      seedCustomerThreeItems();
      await sendChat(text);
      expect(mem.dbData.stock["live-A"][15]).toBeUndefined();
      expect(mem.dbData.stock["live-A"][12]?.owner).toBe("ลูกค้าทดสอบ");
      expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
    },
  );

  it.each(["ยกเลิก 999", "ยกเลิก 0"])(
    "does NOT fall back to cancelling latest #99 on invalid ID: %s",
    async (text) => {
      seedCustomerThreeItems();
      await sendChat(text);
      expect(mem.dbData.stock["live-A"][12]?.owner).toBe("ลูกค้าทดสอบ");
      expect(mem.dbData.stock["live-A"][15]?.owner).toBe("ลูกค้าทดสอบ");
      expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
    },
  );

  it.each([
    "เน็ตหลุด",
    "สัญญาณหลุด",
    "เสียงหลุด",
    "ไลฟ์หลุด",
    "เมื่อกี้หลุดค่ะ",
    "โอนผ่านธนาคารแล้วค่ะ",
    "ผ่านไปแล้ว",
    "ถ้าหลุดรับ 15",
    "ถ้าหลุดเอา 15",
    "ถ้าหลุดขอ 15",
    "จอง 15 ถ้าหลุด",
    "ไม่รับปลายทางค่ะ",
    "ฝากไว้ก่อนยังไม่รับนะคะ",
    "ไม่ผ่าน",
    "ผ่าน",
    "ขอผ่านค่ะ",
    "ผ่านก่อน",
    "ผ่านโลด",
  ])("never cancels latest #99 on non-cancel context: %s", async (text) => {
    seedCustomerThreeItems();
    await sendChat(text);
    expect(mem.dbData.stock["live-A"][12]?.owner).toBe("ลูกค้าทดสอบ");
    expect(mem.dbData.stock["live-A"][15]?.owner).toBe("ลูกค้าทดสอบ");
    expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
  });

  it.each(["ไม่ยกเลิก 15", "ไม่ต้องยกเลิก 15", "ไม่ยกเลิกค่ะ"])(
    "respects negated cancellation and preserves #15 and #99: %s",
    async (text) => {
      seedCustomerThreeItems();
      await sendChat(text);
      expect(mem.dbData.stock["live-A"][15]?.owner).toBe("ลูกค้าทดสอบ");
      expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
    },
  );

  it("pauses conflicting dual intent (จอง 15 ไม่เอา 12) instead of deleting #15", async () => {
    seedCustomerThreeItems();
    await sendChat("จอง 15 ไม่เอา 12");
    expect(mem.dbData.stock["live-A"][15]?.owner).toBe("ลูกค้าทดสอบ");
    expect(mem.dbData.stock["live-A"][12]?.owner).toBe("ลูกค้าทดสอบ");
    expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
  });

  it.each(["15 ผ่าน", "12 15 ผ่านค่ะ"])(
    "handles numbered ผ่าน without falling back to #99: %s",
    async (text) => {
      seedCustomerThreeItems();
      await sendChat(text);
      expect(mem.dbData.stock["live-A"][15]).toBeUndefined();
      expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
    },
  );

  it.each(["ยกเลิก 12 กับ 15", "ยกเลิก 12 และ 15", "12 กับ 15 ยกเลิก", "ยกเลิก 12 15"])(
    "cancels BOTH #12 and #15 while preserving #99: %s",
    async (text) => {
      seedCustomerThreeItems();
      await sendChat(text);
      expect(mem.dbData.stock["live-A"][12]).toBeUndefined();
      expect(mem.dbData.stock["live-A"][15]).toBeUndefined();
      expect(mem.dbData.stock["live-A"][99]?.owner).toBe("ลูกค้าทดสอบ");
    },
  );

  it("admin multi-cancel with conjunction (มะระ ยกเลิก 12 กับ 15) cancels both of มะระ's items", async () => {
    const now = Date.now();
    seedStock("live-A", {
      12: { owner: "มะระ", uid: "proxy-mara", time: now - 20000, queue: [] },
      15: { owner: "มะระ", uid: "proxy-mara", time: now - 20000, queue: [] },
    });
    await sendChat("มะระ ยกเลิก 12 กับ 15", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock["live-A"][12]).toBeUndefined();
    expect(mem.dbData.stock["live-A"][15]).toBeUndefined();
  });

  it("deduplicates admin ยกเลิก 12 12 so promoted queue member ข is NOT deleted", async () => {
    const now = Date.now();
    seedStock("live-A", {
      12: {
        owner: "ก",
        uid: "u-a",
        time: now - 20000,
        queue: [{ owner: "ข", uid: "u-b", time: now - 15000 }],
      },
    });
    await sendChat("ยกเลิก 12 12", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock["live-A"][12]?.owner).toBe("ข");
    expect(mem.dbData.stock["live-A"][12]?.queue).toEqual([]);
  });
});

describe("Wave 2 (P0): Shipping Questions, Negations, Dates, Hold-Release & Buy+Ship", () => {
  const deliveryWrites = () => mem.writes.filter((w) => w.path.startsWith("delivery_customers/"));
  const readyWrites = () => mem.writes.filter((w) => w.path.startsWith("system/shipping/"));

  it.each([
    "ส่งวันนี้ไหมคะ",
    "ส่งพรุ่งนี้ไหมคะ",
    "ส่งวันเสาร์ไหมคะ",
    "ส่งวันที่ 15 ไหม",
    "ส่งวันนี้หรือพรุ่งนี้",
    "ส่งวันนี้หรือยังคะ",
    "โอนแล้วไหม",
    "ส่งได้เลยไหมคะ",
  ])("treats direct shipping question as QUESTION with ZERO writes: %s", async (text) => {
    const chat = await sendChat(text);
    expect(chat.type).toBe("question");
    expect(deliveryWrites()).toHaveLength(0);
    expect(readyWrites()).toHaveLength(0);
  });

  it.each([
    "ไม่ส่งวันนี้",
    "ยังไม่พร้อมส่ง",
    "ยังไม่ได้ส่งเลย",
    "ยังไม่ได้โอนเลยค่ะ",
    "ยังไม่ส่งเลย",
    "ไม่ต้องส่งเลย",
    "ฝากไว้ก่อนแต่ส่งพรุ่งนี้",
  ])("blocks deliveryDate and ready flag on shipping negations/holds: %s", async (text) => {
    await sendChat(text);
    expect(deliveryWrites()).toHaveLength(0);
    expect(readyWrites()).toHaveLength(0);
  });

  it.each([
    "ยอดเยี่ยม",
    "พร้อมดูแล้ว",
    "พร้อมแล้วค่ะ",
    "ค่าส่ง 50 บาท",
    "เลขพัสดุ",
    "ส่งมาให้ดูหน่อย",
    "ส่งให้พี่ดู",
    "ส่งให้ดู",
    "น้องมะนาว ที่ใส่โชว์ตัวใหญ่ส่งในไลท์ให้พี่ดูในไลท์หน่อยค่ะ",
    "เอาเสื้อกล้ามตัวสีส้มที่อยู่ข้างหน้า",
    "วันนี้ได้รับสินค้าแล้วจ้า พอส่งมาสวยมากแฮปปี้เลยจ้า",
  ])("does NOT set ready flag or deliveryDate on non-shipping chat/review: %s", async (text) => {
    await sendChat(text);
    expect(deliveryWrites()).toHaveLength(0);
    expect(readyWrites()).toHaveLength(0);
  });

  it.each([
    "ส่งได้เลย",
    "ส่งได้เลยค่ะ",
    "ส่งได้ค่ะ",
    "ถ้าน้องนาวสะดวกสามารถรวมที่ฝากไว้แล้วจัดส่งได้เลยค่ะ",
  ])("schedules deliveryDate=2026-12-14 AND marks ready for: %s", async (text) => {
    expect(isHoldOnlyRequest(text)).toBe(false);
    expect(isReadyToShipSignal(text, new Date("2026-12-14T20:00:00+07:00"))).toBe(true);
    await sendChat(text);
    expect(deliveryWrites().at(-1)?.payload?.deliveryDate).toBe("2026-12-14");
    expect(readyWrites().some((w) => w.payload?.ready === true)).toBe(true);
  });

  it("parses dd/mm, dd/mm/yyyy (BE), and Thai full dates accurately and rejects invalid 31 ก.พ.", async () => {
    const refDate = new Date("2026-12-14T20:00:00+07:00");
    expect(parseShippingDateFromMessage("ส่ง 14/01/2570", refDate).date).toEqual(new Date(2027, 0, 14));
    expect(parseShippingDateFromMessage("ส่ง 31/12", refDate).date).toEqual(new Date(2026, 11, 31));
    expect(parseShippingDateFromMessage("ส่งวันที่ 1/1", refDate).date).toEqual(new Date(2027, 0, 1));
    expect(parseShippingDateFromMessage("ส่งวันที่ 25 ธันวาคม 2569", refDate).date).toEqual(new Date(2026, 11, 25));

    const bad = parseShippingDateFromMessage("ส่ง 31 ก.พ.", refDate);
    expect(bad.invalidDate).toBe(true);
    expect(bad.date).toBeNull();

    await sendChat("ส่ง 31 ก.พ.");
    expect(deliveryWrites()).toHaveLength(0);
  });

  it.each(["ส่ง 12 ชุด", "ส่ง 12 คู่", "ส่ง 20 บาท", "นาวส่งแค่14ตัวก่อน", "ส่ง 14 ตัวก่อน"])(
    "does NOT misparse unit count/price or partial-count request as shipping date: %s",
    async (text) => {
      await sendChat(text);
      expect(deliveryWrites()).toHaveLength(0);
    },
  );

  it("preserves existing labelPrinted state when deliveryDate is unchanged and warns on write failure", async () => {
    mem.deliveryByNormKey["user-1"] = {
      name: "ลูกค้าทดสอบ",
      status: "pending",
      deliveryDate: "2026-12-14",
      labelPrinted: true,
    };
    await sendChat("ส่งได้เลย");
    expect(deliveryWrites().at(-1)?.payload?.labelPrinted).toBeUndefined();

    // Simulate Firebase update failure -> must NOT show success toast
    mem.toasts = [];
    mem.failNextUpdate = true;
    await sendChat("ส่งเลย");
    expect(mem.toasts.some((t) => t.icon === "error")).toBe(true);
    expect(mem.toasts.some((t) => t.icon === "success" && String(t.title).includes("เพิ่มรอบส่ง"))).toBe(false);
  });

  it("books item(s) FIRST on combined รับ 15 ส่งเลยค่ะ / รับ 12 15 ส่งเลยค่ะ and then schedules shipping", async () => {
    await sendChat("รับ 15 ส่งเลยค่ะ");
    expect(mem.dbData.stock["live-A"]?.[15]?.owner).toBe("ลูกค้าทดสอบ");
    expect(deliveryWrites().at(-1)?.payload?.deliveryDate).toBe("2026-12-14");
    expect(readyWrites().some((w) => w.payload?.ready === true)).toBe(true);
  });

  it("warns and skips auto-ship when combined รับ 15 ส่งเลยค่ะ only gets queued", async () => {
    seedStock("live-A", { 15: { owner: "คนอื่น", uid: "u-other", time: Date.now(), queue: [] } });
    await sendChat("รับ 15 ส่งเลยค่ะ");
    expect(mem.dbData.stock["live-A"][15].queue[0]?.owner).toBe("ลูกค้าทดสอบ");
    expect(deliveryWrites()).toHaveLength(0);
    expect(mem.toasts.some((t) => t.icon === "warning")).toBe(true);
  });
});

describe("Wave 3 (P0): Live Switch Race Condition Protection", () => {
  it("pins #12 to live-A and stops before writing #15 or chat into live-B when live switches mid multi-buy", async () => {
    mem.onBeforeTx = async (txPath) => {
      if (txPath === "stock/live-A/12") {
        // Switch active video to live-B while #12 transaction is in flight!
        systemStore.currentVideoId = "live-B";
      }
    };
    await sendChat("12 15");
    expect(mem.dbData.stock["live-A"]?.[12]?.owner).toBe("ลูกค้าทดสอบ");
    expect(mem.dbData.stock["live-B"]).toBeUndefined();
    expect(mem.chats.some((c) => c.videoId === "live-B")).toBe(false);
    expect(mem.toasts.some((t) => t.icon === "warning" && String(t.title).includes("สลับไลฟ์"))).toBe(true);
  });
});

describe("Wave 4 (P1): Try-On, อก Fix, Attached-Polite Multi-Buy, Admin Guards & Truthful Feedback", () => {
  it.each(["นาวใส่รายการที่2ให้พี่ดูอีกรอบ", "รายการที่ 12 ใส่ให้พี่ดูหน่อย", "ใส่รายการที่ 12 ให้พี่ดู"])(
    "treats try-on show request as TRY_ITEM in question tab (NEVER books): %s",
    async (text) => {
      expect(parseIntentDetails(text).type).toBe("TRY_ITEM");
      const chat = await sendChat(text);
      expect(mem.dbData.stock?.["live-A"]).toBeUndefined();
      expect(chat.type).toBe("question");
    },
  );

  it.each([
    "เอาเสื้อกล้าม 15",
    "รับเสื้อกล้าม 15",
    "เมื่อกี้รับ 15",
    "เอาเสื้อกันหนาว 15",
    "ขอคิวต่อ 15",
  ])("books #15 under sender's OWN displayName (never fake name): %s", async (text) => {
    await sendChat(text);
    expect(mem.dbData.stock["live-A"]?.[15]?.owner).toBe("ลูกค้าทดสอบ");
  });

  it.each(["15 นาที", "15 วัน", "ยาว-28"])("never books time units or length specs: %s", async (text) => {
    await sendChat(text);
    expect(mem.dbData.stock?.["live-A"]).toBeUndefined();
  });

  it.each([
    ["รับ 12,15ค่ะ", [12, 15]],
    ["รับ12และ15ค่ะ", [12, 15]],
    ["12 15ค่ะ", [12, 15]],
    ["12 12", [12]],
  ])("parses attached-polite and deduplicated multi-buy accurately: %s", async (text, ids) => {
    await sendChat(text);
    for (const id of ids) {
      expect(mem.dbData.stock["live-A"]?.[id]?.owner).toBe("ลูกค้าทดสอบ");
    }
  });

  it("blocks admin raw-text fallbacks from creating fake customers (22 ค่ะ, 22 ขอบคุณค่ะ, 22 สีดำ, 12 15 ขอบคุณค่ะ, ส่งเลยค่ะ ขอบคุณค่ะ, เอาเเค่ 22, เอาแค่ ๒๒)", async () => {
    await sendChat("ส่งเลยค่ะ ขอบคุณค่ะ", { admin: true, uid: "admin-1" });
    expect(mem.writes.some((w) => w.path.startsWith("delivery_customers/"))).toBe(false);

    for (const msg of ["22 ค่ะ", "เอาเเค่ 22", "เอาแค่ ๒๒", "เอาเเค่ ๒๒"]) {
      mem.dbData = {};
      await sendChat(msg, { admin: true, uid: "admin-1" });
      expect(mem.dbData.stock["live-A"]?.[22]?.owner).toBe("แอดมิน");
    }

    mem.dbData = {};
    await sendChat("12 15 ขอบคุณค่ะ", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock["live-A"]?.[12]?.owner).toBe("แอดมิน");
    expect(mem.dbData.stock["live-A"]?.[15]?.owner).toBe("แอดมิน");

    mem.dbData = {};
    await sendChat("22 ขอบคุณค่ะ", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock?.["live-A"]?.[22]?.owner).toBeUndefined();
    mem.dbData = {};
    await sendChat("22 สีดำ", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock?.["live-A"]?.[22]?.owner).toBeUndefined();
  });

  it("reports truthful multi-buy Toast when #12 is queued and #15 fails transaction", async () => {
    seedStock("live-A", { 12: { owner: "คนอื่น", uid: "u-other", time: Date.now(), queue: [] } });
    mem.onBeforeTx = async (txPath) => (txPath === "stock/live-A/15" ? "fail" : null);
    await sendChat("12 15");
    expect(mem.toasts.some((t) => String(t.title).includes("เข้าคิว 12") && String(t.title).includes("ล้มเหลว 15"))).toBe(true);
    expect(mem.toasts.some((t) => t.icon === "success" && String(t.title).includes("ตัดรหัส 12, 15"))).toBe(false);
  });
});

describe("Wave 5 (P2): Admin Notes, สวัสดื Guard, Multi-Item Smart Answer & Question Tab", () => {
  it("handles admin notes and query proxy names (อิ๋ว แถม, พี่กวาง ยังอยู่ไหม/ที่อยู่ราวด้านหลัง, 18 ขอดูหน่อย มะระ, จบไลฟ์โทรแจ้งยอดด้วย)", async () => {
    const c1 = await sendChat("อิ๋ว แถม", { admin: true, uid: "admin-1" });
    expect(c1).toMatchObject({ type: "note", proxyCustomerName: "อิ๋ว" });

    expect(extractAdminCustomerName("พี่กวาง ดสื้อโชวไหล่สีชมพูโอรส ยังอยู่ไหม")).toBe("พี่กวาง");
    expect(extractAdminCustomerName("พี่กวาง ที่อยู่ราวด้านหลังใช่ไหม")).toBe("พี่กวาง");
    expect(extractAdminCustomerName("18 ขอดูหน่อย มะระ")).toBe("มะระ");

    const cStop = await sendChat("จบไลฟ์โทรแจ้งยอดด้วย", { admin: true, uid: "admin-1" });
    expect(cStop.detectionMethod).not.toBe("admin-stopword");
    expect(mem.writes.some((w) => w.path.startsWith("delivery_customers/"))).toBe(false);
  });

  it("never auto-learns สวัสดืค่ะ as a customer nickname", async () => {
    mem.nickHas = false;
    expect(extractCustomerSelfName("สวัสดืค่ะ")).toBeNull();
    await sendChat("สวัสดืค่ะ", { uid: "new-user-1", displayName: "@newuser" });
    expect(mem.writes.some((w) => w.path.startsWith("nicknames/"))).toBe(false);
  });

  it("supports multi-item Smart Answer queries (17,18 อกเท่าไรคะ / 44 46 อกเท่าไหร่) while ignoring อก 44 มีไหม", () => {
    expect(extractQueriedItemIds("17,18 อกเท่าไรคะ")).toEqual([17, 18]);
    expect(extractQueriedItemIds("44 46 อกเท่าไหร่")).toEqual([44, 46]);
    expect(extractQueriedItemIds("อก 44 มีไหม")).toEqual([]);

    const ans = resolveSmartAnswer(
      { text: "17,18 อกเท่าไรคะ", displayName: "ศรัญญา", uid: "u-1" },
      {
        stockData: {
          17: { owner: null, price: 60, details: "อก 42" },
          18: { owner: "นิรชา", price: 80, details: "อก 46" },
        },
      },
    );
    expect(ans).toMatchObject({ category: "item", itemId: 17, itemIds: [17, 18] });
    expect(ans.headline).toContain("#17");
    expect(ans.headline).toContain("#18");
    expect(ans.pills).toHaveLength(2);
  });

  it("routes try-skip messages (นาวใส่31ให้ดูหน่อย / มะลิ ใส่38ให้ดูหน่อย) into question tab", async () => {
    const c1 = await sendChat("นาวใส่31ให้ดูหน่อย");
    expect(c1.type).toBe("question");
    const c2 = await sendChat("มะลิ ใส่38ให้ดูหน่อย", { admin: true, uid: "admin-1" });
    expect(c2.type).toBe("question");
    expect(c2.proxyCustomerName).toBe("มะลิ");
  });
});

describe("Wave D (Historical 36-Live Audit + Customer Typing Habit Coverage)", () => {
  it.each([
    "แม่อก 44 จ้าแต่ไว้ใส่นอน",
    "ปกติใส่อก 46 ค่ะ",
    "ตัวนี้อก 48 ค่ะ",
    "17 กับ 35 เหมือนกันไม่ คะ",
    "19 ใส่ได้ไม่ คะ",
    "19 มีกระเป๋าเปล่า",
    "19 คอวีหรือคอกลม",
    "สีขาวหรือสีครีมคะ",
    "ผ้ายืดใหม่นะคะ",
    "ผ้ายืดใหม่ครับ",
    "น้ำตกที่ไหน",
  ])("treats historical bust-after-tone, spaced ไม่/ใหม่, เปล่า, and หรือ questions as QUESTION without booking: %s", async (text) => {
    expect(parseIntentDetails(text).type).toBe("QUESTION");
    const chat = await sendChat(text);
    expect(chat.type).toBe("question");
    expect(mem.dbData.stock?.["live-A"]).toBeUndefined();
  });

  it("preserves เอาตัวเมื่อกี้ as non-question general chat (no อก false positive)", () => {
    expect(parseIntentDetails("เอาตัวเมื่อกี้").type).toBe("UNKNOWN");
  });

  it("treats ไม่ใช่ค่ะ 12 as NEGATION without booking #12", async () => {
    expect(parseIntentDetails("ไม่ใช่ค่ะ 12")).toMatchObject({ type: "NEGATION", method: "negation-guard" });
    await sendChat("ไม่ใช่ค่ะ 12");
    expect(mem.dbData.stock?.["live-A"]?.[12]).toBeUndefined();
  });

  it.each([
    "19 ยืดใหม่ คะ",
    "19 ยืดใหม่คะ",
    "19 ยืดไม่ คะ",
    "19 ว่างไม่ คะ",
    "19 ยืดเปล่า",
    "19 ผ้าบางไม่ คะ",
  ])("never books or auto-learns fake nickname from numbered question: %s", async (text) => {
    mem.nickHas = false;
    expect(parseIntentDetails(text).type).toBe("QUESTION");
    expect(extractCustomerSelfName(text)).toBeNull();
    const chat = await sendChat(text, { uid: "new-user-q", displayName: "@jongkolsrichai51" });
    expect(chat.type).toBe("question");
    expect(mem.dbData.stock?.["live-A"]?.[19]).toBeUndefined();
    expect(mem.writes.some((w) => w.path.startsWith("nicknames/"))).toBe(false);
  });

  it("cancels #61 on attached pronoun cancel (61พี่ไม่รับนะ) while preserving admin target cancel (12 พี่กวาง ยกเลิก)", async () => {
    const now = Date.now();
    seedStock("live-A", {
      61: { owner: "ลูกค้าทดสอบ", uid: "user-1", time: now - 10000, queue: [] },
      12: { owner: "พี่กวาง", uid: "proxy-kwang", time: now - 10000, queue: [] },
    });

    expect(parseIntentDetails("61พี่ไม่รับนะ")).toMatchObject({ type: "CANCEL_ITEM", itemId: 61 });
    expect(parseIntentDetails("12 พี่กวาง ยกเลิก")).toMatchObject({
      type: "CANCEL_ITEM",
      itemId: 12,
      customerName: "พี่กวาง",
    });

    await sendChat("61พี่ไม่รับนะ");
    expect(mem.dbData.stock["live-A"][61]).toBeUndefined();

    await sendChat("12 พี่กวาง ยกเลิก", { admin: true, uid: "admin-1" });
    expect(mem.dbData.stock["live-A"][12]).toBeUndefined();
  });
});

describe("Session and buyer identity", () => {
  it("drops a late poll before it can borrow the active video", async () => {
    const pending = processor.processMessage({
      id: "old", snippet: { displayMessage: "26" },
      authorDetails: { channelId: "UCcustomerA", displayName: "A" },
    }, "old-video");
    await vi.advanceTimersByTimeAsync(100);
    await pending;
    expect(mem.writes).toHaveLength(0);
    expect(mem.chats).toHaveLength(0);
  });

  it("keeps same-name channels separate for queue and cancellation", async () => {
    await sendChat("26", { uid: "UCcustomerA" });
    await sendChat("26", { uid: "UCcustomerB" });
    expect(mem.dbData.stock["live-A"][26].queue[0].uid).toBe("UCcustomerB");
    await sendChat("ยกเลิก 26", { uid: "UCcustomerB" });
    expect(mem.dbData.stock["live-A"][26].uid).toBe("UCcustomerA");
    expect(mem.dbData.stock["live-A"][26].queue).toEqual([]);
  });

  it("keeps special commands tied to the verified channel role", async () => {
    mem.nickValue = "Admin";
    const row = await sendChat("สวัสดี", { displayName: "Admin" });
    expect(row.isAdmin).toBe(false);
    expect((await sendChat("สวัสดี", { admin: true })).isAdmin).toBe(true);
  });
});
