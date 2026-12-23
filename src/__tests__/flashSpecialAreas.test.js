import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_SPECIAL_AREA_LABEL,
  FLASH_TOURISM_API,
  FLASH_UPCOUNTRY_API,
  AUTO_UPDATE_TTL_MS,
  ERROR_BACKOFF_TTL_MS,
  SPECIAL_SHIPPING_FEE_PRESETS,
  computeFlashDatasetHash,
  createFlashSpecialAreaIndex,
  diffFlashSpecialAreaDatasets,
  extractThaiAdminParts,
  formatSpecialAreaLabel,
  getBundledFlashSpecialAreaDataset,
  matchFlashSpecialArea,
  normalizeFlashAreaRows,
  normalizeThaiAdminName,
  parseFlashAreaLines,
  parseSpecialShippingFee,
  resolveCustomerSpecialShippingFee,
  serializeFlashAreaLines,
  validateFlashSpecialAreaDataset,
} from "../utils/flashSpecialAreas";
import {
  LAST_ERROR_STORAGE_KEY,
  LOCAL_STORAGE_KEY,
  __resetFlashSpecialAreasMemoryCacheForTest,
  buildCustomerSpecialShippingFeeUpdates,
  syncFlashSpecialAreas,
  toCompactStoragePayload,
} from "../utils/flashSpecialAreasSync";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function tuplesToApiObjects(tuples) {
  return tuples.map(([postal_code, province_name, city_name, district_name]) => ({
    postal_code,
    province_name,
    city_name,
    district_name,
  }));
}

