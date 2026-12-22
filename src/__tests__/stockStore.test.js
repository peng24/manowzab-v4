import { describe, it, expect, beforeEach, vi } from "vitest";
import { setActivePinia, createPinia } from "pinia";
import { useStockStore } from "../stores/stock";

// Mock window and Audio Context for celebration audio
if (typeof window === "undefined") {
  global.window = global;
}

// Mock localStorage if running in Node environment
if (typeof localStorage === "undefined" || !localStorage.getItem) {
  const store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); }
  };
}

// Mock Firebase Realtime Database methods
vi.mock("firebase/database", () => ({
  ref: vi.fn(),
  onValue: vi.fn((ref, callback) => {
    // Execute callback with empty snapshot to simulate Firebase initial load
    callback({ val: () => ({}) });
    return vi.fn();
  }),
  set: vi.fn().mockResolvedValue(true),
  get: vi.fn().mockResolvedValue({ val: () => null }),
  update: vi.fn().mockResolvedValue(true),
  remove: vi.fn().mockResolvedValue(true),
  runTransaction: vi.fn().mockResolvedValue({ committed: true }),
}));

// Mock Firebase config
vi.mock("../composables/useFirebase", () => ({
  db: {}
}));

describe("Stock Store", () => {
  beforeEach(() => {
    // ✅ Always reset Pinia environment before each test case
    setActivePinia(createPinia());
  });

  it("initializes with default stock size", () => {
    const stockStore = useStockStore();
    expect(stockStore.stockSize).toBeGreaterThan(0);
    expect(stockStore.stockData).toEqual({});
  });

  it("allows setting stock size and updating state", () => {
    const stockStore = useStockStore();
    stockStore.stockSize = 100;
    expect(stockStore.stockSize).toBe(100);
  });

  it("resets milestones upon new connection", () => {
    const stockStore = useStockStore();
    stockStore.milestones = { fifty: true, eighty: true, hundred: true };
    stockStore.connectToStock("test_video_123");
    expect(stockStore.milestones).toEqual({ fifty: false, eighty: false, hundred: false });
  });

  describe("totalSales computed property", () => {
    it("calculates total sales for sold items with valid prices", () => {
      const stockStore = useStockStore();
      expect(stockStore.totalSales).toBe(0);

      stockStore.stockData = {
        1: { owner: "อุไรวรรณ", price: 60 },
        2: { owner: null, price: 50 }, // empty card, not sold
        3: { owner: "พี่ศรัญญา", price: "60" }, // string price
        4: { owner: "", price: 80 }, // empty owner, not sold
        18: { owner: "ปอ", price: 60 },
        19: { owner: "ปอ" }, // sold but price not set yet
      };

      // 60 + 60 + 60 = 180
      expect(stockStore.totalSales).toBe(180);
    });

    it("handles empty or zero prices gracefully", () => {
      const stockStore = useStockStore();
      stockStore.stockData = {
        1: { owner: "ลูกค้า A", price: 0 },
        2: { owner: "ลูกค้า B", price: -10 },
        3: { owner: "ลูกค้า C", price: "invalid" },
      };
      expect(stockStore.totalSales).toBe(0);
    });
  });

  describe("findMostRecentItemForUser with 1-minute time limit", () => {
    it("returns latest item if booked within 1 minute (60,000 ms)", () => {
      const stockStore = useStockStore();
      const now = 1000000;
      stockStore.stockData = {
        5: { owner: "Somchai", uid: "user-1", time: now - 30000 } // booked 30s ago
      };

      const result = stockStore.findMostRecentItemForUser("user-1", "Somchai", 60000, now);
      expect(result).toBe(5);
    });

    it("returns null if latest booking was made more than 1 minute ago", () => {
      const stockStore = useStockStore();
      const now = 1000000;
      stockStore.stockData = {
        5: { owner: "Somchai", uid: "user-1", time: now - 70000 } // booked 70s ago (> 1 min)
      };

      const result = stockStore.findMostRecentItemForUser("user-1", "Somchai", 60000, now);
      expect(result).toBeNull();
    });

    it("returns the recent item when user has older and newer bookings", () => {
      const stockStore = useStockStore();
      const now = 1000000;
      stockStore.stockData = {
        10: { owner: "Somchai", uid: "user-1", time: now - 120000 }, // 2 mins ago
        15: { owner: "Somchai", uid: "user-1", time: now - 20000 }    // 20s ago
      };

      const result = stockStore.findMostRecentItemForUser("user-1", "Somchai", 60000, now);
      expect(result).toBe(15);
    });

    it("returns recent item when user is in queue within 1 minute", () => {
      const stockStore = useStockStore();
      const now = 1000000;
      stockStore.stockData = {
        20: { owner: "OtherUser", uid: "user-2", queue: [{ owner: "Somchai", uid: "user-1", time: now - 45000 }] }
      };

      const result = stockStore.findMostRecentItemForUser("user-1", "Somchai", 60000, now);
      expect(result).toBe(20);
    });
  });

  describe("processCancel() — Price Preservation & Owner Name Safety", () => {
    beforeEach(async () => {
      const { useSystemStore } = await import("../stores/system");
      useSystemStore().currentVideoId = "test_vid_cancel";
    });
    it("preserves item price when the sole owner cancels an item that has a price set", async () => {
      const { runTransaction } = await import("firebase/database");
      let transactionResult;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        transactionResult = updateFn({
          owner: "มะระ",
          uid: "user-1",
          price: 150,
          queue: [],
        });
        return { committed: true };
      });

      const stockStore = useStockStore();
      const res = await stockStore.processCancel(15, "user-1", "มะระ");
      expect(res.success).toBe(true);
      expect(res.previousOwner).toBe("มะระ");
      expect(transactionResult).toEqual({ price: 150 });
    });

    it("deletes item node (returns null) when sole owner cancels an item without price", async () => {
      const { runTransaction } = await import("firebase/database");
      let transactionResult;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        transactionResult = updateFn({
          owner: "มะระ",
          uid: "user-1",
          price: null,
          queue: [],
        });
        return { committed: true };
      });

      const stockStore = useStockStore();
      const res = await stockStore.processCancel(15, "user-1", "มะระ");
      expect(res.success).toBe(true);
      expect(res.previousOwner).toBe("มะระ");
      expect(transactionResult).toBeNull();
    });

    it("matches owner with honorific prefix ('พี่มะระ' vs 'มะระ') and refuses to cancel wrong owner ('กนกวรรณ' vs 'มะระ')", async () => {
      const { runTransaction } = await import("firebase/database");
      let txResultMismatch;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        txResultMismatch = updateFn({
          owner: "กนกวรรณ",
          uid: "user-kanok",
          price: 200,
          queue: [],
        });
        return { committed: true };
      });

      const stockStore = useStockStore();
      const mismatchRes = await stockStore.processCancel(12, null, "มะระ");
      expect(mismatchRes.previousOwner).toBeNull();
      expect(mismatchRes.cancelledFromQueue).toBe(false);
      expect(txResultMismatch.owner).toBe("กนกวรรณ");

      let txResultHonorific;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        txResultHonorific = updateFn({
          owner: "พี่มะระ",
          uid: "proxy-123",
          price: 200,
          queue: [],
        });
        return { committed: true };
      });

      const honorificRes = await stockStore.processCancel(12, null, "มะระ");
      expect(honorificRes.previousOwner).toBe("พี่มะระ");
      expect(honorificRes.previousUid).toBe("proxy-123");
      expect(txResultHonorific).toEqual({ price: 200 });

      // Preserve AI-synced price AND details when sole owner cancels
      let txResultAiDetails;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        txResultAiDetails = updateFn({
          owner: "ณิชา",
          uid: "UC_NICHA",
          price: 80,
          details: "อก 44 ยาว 25 สีขาว",
          queue: [],
        });
        return { committed: true };
      });
      await stockStore.processCancel(15, "UC_NICHA", "ณิชา");
      expect(txResultAiDetails).toEqual({ price: 80, details: "อก 44 ยาว 25 สีขาว" });
    });

    it("preserves previousUid and nextUid when promoting next person in queue", async () => {
      const { runTransaction } = await import("firebase/database");
      let txResult;
      runTransaction.mockImplementationOnce(async (_ref, updateFn) => {
        txResult = updateFn({
          owner: "สมชาย",
          uid: "UC_SOMCHAI",
          price: 180,
          queue: [{ owner: "สมศรี", uid: "UC_SOMSRI", time: 12345 }],
        });
        return { committed: true };
      });

      const stockStore = useStockStore();
      const res = await stockStore.processCancel(9, null, "สมชาย");
      expect(res.success).toBe(true);
      expect(res.previousOwner).toBe("สมชาย");
      expect(res.previousUid).toBe("UC_SOMCHAI");
      expect(res.nextOwner).toBe("สมศรี");
      expect(res.nextUid).toBe("UC_SOMSRI");
      expect(txResult.owner).toBe("สมศรี");
      expect(txResult.uid).toBe("UC_SOMSRI");
      expect(txResult.price).toBe(180);
    });

    it("clears stockData and awaits remove in clearAllStock()", async () => {
      const { remove } = await import("firebase/database");
      const stockStore = useStockStore();
      stockStore.stockData = {
        1: { owner: "วาศินา", uid: null, price: 100 },
        2: { owner: "วาศินา", uid: "UC_VASINA", price: 150 },
        3: { owner: "สมหญิง", uid: "UC_SOMYING", price: 200 },
      };

      await stockStore.clearAllStock();
      expect(remove).toHaveBeenCalled();
      expect(stockStore.stockData).toEqual({});
    });

    it("updates stock item price cleanly and preserves price in stockData", async () => {
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "test_vid_123";

      const stockStore = useStockStore();
      stockStore.stockData = {
        1: { owner: "ลูกค้า1", uid: "u1", price: null },
        2: { owner: null, uid: null, price: null },
      };

      await stockStore.updateStockPrice(1, 80, true);
      expect(stockStore.stockData[1].price).toBe(80);

      await stockStore.updateStockPrice(2, 120, true);
      expect(stockStore.stockData[2].price).toBe(120);
    });

    it("updates item data with price and preserves price when clearing owner", async () => {
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "test_vid_123";

      const stockStore = useStockStore();
      stockStore.stockData = {
        5: { owner: "สมหมาย", uid: "u5", price: 100 },
      };

      // Edit price to 150
      await stockStore.updateItemData(5, {
        owner: "สมหมาย",
        uid: "u5",
        price: 150,
      }, true);
      expect(stockStore.stockData[5].price).toBe(150);

      // Clear owner but keep price
      await stockStore.updateItemData(5, {
        owner: null,
        uid: null,
        price: 150,
        queue: null,
        time: null,
        source: null,
      }, true);
      expect(stockStore.stockData[5].owner).toBeNull();
      expect(stockStore.stockData[5].price).toBe(150);
    });
  });

  describe("updateStockSize & cross-device stockSize sync", () => {
    it("writes both settings/{videoId}/stockSize and settings/defaultStockSize atomically when live is active", async () => {
      const { ref: dbRef, update } = await import("firebase/database");
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "live_sync_01";

      dbRef.mockImplementation((_db, path) => ({ path }));
      update.mockClear();

      const stockStore = useStockStore();
      const res = await stockStore.updateStockSize(85);

      expect(res).toEqual({ ok: true, size: 85 });
      expect(stockStore.stockSize).toBe(85);
      expect(stockStore.defaultStockSize).toBe(85);
      expect(stockStore.hasRemoteStockSize).toBe(true);
      expect(update).toHaveBeenCalledWith(
        { path: "settings" },
        { defaultStockSize: 85, "live_sync_01/stockSize": 85 },
      );
    });

    it("syncs settings/defaultStockSize even when no active live video is connected", async () => {
      const { ref: dbRef, update } = await import("firebase/database");
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "";

      dbRef.mockImplementation((_db, path) => ({ path }));
      update.mockClear();

      const stockStore = useStockStore();
      const res = await stockStore.updateStockSize(60);

      expect(res).toEqual({ ok: true, size: 60 });
      expect(stockStore.stockSize).toBe(60);
      expect(update).toHaveBeenCalledWith(
        { path: "settings" },
        { defaultStockSize: 60 },
      );
    });

    it("clamps stockSize to 300, rejects invalid values, and rolls back on write error", async () => {
      const { ref: dbRef, update } = await import("firebase/database");
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "live_clamp";

      dbRef.mockImplementation((_db, path) => ({ path }));

      const stockStore = useStockStore();
      expect(await stockStore.updateStockSize(0)).toEqual({ ok: false, error: "invalid_size" });
      expect(await stockStore.updateStockSize(-5)).toEqual({ ok: false, error: "invalid_size" });

      const clamped = await stockStore.updateStockSize(999);
      expect(clamped).toEqual({ ok: true, size: 300 });
      expect(stockStore.stockSize).toBe(300);

      update.mockRejectedValueOnce(new Error("network_down"));
      const failed = await stockStore.updateStockSize(120);
      expect(failed.ok).toBe(false);
      expect(stockStore.stockSize).toBe(300);
    });

    it("syncs all devices from settings/defaultStockSize when a new live has no stockSize yet", async () => {
      const { ref: dbRef, onValue } = await import("firebase/database");
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "brand_new_live";

      const listeners = {};
      dbRef.mockImplementation((_db, path) => ({ path }));
      onValue.mockImplementation((refObj, cb) => {
        listeners[refObj.path] = cb;
        return vi.fn();
      });

      const stockStore = useStockStore();
      stockStore.initDefaultStockSizeListener();
      stockStore.connectToStock("brand_new_live");

      // Remote default stockSize arrives = 75
      listeners["settings/defaultStockSize"]({ val: () => 75 });
      expect(stockStore.stockSize).toBe(75);

      // Brand-new live has null stockSize -> keeps shared default 75
      listeners["settings/brand_new_live/stockSize"]({ val: () => null });
      expect(stockStore.stockSize).toBe(75);
      expect(stockStore.hasRemoteStockSize).toBe(false);

      // Another device changes live stockSize to 90 -> updates immediately
      listeners["settings/brand_new_live/stockSize"]({ val: () => "90" });
      expect(stockStore.stockSize).toBe(90);
      expect(stockStore.hasRemoteStockSize).toBe(true);
    });

    it("preserves defaultStockSize and lastStockSize when updateDefault is false (auto-expand)", async () => {
      const { ref: dbRef, update } = await import("firebase/database");
      const { useSystemStore } = await import("../stores/system");
      const systemStore = useSystemStore();
      systemStore.currentVideoId = "live_auto_expand";

      dbRef.mockImplementation((_db, path) => ({ path }));
      update.mockClear();

      const stockStore = useStockStore();
      await stockStore.updateStockSize(50);
      expect(stockStore.defaultStockSize).toBe(50);

      update.mockClear();
      const res = await stockStore.updateStockSize(70, "live_auto_expand", { updateDefault: false });
      expect(res).toEqual({ ok: true, size: 70 });
      expect(stockStore.stockSize).toBe(70);
      expect(stockStore.defaultStockSize).toBe(50);
      expect(update).toHaveBeenCalledWith(
        { path: "settings" },
        { "live_auto_expand/stockSize": 70 },
      );
    });
  });
});

