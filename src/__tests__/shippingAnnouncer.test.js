import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getShippingRequestedCustomers,
  getLiveSalesSummary,
  formatLiveSalesSummarySpeech,
  formatSpecialAreaSummarySpeech,
  announceShippingCustomers,
  resetShippingAnnouncementGuard,
  setLiveAddressBookCache,
} from "../utils/deliverySync";
import {
  extractSpecialAreaLabelFeeBaht,
  getFlashSpecialAreaFeeInfo,
  resolveCustomerAddressForSpecialCheck,
} from "../utils/flashSpecialAreas";

// Mock Firebase Realtime Database methods
vi.mock("firebase/database", () => ({
  ref: vi.fn((db, path) => path || "mock-ref"),
  get: vi.fn(),
  update: vi.fn().mockResolvedValue(true),
  remove: vi.fn().mockResolvedValue(true),
}));

// Mock Firebase config
vi.mock("../composables/useFirebase", () => ({
  db: {},
}));

// Mock useAudio
const mockQueueAudio = vi.fn();
vi.mock("../composables/useAudio", () => ({
  useAudio: () => ({
    queueAudio: mockQueueAudio,
    playSfx: vi.fn(),
    resetVoice: vi.fn(),
  }),
}));

// Mock system store
const mockSystemStore = {
  currentVideoId: "test-video-123",
  isSoundOn: true,
  shippingCycle: "2026-08-19",
};
vi.mock("../stores/system", () => ({
  useSystemStore: () => mockSystemStore,
}));

// Mock nickname store
const mockNicknameStore = {
  getPhoneticName: vi.fn((uid, name) => `คุณ${name}`),
};
vi.mock("../stores/nickname", () => ({
  useNicknameStore: () => mockNicknameStore,
}));