describe("Flash Express Special Areas (Upcountry + Tourism)", () => {
  const bundled = getBundledFlashSpecialAreaDataset();
  const bundledIndex = createFlashSpecialAreaIndex(bundled);

  beforeEach(() => {
    __resetFlashSpecialAreasMemoryCacheForTest();
  });

  describe("Bundled official dataset integrity", () => {
    it("ships validated official Flash Express upcountry and tourism subdistricts", () => {
      expect(DEFAULT_SPECIAL_AREA_LABEL).toBe("พื้นที่พิเศษ(ค่าส่ง90บาท)");
      expect(bundled.upcountry.length).toBeGreaterThanOrEqual(357);
      expect(bundled.tourism.length).toBeGreaterThanOrEqual(91);
      expect(bundledIndex.counts.total).toBe(bundled.upcountry.length + bundled.tourism.length);
      expect(bundledIndex.counts.totalZips).toBeGreaterThanOrEqual(85);

      for (const row of [...bundled.upcountry, ...bundled.tourism]) {
        expect(row).toHaveLength(4);
        expect(row[0]).toMatch(/^[1-9]\d{4}$/);
        expect(row[1].length).toBeGreaterThan(0);
        expect(row[2].length).toBeGreaterThan(0);
        expect(row[3].length).toBeGreaterThan(0);
      }
    });

    it("round-trips compact pipe/newline serialization deterministically with identical hashes", () => {
      const textUp = serializeFlashAreaLines(bundled.upcountry);
      const textTo = serializeFlashAreaLines(bundled.tourism);
      const parsedUp = parseFlashAreaLines(textUp);
      const parsedTo = parseFlashAreaLines(textTo);
      expect(parsedUp).toEqual(bundled.upcountry);
      expect(parsedTo).toEqual(bundled.tourism);
      expect(computeFlashDatasetHash(parsedUp, parsedTo)).toBe(bundled.contentHash);
    });

    it("normalizes official API objects, deduplicates rows, and rejects malformed inputs", () => {
      const normalized = normalizeFlashAreaRows([
        { postal_code: "95000", province_name: "ยะลา", city_name: "เมืองยะลา", district_name: "สะเตง" },
        { postal_code: "95000", province_name: "ยะลา", city_name: "เมืองยะลา", district_name: "สะเตง" },
        { postal_code: "00000", province_name: "invalid", city_name: "x", district_name: "y" },
        { postal_code: "1234", province_name: "short", city_name: "x", district_name: "y" },
        null,
        "83150|ภูเก็ต|กะทู้|ป่าตอง",
      ]);
      expect(normalized).toEqual([
        ["83150", "ภูเก็ต", "กะทู้", "ป่าตอง"],
        ["95000", "ยะลา", "เมืองยะลา", "สะเตง"],
      ]);
    });

    it("rejects truncated/empty datasets via sanity thresholds", () => {
      expect(validateFlashSpecialAreaDataset(null)).toBeNull();
      expect(validateFlashSpecialAreaDataset({ upcountry: [], tourism: [] })).toBeNull();
      expect(
        validateFlashSpecialAreaDataset({
          upcountry: bundled.upcountry.slice(0, 10),
          tourism: bundled.tourism,
        })
      ).toBeNull();
      expect(
        validateFlashSpecialAreaDataset({
          upcountry: bundled.upcountry,
          tourism: bundled.tourism.slice(0, 5),
        })
      ).toBeNull();
    });
  });

  describe("Thai administrative token extraction", () => {
    it("parses standard spaced, unspaced, hyphenated, and Thai-numeral addresses", () => {
      expect(normalizeThaiAdminName("สุไหงโก-ลก")).toBe("สุไหงโกลก");

      const p1 = extractThaiAdminParts("19/2 ต.นาเกลือ อ.บางละมุง จ.ชลบุรี 20150");
      expect(p1).toMatchObject({
        postalCode: "20150",
        subdistrict: "นาเกลือ",
        district: "บางละมุง",
        province: "ชลบุรี",
      });

      const p2 = extractThaiAdminParts("19/2ต.นาเกลืออ.บางละมุงจ.ชลบุรี20150");
      expect(p2).toMatchObject({
        postalCode: "20150",
        subdistrict: "นาเกลือ",
        district: "บางละมุง",
        province: "ชลบุรี",
      });

      const p3 = extractThaiAdminParts("๘๘ ม.๒ ต.สุไหงโก-ลก อ.สุไหงโก-ลก จ.นราธิวาส ๙๖๑๒๐");
      expect(p3).toMatchObject({
        postalCode: "96120",
        subdistrict: "สุไหงโกลก",
        district: "สุไหงโกลก",
        province: "นราธิวาส",
      });
    });

    it("ignores landmark abbreviations (อบต., รพ.สต.) and street province names (ถ.พังงา)", () => {
      const p1 = extractThaiAdminParts("ใกล้ อบต.บ้านใหม่ 10123/45 ถ.พังงา ต.ตลาดใหญ่ อ.เมือง ภูเก็ต 83000");
      expect(p1).toMatchObject({
        postalCode: "83000",
        subdistrict: "ตลาดใหญ่",
        district: "เมือง",
        province: "ภูเก็ต",
      });

      const p2 = extractThaiAdminParts("รพ.สต.เกาะพยาม จ.ระนอง 85000");
      expect(p2.subdistrict).toBe("");
      expect(p2.province).toBe("ระนอง");
      expect(p2.postalCode).toBe("85000");

      const p3 = extractThaiAdminParts("45/6 ซ.สุขุมวิท 101 แขวงบางจาก เขตพระโขนง กทม. 10260");
      expect(p3.province).toBe("กรุงเทพมหานคร");
      expect(p3.subdistrict).toBe("บางจาก");
      expect(p3.district).toBe("พระโขนง");
    });
  });

  describe("Special area matching — normal, remote (upcountry), and tourist areas", () => {
    it("does NOT flag standard mainland addresses (including Mae Hong Son city 58000)", () => {
      const normals = [
        "191 หมู่ 3 ต.ขามใหญ่ อ.เมือง จ.อุบลราชธานี 34000",
        "123/45 ซ.ลาดพร้าว 101 แขวงคลองจั่น เขตบางกะปิ กทม 10240",
        "55 ม.1 ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200",
        "156/2 หมู่5 ต.บางทราย อ.เมือง จ.ชลบุรี 20000",
        "12 ม.2 ต.จองคำ อ.เมือง จ.แม่ฮ่องสอน 58000",
        "88/9 ถ.เพชรบุรี เขตราชเทวี กทม 10400",
        "99/1 ต.บางกระสอ อ.เมือง จ.นนทบุรี 11000",
        "45 ต.ในเมือง อ.เมือง จ.ขอนแก่น 40000",
      ];
      for (const addr of normals) {
        const res = matchFlashSpecialArea(bundledIndex, { address: addr });
        expect(res.isSpecial, addr).toBe(false);
        expect(res.needsReview, addr).toBe(false);
      }
    });

    it("detects official Flash remote/upcountry areas across all 10 provinces", () => {
      const remotes = [
        "12/3 ต.สะเตง อ.เมือง จ.ยะลา 95000",
        "88 ม.2 ต.สุไหงโกลก อ.สุไหงโกลก จ.นราธิวาส 96120",
        "99 ม.1 ต.รูสะมิแล อ.เมือง จ.ปัตตานี 94000",
        "10 ม.3 ต.ถนน อ.มายอ จ.ปัตตานี 94140",
        "45 ม.3 อ.ปาย จ.แม่ฮ่องสอน 58130",
        "22 ม.1 ต.บ้านจันทร์ อ.กัลยาณิวัฒนา จ.เชียงใหม่ 58130",
        "77 ม.4 ต.ช่างเคิ่ง อ.แม่แจ่ม จ.เชียงใหม่ 50270",
        "31 ม.2 ต.อุ้มผาง อ.อุ้มผาง จ.ตาก 63170",
        "15 ม.1 ต.บ่อเกลือเหนือ อ.บ่อเกลือ จ.น่าน 55220",
        "66 ม.4 ต.หนองลู อ.สังขละบุรี จ.กาญจนบุรี 71240",
        "9 ม.2 ต.น้ำหนาว อ.น้ำหนาว จ.เพชรบูรณ์ 67260",
        "18 ม.3 ต.เกาะพระทอง อ.คุระบุรี จ.พังงา 82150",
      ];
      for (const addr of remotes) {
        const res = matchFlashSpecialArea(bundledIndex, { address: addr });
        expect(res.isSpecial, addr).toBe(true);
        expect(res.category, addr).toBe("upcountry");
      }
    });

    it("detects full-zip special tourist areas and respects includeTourism toggle", () => {
      const tourists = [
        "36 ถ.พังงา ต.ตลาดใหญ่ อ.เมือง จ.ภูเก็ต 83000",
        "12/1 ต.ป่าตอง อ.กะทู้ จ.ภูเก็ต 83150",
        "55 ม.2 ต.บ่อผุด อ.เกาะสมุย จ.สุราษฎร์ธานี 84320",
        "14 ม.1 ต.เกาะเต่า อ.เกาะพะงัน จ.สุราษฎร์ธานี 84360",
        "88 ม.3 ต.เกาะช้าง อ.เกาะช้าง จ.ตราด 23170",
        "7 ม.2 ต.ท่าเทววงษ์ อ.เกาะสีชัง จ.ชลบุรี 20120",
        "23 ม.4 ต.อ่าวนาง อ.เมือง จ.กระบี่ 81180",
        "40 ม.1 ต.เกาะลันตาใหญ่ อ.เกาะลันตา จ.กระบี่ 81150",
        "19 ม.2 ต.เกาะยาวน้อย อ.เกาะยาว จ.พังงา 82160",
        "33 ม.1 ต.พรุใน อ.เกาะยาว จ.พังงา 83000",
      ];
      for (const addr of tourists) {
        const onRes = matchFlashSpecialArea(bundledIndex, { address: addr }, { includeTourism: true });
        expect(onRes.isSpecial, `ON: ${addr}`).toBe(true);
        expect(onRes.category, `ON: ${addr}`).toBe("tourism");

        const offRes = matchFlashSpecialArea(bundledIndex, { address: addr }, { includeTourism: false });
        expect(offRes.isSpecial, `OFF: ${addr}`).toBe(false);
      }

      // Upcountry stays ON even when includeTourism is false
      expect(
        matchFlashSpecialArea(
          bundledIndex,
          { address: "12/3 ต.สะเตง อ.เมือง จ.ยะลา 95000" },
          { includeTourism: false }
        ).isSpecial
      ).toBe(true);
    });

    it("handles all 12 partial postal codes accurately without false positives on mainland subdistricts", () => {
      // 23000 Trat: mainland vs Koh Kood
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 ต.บางพระ อ.เมือง จ.ตราด 23000" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 อ.เมือง จ.ตราด 23000" })).toMatchObject({
        isSpecial: false,
        needsReview: false,
      });
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 ต.เกาะกูด อ.เกาะกูด จ.ตราด 23000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 อ.เกาะกูด จ.ตราด 23000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 เกาะหมาก จ.ตราด 23000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "12 จ.ตราด 23000" })).toMatchObject({
        isSpecial: false,
        needsReview: true,
      });

      // 85000 Ranong: mainland vs Koh Phayam / Pak Nam
      expect(matchFlashSpecialArea(bundledIndex, { address: "15 ต.เขานิเวศน์ อ.เมือง จ.ระนอง 85000" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "15 ต.ปากน้ำ อ.เมือง จ.ระนอง 85000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "15 เกาะพยาม จ.ระนอง 85000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "15 จ.ระนอง 85000" }).needsReview).toBe(true);

      // 21160 Rayong: short subdistrict "เพ" must NOT substring-match "เพชรทวี"
      expect(
        matchFlashSpecialArea(bundledIndex, { address: "99 มบ.เพชรทวี ต.ตะพง อ.เมือง จ.ระยอง 21160" }).isSpecial
      ).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 ต.เพ อ.เมือง จ.ระยอง 21160" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 เกาะเสม็ด จ.ระยอง 21160" }).isSpecial).toBe(true);

      // 20150 / 20260 Bang Lamung: Na Kluea & Nong Prue vs Huai Yai
      expect(matchFlashSpecialArea(bundledIndex, { address: "19 ต.นาเกลือ อ.บางละมุง จ.ชลบุรี 20150" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "19 ต.หนองปรือ อ.บางละมุง จ.ชลบุรี 20260" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "19 ต.ห้วยใหญ่ อ.บางละมุง จ.ชลบุรี 20150" }).isSpecial).toBe(false);
      expect(
        matchFlashSpecialArea(bundledIndex, { address: "19 เมืองพัทยา ต.ห้วยใหญ่ อ.บางละมุง จ.ชลบุรี 20150" }).isSpecial
      ).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "19 เมืองพัทยา จ.ชลบุรี 20150" }).isSpecial).toBe(true);

      // 91000 Satun: mainland vs Koh Sarai / Lipe
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.พิมาน อ.เมือง จ.สตูล 91000" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 เกาะหลีเป๊ะ จ.สตูล 91000" }).isSpecial).toBe(true);

      // 82000 Phang Nga, 81120/81130 Krabi, 84220 Surat, 92110/92120 Trang
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.ท้ายช้าง อ.เมือง จ.พังงา 82000" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.เกาะปันหยี อ.เมือง จ.พังงา 82000" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 อ.คลองท่อม จ.กระบี่ 81120" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 อ.เกาะลันตา จ.กระบี่ 81120" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.เหนือคลอง อ.เหนือคลอง จ.กระบี่ 81130" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.เกาะศรีบอยา อ.เหนือคลอง จ.กระบี่ 81130" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.ปากแพรก อ.ดอนสัก จ.สุราษฎร์ธานี 84220" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.ดอนสัก อ.ดอนสัก จ.สุราษฎร์ธานี 84220" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 อ.เกาะสมุย จ.สุราษฎร์ธานี 84220" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.กันตัง อ.กันตัง จ.ตรัง 92110" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.เกาะลิบง อ.กันตัง จ.ตรัง 92110" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.ท่าข้าม อ.ปะเหลียน จ.ตรัง 92120" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "5 ต.เกาะสุกร อ.ปะเหลียน จ.ตรัง 92120" }).isSpecial).toBe(true);
    });

    it("rejects postal code typos that contradict an explicit province", () => {
      const res = matchFlashSpecialArea(bundledIndex, {
        address: "123 ถ.สุขุมวิท แขวงคลองเตย กทม 95000",
      });
      expect(res.isSpecial).toBe(false);
    });

    it("handles addresses missing postal codes via province/district/subdistrict fallback", () => {
      expect(matchFlashSpecialArea(bundledIndex, { address: "12/3 ต.เบตง อ.เบตง จ.ยะลา" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 อ.ปาย จ.แม่ฮ่องสอน" }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 อ.เมือง จ.แม่ฮ่องสอน" }).isSpecial).toBe(false);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 จ.ภูเก็ต" }, { includeTourism: true }).isSpecial).toBe(true);
      expect(matchFlashSpecialArea(bundledIndex, { address: "99 จ.ภูเก็ต" }, { includeTourism: false }).isSpecial).toBe(false);
    });

    it("adapts immediately when Flash Express adds or removes areas in an updated dataset", () => {
      // Remove 1 subdistrict ("บงตัน") from previously full zip 50260, add a new zip 34990, and add a 4-row dynamic zip 40990
      const modifiedUp = bundled.upcountry.filter(
        ([z, , , d]) => !(z === "50260" && d === "บงตัน")
      );
      modifiedUp.push(["34990", "อุบลราชธานี", "นาจะหลวย", "บ้านดอยใหม่"]);
      modifiedUp.push(["40990", "ขอนแก่น", "ภูผา", "ผาหนึ่ง"]);
      modifiedUp.push(["40990", "ขอนแก่น", "ภูผา", "ผาสอง"]);
      modifiedUp.push(["40990", "ขอนแก่น", "ภูผา", "ผาสาม"]);
      modifiedUp.push(["40990", "ขอนแก่น", "ภูผา", "ผาสี่"]);
      const updated = validateFlashSpecialAreaDataset({
        upcountry: modifiedUp,
        tourism: bundled.tourism,
        updatedAt: new Date().toISOString(),
      });
      const updatedIdx = createFlashSpecialAreaIndex(updated);

      // Removed subdistrict stops matching automatically because 50260 dropped from 6 to 5 rows
      expect(matchFlashSpecialArea(updatedIdx, { address: "10 ต.บงตัน อ.ดอยเต่า จ.เชียงใหม่ 50260" }).isSpecial).toBe(false);
      // Remaining subdistrict in 50260 still matches
      expect(matchFlashSpecialArea(updatedIdx, { address: "10 ต.ดอยเต่า อ.ดอยเต่า จ.เชียงใหม่ 50260" }).isSpecial).toBe(true);
      // Newly added subdistrict matches immediately (exact)
      expect(matchFlashSpecialArea(updatedIdx, { address: "10 ต.บ้านดอยใหม่ อ.นาจะหลวย จ.อุบลราชธานี 34990" }).isSpecial).toBe(true);
      // Brand-new single-subdistrict zip without subdistrict triggers needsReview (safe!)
      expect(matchFlashSpecialArea(updatedIdx, { address: "10 จ.อุบลราชธานี 34990" }).needsReview).toBe(true);
      // Brand-new 4-subdistrict zip without subdistrict matches dynamically
      expect(matchFlashSpecialArea(updatedIdx, { address: "10 อ.ภูผา จ.ขอนแก่น 40990" })).toMatchObject({
        isSpecial: true,
        confidence: "zip-dynamic",
      });

      const diff = diffFlashSpecialAreaDatasets(bundled, updated);
      expect(diff.changed).toBe(true);
      expect(diff.addedCount).toBe(5);
      expect(diff.removedCount).toBe(1);
    });
  });

  describe("3-layer auto-updater (localStorage + Firebase RTDB + official Flash API)", () => {
    it("skips live API fetch when bundled/cached dataset is within 24h TTL", async () => {
      const storage = createMemoryStorage();
      const nowMs = bundled.updatedAtMs + 60 * 60 * 1000; // +1 hour
      const fetchFn = vi.fn();
      const res = await syncFlashSpecialAreas({
        storage,
        fetchFn,
        firebaseRead: async () => null,
        firebaseWrite: vi.fn(),
        nowFn: () => nowMs,
      });
      expect(res.status).toBe("cached");
      expect(res.changed).toBe(false);
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it("adopts fresher shared Firebase RTDB dataset without hitting Flash API", async () => {
      const storage = createMemoryStorage();
      const newerAt = new Date(bundled.updatedAtMs + 10 * 24 * 60 * 60 * 1000).toISOString();
      const newerDataset = validateFlashSpecialAreaDataset({
        upcountry: [...bundled.upcountry, ["34991", "อุบลราชธานี", "เมืองใหม่", "บ้านดอย"]],
        tourism: bundled.tourism,
        updatedAt: newerAt,
        checkedAt: newerAt,
        origin: "firebase",
      });
      const fetchFn = vi.fn();

      const res = await syncFlashSpecialAreas({
        storage,
        fetchFn,
        firebaseRead: async () => toCompactStoragePayload(newerDataset),
        firebaseWrite: vi.fn(),
        nowFn: () => Date.parse(newerAt) + 1000,
      });

      expect(res.status).toBe("firebase-updated");
      expect(res.changed).toBe(true);
      expect(res.diff.addedCount).toBe(1);
      expect(fetchFn).not.toHaveBeenCalled();
      expect(storage.getItem(LOCAL_STORAGE_KEY)).toBeTruthy();
    });

    it("fetches live when stale (> 24h), computes diff, and persists full payload to localStorage & Firebase", async () => {
      const storage = createMemoryStorage();
      const staleNow = bundled.updatedAtMs + AUTO_UPDATE_TTL_MS + 5000;
      const nextUp = bundled.upcountry.slice(1); // remove 1
      nextUp.push(["50999", "เชียงใหม่", "ดอยใหม่", "ผาสูง"]); // add 1
      const nextTo = [...bundled.tourism, ["83999", "ภูเก็ต", "เกาะใหม่", "หาดทราย"]]; // add 1

      const fetchFn = vi.fn(async (url) => {
        if (url === FLASH_UPCOUNTRY_API) {
          return { ok: true, status: 200, json: async () => ({ code: 1, data: tuplesToApiObjects(nextUp) }) };
        }
        if (url === FLASH_TOURISM_API) {
          return { ok: true, status: 200, json: async () => ({ code: 1, data: tuplesToApiObjects(nextTo) }) };
        }
        throw new Error(`unexpected url ${url}`);
      });
      const firebaseWrite = vi.fn(async () => {});

      const res = await syncFlashSpecialAreas({
        storage,
        fetchFn,
        firebaseRead: async () => null,
        firebaseWrite,
        nowFn: () => staleNow,
      });

      expect(res.status).toBe("updated");
      expect(res.changed).toBe(true);
      expect(res.diff.addedCount).toBe(2);
      expect(res.diff.removedCount).toBe(1);
      expect(firebaseWrite).toHaveBeenCalledTimes(1);
      expect(firebaseWrite.mock.calls[0][1]).toBe(false); // full payload write
      expect(res.dataset.lastDiff).toMatchObject({ addedCount: 2, removedCount: 1 });
    });

    it("updates only checkedAt in Firebase when live API matches existing Firebase hash", async () => {
      const storage = createMemoryStorage();
      const staleNow = bundled.updatedAtMs + AUTO_UPDATE_TTL_MS + 5000;
      const firebaseWrite = vi.fn(async () => {});
      const fetchFn = vi.fn(async (url) => ({
        ok: true,
        status: 200,
        json: async () => ({
          code: 1,
          data: tuplesToApiObjects(url === FLASH_UPCOUNTRY_API ? bundled.upcountry : bundled.tourism),
        }),
      }));

      const res = await syncFlashSpecialAreas({
        storage,
        fetchFn,
        firebaseRead: async () => toCompactStoragePayload(bundled),
        firebaseWrite,
        nowFn: () => staleNow,
      });

      expect(res.status).toBe("up-to-date");
      expect(res.changed).toBe(false);
      expect(firebaseWrite).toHaveBeenCalledTimes(1);
      expect(firebaseWrite.mock.calls[0][1]).toBe(true); // checkedAt-only patch
    });

    it("protects cached data from broken/empty API payloads and obeys backoff on silent retries", async () => {
      const storage = createMemoryStorage();
      const staleNow = bundled.updatedAtMs + AUTO_UPDATE_TTL_MS + 5000;
      const badFetch = vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ code: 1, data: [] }), // broken empty response
      }));

      const first = await syncFlashSpecialAreas({
        storage,
        fetchFn: badFetch,
        firebaseRead: async () => null,
        firebaseWrite: vi.fn(),
        nowFn: () => staleNow,
      });
      expect(first.status).toBe("fallback");
      expect(first.dataset.upcountry.length).toBe(bundled.upcountry.length);
      expect(storage.getItem(LAST_ERROR_STORAGE_KEY)).toBe(String(staleNow));

      // Silent retry within backoff window must NOT call fetch again
      badFetch.mockClear();
      const duringBackoff = await syncFlashSpecialAreas({
        storage,
        fetchFn: badFetch,
        firebaseRead: async () => null,
        firebaseWrite: vi.fn(),
        nowFn: () => staleNow + ERROR_BACKOFF_TTL_MS - 1000,
      });
      expect(duringBackoff.status).toBe("cached");
      expect(badFetch).not.toHaveBeenCalled();

      // Explicit force:true bypasses backoff
      await syncFlashSpecialAreas({
        force: true,
        storage,
        fetchFn: badFetch,
        firebaseRead: async () => null,
        firebaseWrite: vi.fn(),
        nowFn: () => staleNow + 1000,
      });
      expect(badFetch).toHaveBeenCalled();
    });
  });

  describe("Per-customer special shipping fee (parse, resolve, format, atomic Firebase updates)", () => {
    it("parses valid Baht amounts including Thai numerals and rejects invalid values", () => {
      expect(SPECIAL_SHIPPING_FEE_PRESETS).toEqual([70, 80, 90, 100, 120]);
      expect(parseSpecialShippingFee(70)).toBe(70);
      expect(parseSpecialShippingFee("120")).toBe(120);
      expect(parseSpecialShippingFee(" 100 บาท ")).toBe(100);
      expect(parseSpecialShippingFee("๑๒๐")).toBe(120);
      expect(parseSpecialShippingFee("๗๐฿")).toBe(70);
      expect(parseSpecialShippingFee(89.6)).toBe(90);
      expect(parseSpecialShippingFee("")).toBeNull();
      expect(parseSpecialShippingFee(null)).toBeNull();
      expect(parseSpecialShippingFee(undefined)).toBeNull();
      expect(parseSpecialShippingFee(0)).toBeNull();
      expect(parseSpecialShippingFee(-50)).toBeNull();
      expect(parseSpecialShippingFee(10000)).toBeNull();
      expect(parseSpecialShippingFee("abc")).toBeNull();
    });

    it("resolves per-customer fee with strict multi-address isolation and address_book fallback", () => {
      // 1. Direct customer field wins
      expect(
        resolveCustomerSpecialShippingFee({
          id: "u1",
          name: "คุณฝน",
          specialShippingFee: 120,
        })
      ).toBe(120);

      // 2. Multi-address: picks active address only (does not leak other address's fee)
      const multiCustomer = {
        id: "u2",
        name: "คุณเมย์",
        selectedAddressId: "addr_bkk",
        address: "10 ถ.สุขุมวิท กทม. 10110",
        addresses: [
          { id: "addr_phuket", address: "36 ต.ตลาดใหญ่ จ.ภูเก็ต 83000", specialShippingFee: 70 },
          { id: "addr_bkk", address: "10 ถ.สุขุมวิท กทม. 10110" },
        ],
      };
      expect(resolveCustomerSpecialShippingFee(multiCustomer)).toBeNull();
      expect(
        resolveCustomerSpecialShippingFee({
          ...multiCustomer,
          selectedAddressId: "addr_phuket",
          address: "36 ต.ตลาดใหญ่ จ.ภูเก็ต 83000",
        })
      ).toBe(70);

      // 3. Falls back to address_book when customer record has no direct fee yet
      const addressBook = {
        คุณดาว: {
          name: "คุณดาว",
          specialShippingFee: 110,
        },
      };
      expect(
        resolveCustomerSpecialShippingFee({ id: "u3", name: "คุณดาว" }, addressBook)
      ).toBe(110);
    });

    it("formats shipping label badge text with per-customer fee or default fallback", () => {
      expect(formatSpecialAreaLabel({ template: DEFAULT_SPECIAL_AREA_LABEL, feeBaht: null })).toBe(
        "พื้นที่พิเศษ(ค่าส่ง90บาท)"
      );
      expect(formatSpecialAreaLabel({ template: DEFAULT_SPECIAL_AREA_LABEL, feeBaht: 70 })).toBe(
        "พื้นที่พิเศษ(ค่าส่ง70บาท)"
      );
      expect(formatSpecialAreaLabel({ template: DEFAULT_SPECIAL_AREA_LABEL, feeBaht: 120 })).toBe(
        "พื้นที่พิเศษ(ค่าส่ง120บาท)"
      );
      expect(formatSpecialAreaLabel({ template: "พื้นที่พิเศษ(ค่าส่ง๙๐บาท)", feeBaht: 100 })).toBe(
        "พื้นที่พิเศษ(ค่าส่ง100บาท)"
      );
      expect(formatSpecialAreaLabel({ template: "พื้นที่ห่างไกล 90฿", feeBaht: 110 })).toBe(
        "พื้นที่ห่างไกล 110฿"
      );
      expect(formatSpecialAreaLabel({ template: "พื้นที่พิเศษ", feeBaht: 80 })).toBe(
        "พื้นที่พิเศษ(ค่าส่ง80บาท)"
      );
    });

    it("builds atomic multi-path Firebase updates without touching inactive saved addresses", () => {
      const cust = {
        id: "UC_test_123",
        name: "คุณรุ้ง",
        selectedAddressId: "addr_2",
        address: "88 ม.2 ต.เกาะช้าง อ.เกาะช้าง จ.ตราด 23170",
        addresses: [
          { id: "addr_1", label: "บ้านภูเก็ต", address: "36 ต.ตลาดใหญ่ ภูเก็ต 83000", specialShippingFee: 70 },
          { id: "addr_2", label: "เกาะช้าง", address: "88 ม.2 ต.เกาะช้าง อ.เกาะช้าง จ.ตราด 23170" },
        ],
      };

      const { fee, updates } = buildCustomerSpecialShippingFeeUpdates(cust, 120, null, 1700000000000);
      expect(fee).toBe(120);
      expect(updates["delivery_customers/UC_test_123/specialShippingFee"]).toBe(120);
      expect(updates["address_book/คุณรุ้ง/specialShippingFee"]).toBe(120);
      expect(updates["delivery_customers/UC_test_123/addresses/1/specialShippingFee"]).toBe(120);
      expect(updates["delivery_customers/UC_test_123/addresses"]).toBeUndefined();
      const book = { [cust.name]: { addresses: [cust.addresses[1], cust.addresses[0], { id: "extra" }] } };
      const reset = buildCustomerSpecialShippingFeeUpdates(cust, null, book).updates;
      expect(reset["delivery_customers/UC_test_123/addresses/1/specialShippingFee"]).toBeNull();
      expect(reset["address_book/คุณรุ้ง/addresses/0/specialShippingFee"]).toBeNull();
      expect(reset["address_book/คุณรุ้ง/addresses"]).toBeUndefined();
      expect(Object.keys(reset).filter(path => path.includes("/addresses/"))).toHaveLength(2);
      expect(buildCustomerSpecialShippingFeeUpdates(cust, 100, {
        [cust.name]: { addresses: [{ id: "other" }] },
      }).updates).toEqual({});

      // Unsafe RTDB key segments are rejected cleanly
      const unsafe = buildCustomerSpecialShippingFeeUpdates({ id: "bad/id#1", name: "" }, 100);
      expect(Object.keys(unsafe.updates)).toHaveLength(0);
    });
  });

  describe("ShippingLabelModal.vue & cross-view per-customer special area fee invariants", () => {
    it("renders per-customer special area badge at bottom-left for preview, thermal print, and CSV safely", () => {
      const modalPath = path.resolve(process.cwd(), "src/components/ShippingLabelModal.vue");
      const builderPath = path.resolve(process.cwd(), "src/utils/labelHtmlBuilder.js");
      const src = fs.readFileSync(modalPath, "utf8");
      const builderSrc = fs.readFileSync(builderPath, "utf8");

      // Both preview layouts include .ls-special-area-tag inside bottom-left meta with per-customer label
      expect(src.match(/class="ls-special-area-tag"/g)?.length).toBe(2);
      expect(src).toContain("getCustomerSpecialAreaLabel(customer)");
      // Both print templates inject escaped per-customer specialAreaBadgeHtml inside .ls-meta-bottom & .port-meta-bottom
      expect(builderSrc.match(/\$\{specialAreaBadgeHtml\}/g)?.length).toBe(2);
      expect(builderSrc).toContain("escapeHtml(entry.specialAreaLabel");
      expect(builderSrc).toContain('class="meta-special-area"');
      // Per-customer fee inline editor & modal prompt
      expect(src).toContain("SPECIAL_SHIPPING_FEE_PRESETS");
      expect(src).toContain("saveSpecialShippingFeeForCustomer");
      expect(src).toContain("promptEditSpecialShippingFee");
      // Auto-sync + manual refresh + tourism toggle + CSV export column
      expect(src).toContain("runFlashAreasSync({ force: false })");
      expect(src).toContain("handleRefreshFlashAreas");
      expect(src).toContain("includeTourismAreas");
      expect(src).toContain('"พื้นที่พิเศษ"');
      // Preserves thermal print & 60fps invariants
      expect(src).not.toContain("TH Sarabun New");
      expect(builderSrc).not.toContain("TH Sarabun New");
      expect(src).not.toMatch(/animation:[^;]*\binfinite\b/);
    });

    it("wires per-customer special shipping fee across ShippingManager, ShippingPage, AddressPage, CustomerAddressModal, and LiveSummaryModal", () => {
      const managerSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/ShippingManager.vue"), "utf8");
      const pageSrc = fs.readFileSync(path.resolve(process.cwd(), "src/pages/ShippingPage.vue"), "utf8");
      const addressPageSrc = fs.readFileSync(path.resolve(process.cwd(), "src/pages/AddressPage.vue"), "utf8");
      const addrSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/CustomerAddressModal.vue"), "utf8");
      const summarySrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/LiveSummaryModal.vue"), "utf8");
      const promptSrc = fs.readFileSync(path.resolve(process.cwd(), "src/utils/specialShippingFeePrompt.js"), "utf8");

      expect(managerSrc).toContain("promptCustomerSpecialShippingFee");
      expect(managerSrc).toContain("resolveCustomerSpecialShippingFee");
      expect(pageSrc).toContain("promptCustomerSpecialShippingFee");
      expect(pageSrc).toContain("resolveCustomerSpecialShippingFee");
      // AddressPage.vue special-area filter chip, clickable stat card, fee prompt, CSV export, and 60fps guard
      expect(addressPageSrc).toContain('key: "specialArea"');
      expect(addressPageSrc).toContain('activeFilter.value === "specialArea"');
      expect(addressPageSrc).toContain('key: "specialReview"');
      expect(addressPageSrc).toContain("promptCustomerSpecialShippingFee");
      expect(addressPageSrc).toContain("syncFlashSpecialAreas");
      expect(addressPageSrc).toContain('"พื้นที่พิเศษ"');
      expect(addressPageSrc).not.toMatch(/backdrop-filter\s*:\s*blur/i);
      expect(addressPageSrc).not.toMatch(/animation:[^;]*\binfinite\b/);

      expect(addrSrc).toContain("specialShippingFee");
      expect(addrSrc).toContain("SPECIAL_SHIPPING_FEE_PRESETS");
      expect(summarySrc).toContain("resolveCustomerSpecialShippingFee");
      // Prompt modal escapes dynamic text and avoids inline onclick handlers
      expect(promptSrc).toContain("escapeHtml(");
      expect(promptSrc).not.toContain("onclick=");
    });
  });
});