describe("Shipping Announcer (Live Finished Shipping Voice Announcements)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetShippingAnnouncementGuard();
    setLiveAddressBookCache(null);
    mockSystemStore.isSoundOn = true;
    mockSystemStore.shippingCycle = "2026-08-19";
  });

  describe("getShippingRequestedCustomers", () => {
    it("returns active customers filtered strictly by the specified shipping cycle date", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "cust-1": {
                name: "ปิ๊กกี้",
                deliveryDate: "2026-08-19",
                status: "pending",
                itemCount: 2,
              },
              "cust-2": {
                name: "สมศรี",
                deliveryDate: "2026-08-20", // Different date -> should NOT be included in 2026-08-19 cycle
                status: "pending",
                itemCount: 1,
              },
              "cust-3": {
                name: "รุ่งนภา",
                deliveryDate: null, // ฝากสินค้า (ยังไม่ระบุวัน) -> ไม่ควรอ่าน
                status: "pending",
                itemCount: 3,
              },
              "cust-4": {
                name: "สายใจ",
                deliveryDate: "2026-08-19",
                status: "done", // ส่งเสร็จแล้ว -> ไม่ควรอ่าน
                itemCount: 0,
              },
            }),
          });
        }
        return Promise.resolve({ val: () => ({}) });
      });

      // Target cycle: 2026-08-19
      const list = await getShippingRequestedCustomers("2026-08-19");

      expect(list.length).toBe(1);
      expect(list.map((c) => c.name)).toEqual(["ปิ๊กกี้"]);
    });

    it("returns all active customers when cycle is 'all'", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "cust-1": {
                name: "วันเพ็ญ ก้อนแก้ว",
                deliveryDate: "2026-08-22",
                status: "pending",
              },
              "cust-2": {
                name: "ธิดารัตน์",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "cust-3": {
                name: "เกษมศรี",
                deliveryDate: "2026-08-20",
                status: "pending",
              },
            }),
          });
        }
        return Promise.resolve({ val: () => ({}) });
      });

      const list = await getShippingRequestedCustomers("all");

      expect(list.length).toBe(3);
      expect(list.map((c) => c.name)).toEqual(["ธิดารัตน์", "เกษมศรี", "วันเพ็ญ ก้อนแก้ว"]);
    });

    it("excludes Admin accounts and only returns real customers", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "admin-uid": {
                name: "แอดมินมะนาว",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "admin-uid-2": {
                name: "Manowzab Admin",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "cust-real": {
                name: "พี่อ้อย",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
            }),
          });
        }
        return Promise.resolve({ val: () => ({}) });
      });

      const list = await getShippingRequestedCustomers("2026-08-19");

      expect(list.length).toBe(1);
      expect(list[0].name).toBe("พี่อ้อย");
    });
  });

  describe("announceShippingCustomers", () => {
    it("announces opening with cycle label, each customer name with delayAfter: 800, and closing remark", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "cust-1": {
                name: "ปิ๊กกี้",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "cust-2": {
                name: "สมศรี",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "cust-3": {
                name: "สายใจ",
                deliveryDate: "2026-08-25", // Other date
                status: "pending",
              },
            }),
          });
        }
        return Promise.resolve({ val: () => ({}) });
      });

      mockSystemStore.shippingCycle = "2026-08-19";

      await announceShippingCustomers("new-video-999", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(4);

      // 1. Opening announcement with success chime, cycle label, and 800ms pause
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        1,
        "success",
        "",
        "ไลฟ์จบแล้วค่ะ ขอแจ้งรายชื่อลูกค้าที่ให้จัดส่งรอบวันพุธ (19 ส.ค.) มีทั้งหมด 2 ท่าน มีดังนี้ค่ะ",
        { delayAfter: 800 }
      );

      // 2. First customer with 800ms spacing
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        2,
        null,
        "",
        "คนที่ 1 คุณปิ๊กกี้",
        { delayAfter: 800 }
      );

      // 3. Second customer with 800ms spacing
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        3,
        null,
        "",
        "คนที่ 2 คุณสมศรี",
        { delayAfter: 800 }
      );

      // 4. Closing remark with 500ms pause
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        4,
        null,
        "",
        "รวมทั้งหมด 2 ท่าน ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("announces fallback message when no customers requested shipping in current cycle", async () => {
      const { get } = await import("firebase/database");

      get.mockResolvedValue({ val: () => ({}) });

      await announceShippingCustomers("empty-video-000", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(1);
      expect(mockQueueAudio).toHaveBeenCalledWith(
        null,
        "",
        "ไลฟ์จบแล้วค่ะ ยังไม่มีรายชื่อลูกค้าที่แจ้งจัดส่งรอบวันพุธ (19 ส.ค.)ค่ะ ขอบคุณค่ะ",
        { delayAfter: 500 }
      );
    });

    it("respects sound toggle (isSoundOn: false)", async () => {
      mockSystemStore.isSoundOn = false;

      await announceShippingCustomers("sound-off-video", { force: true });

      expect(mockQueueAudio).not.toHaveBeenCalled();
    });

    it("announces total sales in Baht right after the shipping customer list", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "cust-1": {
                name: "ปิ๊กกี้",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
              "cust-2": {
                name: "สมศรี",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
            }),
          });
        }
        if (path === "stock/live-with-sales") {
          // Sparse array as returned by Firebase RTDB for numeric keys
          return Promise.resolve({
            val: () => [
              null,
              { owner: "ปิ๊กกี้", price: 80 },
              { owner: "สมศรี", price: "120" },
              { owner: null, price: 200 }, // Vacant item with price -> must NOT count
              { owner: "พี่นก", price: 1250 },
            ],
          });
        }
        return Promise.resolve({ val: () => null });
      });

      mockSystemStore.shippingCycle = "2026-08-19";

      await announceShippingCustomers("live-with-sales", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(5);
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        1,
        "success",
        "",
        "ไลฟ์จบแล้วค่ะ ขอแจ้งรายชื่อลูกค้าที่ให้จัดส่งรอบวันพุธ (19 ส.ค.) มีทั้งหมด 2 ท่าน มีดังนี้ค่ะ",
        { delayAfter: 800 }
      );
      expect(mockQueueAudio).toHaveBeenNthCalledWith(2, null, "", "คนที่ 1 คุณปิ๊กกี้", { delayAfter: 800 });
      expect(mockQueueAudio).toHaveBeenNthCalledWith(3, null, "", "คนที่ 2 คุณสมศรี", { delayAfter: 800 });
      expect(mockQueueAudio).toHaveBeenNthCalledWith(4, null, "", "รวมทั้งหมด 2 ท่านค่ะ", { delayAfter: 800 });
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        5,
        null,
        "",
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด สาม ชิ้น รวมเป็นเงิน หนึ่งพันสี่ร้อยห้าสิบ บาทค่ะ ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("still announces total sales in Baht when no customers requested shipping in current cycle", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({ val: () => ({}) });
        }
        if (path === "stock/hold-only-live") {
          return Promise.resolve({
            val: () => ({
              1: { owner: "พี่อ้อย", price: 100 },
              2: { owner: "พี่แดง", price: 150 },
            }),
          });
        }
        return Promise.resolve({ val: () => null });
      });

      await announceShippingCustomers("hold-only-live", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(2);
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        1,
        null,
        "",
        "ไลฟ์จบแล้วค่ะ ยังไม่มีรายชื่อลูกค้าที่แจ้งจัดส่งรอบวันพุธ (19 ส.ค.)ค่ะ",
        { delayAfter: 800 }
      );
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        2,
        null,
        "",
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด สอง ชิ้น รวมเป็นเงิน สองร้อยห้าสิบ บาทค่ะ ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("falls back to history/{videoId} when stock node is empty", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "cust-1": {
                name: "ปิ๊กกี้",
                deliveryDate: "2026-08-19",
                status: "pending",
              },
            }),
          });
        }
        if (path === "stock/archived-vid") {
          return Promise.resolve({ val: () => null });
        }
        if (path === "history/archived-vid") {
          return Promise.resolve({
            val: () => ({ totalSales: 3460, totalItems: 42 }),
          });
        }
        return Promise.resolve({ val: () => null });
      });

      await announceShippingCustomers("archived-vid", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(4);
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        4,
        null,
        "",
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด สี่สิบสอง ชิ้น รวมเป็นเงิน สามพันสี่ร้อยหกสิบ บาทค่ะ ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("announces only ONCE per finished videoId even if re-triggered > 15s later or concurrently", async () => {
      const { get } = await import("firebase/database");
      let resolveDel;
      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return new Promise((resolve) => {
            resolveDel = () => resolve({
              val: () => ({
                "cust-1": { name: "ปิ๊กกี้", deliveryDate: "2026-08-19", status: "pending" },
              }),
            });
          });
        }
        if (path === "stock/vid-dedup-once") {
          return Promise.resolve({ val: () => ({ 1: { owner: "ปิ๊กกี้", price: 100 } }) });
        }
        return Promise.resolve({ val: () => null });
      });

      // Fire two concurrent non-forced calls (simulating race/dual trigger)
      const p1 = announceShippingCustomers("vid-dedup-once");
      const p2 = announceShippingCustomers("vid-dedup-once");
      resolveDel();
      await Promise.all([p1, p2]);

      expect(mockQueueAudio).toHaveBeenCalledTimes(4);

      // Re-trigger later for the same videoId without force -> must be skipped
      mockQueueAudio.mockClear();
      await announceShippingCustomers("vid-dedup-once");
      expect(mockQueueAudio).not.toHaveBeenCalled();

      // Different videoId -> allowed to announce
      get.mockImplementation((path) => {
        if (path === "delivery_customers") return Promise.resolve({ val: () => ({}) });
        if (path === "stock/vid-next-live") return Promise.resolve({ val: () => ({ 1: { owner: "พี่นก", price: 80 } }) });
        return Promise.resolve({ val: () => null });
      });
      await announceShippingCustomers("vid-next-live");
      expect(mockQueueAudio).toHaveBeenCalledTimes(2);

      // Manual replay with force: true -> always allowed for same videoId
      mockQueueAudio.mockClear();
      await announceShippingCustomers("vid-next-live", { force: true });
      expect(mockQueueAudio).toHaveBeenCalledTimes(2);
    });

    it("does not consume the announcement slot when sound is muted", async () => {
      const { get } = await import("firebase/database");
      get.mockImplementation((path) => {
        if (path === "delivery_customers") return Promise.resolve({ val: () => ({}) });
        if (path === "stock/vid-muted-first") return Promise.resolve({ val: () => ({ 1: { owner: "พี่นก", price: 60 } }) });
        return Promise.resolve({ val: () => null });
      });

      mockSystemStore.isSoundOn = false;
      await announceShippingCustomers("vid-muted-first");
      expect(mockQueueAudio).not.toHaveBeenCalled();

      mockSystemStore.isSoundOn = true;
      await announceShippingCustomers("vid-muted-first");
      expect(mockQueueAudio).toHaveBeenCalledTimes(2);
    });
  });

  describe("getLiveSalesSummary & formatLiveSalesSummarySpeech", () => {
    it("guards against empty or unsafe videoId keys", async () => {
      const { get } = await import("firebase/database");
      expect(await getLiveSalesSummary("")).toEqual({ totalSales: 0, soldCount: 0, pricedSoldCount: 0 });
      expect(await getLiveSalesSummary("../bad")).toEqual({ totalSales: 0, soldCount: 0, pricedSoldCount: 0 });
      expect(await getLiveSalesSummary("bad.key")).toEqual({ totalSales: 0, soldCount: 0, pricedSoldCount: 0 });
      expect(get).not.toHaveBeenCalled();
    });

    it("formats Thai cardinal sales speech without Western commas", () => {
      expect(formatLiveSalesSummarySpeech({ totalSales: 12500, soldCount: 55 })).toBe(
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด ห้าสิบห้า ชิ้น รวมเป็นเงิน หนึ่งหมื่นสองพันห้าร้อย บาทค่ะ"
      );
      expect(formatLiveSalesSummarySpeech({ totalSales: 800, soldCount: 0 })).toBe(
        "สรุปยอดขายไลฟ์นี้ รวมเป็นเงินทั้งหมด แปดร้อย บาทค่ะ"
      );
      expect(formatLiveSalesSummarySpeech({ totalSales: 0, soldCount: 10 })).toBe(
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด สิบ ชิ้น ยังไม่มีข้อมูลราคาที่บันทึกไว้ค่ะ"
      );
      expect(formatLiveSalesSummarySpeech({ totalSales: 0, soldCount: 0 })).toBe("");
    });
  });

  describe("Special shipping areas post-live voice announcement (+shipping fee)", () => {
    it("extracts label shipping fee accurately including custom fees and Thai numerals", () => {
      expect(extractSpecialAreaLabelFeeBaht("พื้นที่พิเศษ(ค่าส่ง90บาท)")).toBe(90);
      expect(extractSpecialAreaLabelFeeBaht("พื้นที่พิเศษ(ค่าส่ง100บาท)")).toBe(100);
      expect(extractSpecialAreaLabelFeeBaht("พื้นที่พิเศษ ค่าส่ง ๑๒๐ บาท")).toBe(120);
      expect(extractSpecialAreaLabelFeeBaht("")).toBe(90);
      expect(extractSpecialAreaLabelFeeBaht("พื้นที่พิเศษ")).toBe(90);
    });

    it("resolves customer address across inline fields, multi-address list, and address_book", () => {
      expect(
        resolveCustomerAddressForSpecialCheck({
          name: "พี่นก",
          address: "12 ต.สะเตง จ.ยะลา 95000",
        })
      ).toEqual({ address: "12 ต.สะเตง จ.ยะลา 95000", postalCode: "" });

      expect(
        resolveCustomerAddressForSpecialCheck({
          name: "พี่นก",
          selectedAddressId: "a2",
          addresses: [
            { id: "a1", address: "กทม 10110", postalCode: "10110" },
            { id: "a2", address: "99 ต.บ่อผุด อ.เกาะสมุย จ.สุราษฎร์ธานี", postalCode: "84320" },
          ],
        })
      ).toEqual({ address: "99 ต.บ่อผุด อ.เกาะสมุย จ.สุราษฎร์ธานี", postalCode: "84320" });

      expect(
        resolveCustomerAddressForSpecialCheck(
          { name: "พี่ไหม" },
          { พี่ไหม: { address: "36 ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000", postalCode: "83000" } }
        )
      ).toEqual({ address: "36 ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000", postalCode: "83000" });
    });

    it("announces inline surcharge & dedicated special-area recap (upcountry +50, tourism +30, island +60) using address_book fallback", async () => {
      const { get } = await import("firebase/database");

      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "c-normal": {
                name: "ปิ๊กกี้",
                deliveryDate: "2026-08-19",
                status: "pending",
                address: "191 ม.3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",
              },
              "c-remote": {
                name: "สมศรี",
                deliveryDate: "2026-08-19",
                status: "pending",
                address: "12/3 ต.สะเตง อ.เมือง จ.ยะลา 95000",
              },
              "c-tourism": {
                name: "มาลี",
                deliveryDate: "2026-08-19",
                status: "pending",
                // No inline address -> should resolve from address_book
              },
              "c-island": {
                name: "แก้ว",
                deliveryDate: "2026-08-19",
                status: "pending",
                address: "55 ม.2 ต.บ่อผุด อ.เกาะสมุย จ.สุราษฎร์ธานี 84320",
              },
              "c-review": {
                name: "นก",
                deliveryDate: "2026-08-19",
                status: "pending",
                address: "15 จ.ระนอง 85000", // Partial zip without subdistrict
              },
            }),
          });
        }
        if (path === "address_book") {
          return Promise.resolve({
            val: () => ({
              มาลี: {
                name: "มาลี",
                address: "36 ถ.พังงา ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000",
                postalCode: "83000",
              },
            }),
          });
        }
        if (path === "stock/live-special-areas") {
          return Promise.resolve({
            val: () => ({
              1: { owner: "สมศรี", price: 100 },
              2: { owner: "มาลี", price: 200 },
            }),
          });
        }
        return Promise.resolve({ val: () => null });
      });

      await announceShippingCustomers("live-special-areas", { force: true });

      // 1 opening + 5 names + 1 count + 1 special-area recap + 1 sales summary = 9 calls
      expect(mockQueueAudio).toHaveBeenCalledTimes(9);
      expect(mockQueueAudio).toHaveBeenNthCalledWith(2, null, "", "คนที่ 1 คุณปิ๊กกี้", { delayAfter: 800 });
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        3,
        null,
        "",
        "คนที่ 2 คุณสมศรี พื้นที่พิเศษ บวกค่าส่งเพิ่ม ห้าสิบ บาท",
        { delayAfter: 800 }
      );
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        4,
        null,
        "",
        "คนที่ 3 คุณมาลี พื้นที่พิเศษ บวกค่าส่งเพิ่ม สามสิบ บาท",
        { delayAfter: 800 }
      );
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        5,
        null,
        "",
        "คนที่ 4 คุณแก้ว พื้นที่พิเศษ บวกค่าส่งเพิ่ม หกสิบ บาท",
        { delayAfter: 800 }
      );
      expect(mockQueueAudio).toHaveBeenNthCalledWith(6, null, "", "คนที่ 5 คุณนก", { delayAfter: 800 });
      expect(mockQueueAudio).toHaveBeenNthCalledWith(7, null, "", "รวมทั้งหมด 5 ท่านค่ะ", { delayAfter: 800 });

      const recapText = mockQueueAudio.mock.calls[7][2];
      expect(recapText).toContain("แจ้งเตือนพื้นที่พิเศษ มีทั้งหมด สาม ท่าน ได้แก่");
      expect(recapText).toContain("คุณสมศรี พื้นที่ห่างไกล บวกค่าส่งเพิ่ม ห้าสิบ บาท");
      expect(recapText).toContain("คุณมาลี พื้นที่ท่องเที่ยวพิเศษ บวกค่าส่งเพิ่ม สามสิบ บาท");
      expect(recapText).toContain("และ คุณแก้ว พื้นที่ท่องเที่ยวพิเศษหมู่เกาะ บวกค่าส่งเพิ่ม หกสิบ บาทค่ะ");
      expect(recapText).toContain("และมีลูกค้าที่ต้องตรวจตำบลพื้นที่พิเศษอีก หนึ่ง ท่าน ได้แก่ คุณนก จังหวัดระนองค่ะ");
      // Must NOT speak label fee ("ค่าส่งตามป้าย เก้าสิบ บาท" / "รวมค่าส่ง เก้าสิบ บาท")
      expect(recapText).not.toContain("ค่าส่งตามป้าย");
      expect(recapText).not.toContain("รวมค่าส่ง");
      expect(recapText).not.toContain("เก้าสิบ");
      // Chirp 3: HD spacing hygiene: no Western commas, dots, ellipses, + or ฿ symbols
      expect(recapText).not.toMatch(/[,.\+฿]/);

      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        9,
        null,
        "",
        "สรุปยอดขายไลฟ์นี้ ขายได้ทั้งหมด สอง ชิ้น รวมเป็นเงิน สามร้อย บาทค่ะ ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("announces special-area recap cleanly even when there is no sales summary", async () => {
      const { get } = await import("firebase/database");
      get.mockImplementation((path) => {
        if (path === "delivery_customers") {
          return Promise.resolve({
            val: () => ({
              "c-remote": {
                name: "สมศรี",
                deliveryDate: "2026-08-19",
                status: "pending",
                address: "12 ต.เบตง อ.เบตง จ.ยะลา 95110",
              },
            }),
          });
        }
        return Promise.resolve({ val: () => null });
      });

      await announceShippingCustomers("live-special-no-sales", { force: true });

      expect(mockQueueAudio).toHaveBeenCalledTimes(4);
      expect(mockQueueAudio).toHaveBeenNthCalledWith(
        4,
        null,
        "",
        "แจ้งเตือนพื้นที่พิเศษ มีทั้งหมด หนึ่ง ท่าน ได้แก่ คุณสมศรี พื้นที่ห่างไกล บวกค่าส่งเพิ่ม ห้าสิบ บาทค่ะ ขอบคุณลูกค้าทุกท่านค่ะ",
        { delayAfter: 500 }
      );
    });

    it("formats review-only notice cleanly and returns empty string when no special or review customers exist", () => {
      expect(formatSpecialAreaSummarySpeech([{ name: "ปกติ", specialArea: { isSpecial: false, needsReview: false } }])).toBe("");
      expect(
        formatSpecialAreaSummarySpeech([
          {
            name: "พี่นก",
            specialArea: {
              isSpecial: false,
              needsReview: true,
              candidateAreas: [{ province: "ตราด" }],
            },
          },
        ])
      ).toBe("แจ้งเตือน มีลูกค้าที่ต้องตรวจตำบลพื้นที่พิเศษ หนึ่ง ท่าน ได้แก่ พี่นก จังหวัดตราดค่ะ");

      const islandFee = getFlashSpecialAreaFeeInfo({
        isSpecial: true,
        category: "tourism",
        matchedEntry: { postalCode: "21160", normCity: "เมืองระยอง", normDistrict: "เพ" },
        reason: "พื้นที่ท่องเที่ยวพิเศษ Flash: ต.เพ อ.เมืองระยอง จ.ระยอง 21160 (เกาะเสม็ด (ต.เพ))",
      });
      expect(islandFee).toMatchObject({ isIsland: true, flashSurchargeBaht: 60, labelFeeBaht: 90 });

      const mainlandPheFee = getFlashSpecialAreaFeeInfo({
        isSpecial: true,
        category: "tourism",
        matchedEntry: { postalCode: "21160", normCity: "เมืองระยอง", normDistrict: "เพ" },
        reason: "พื้นที่ท่องเที่ยวพิเศษ Flash: ต.เพ อ.เมืองระยอง จ.ระยอง 21160",
      });
      expect(mainlandPheFee).toMatchObject({ isIsland: false, flashSurchargeBaht: 30, labelFeeBaht: 90 });
    });
  });
});
