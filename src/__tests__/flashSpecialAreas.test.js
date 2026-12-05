import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_SPECIAL_AREA_LABEL,
  FLASH_TOURISM_API,
  FLASH_UPCOUNTRY_API,
  AUTO_UPDATE_TTL_MS,
  ERROR_BACKOFF_TTL_MS,
  computeFlashDatasetHash,
  createFlashSpecialAreaIndex,
  diffFlashSpecialAreaDatasets,
  extractThaiAdminParts,
  getBundledFlashSpecialAreaDataset,
  matchFlashSpecialArea,
  normalizeFlashAreaRows,
  normalizeThaiAdminName,
  parseFlashAreaLines,
  serializeFlashAreaLines,
  validateFlashSpecialAreaDataset,
} from "../utils/flashSpecialAreas";
import {
  LAST_ERROR_STORAGE_KEY,
  LOCAL_STORAGE_KEY,
  __resetFlashSpecialAreasMemoryCacheForTest,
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

  describe("ShippingLabelModal.vue bottom-left integration & print invariants", () => {
    it("renders special area badge at bottom-left for both landscape & portrait preview and thermal print safely", () => {
      const modalPath = path.resolve(process.cwd(), "src/components/ShippingLabelModal.vue");
      const src = fs.readFileSync(modalPath, "utf8");

      // Both preview layouts include .ls-special-area-tag inside bottom-left meta
      expect(src.match(/class="ls-special-area-tag"/g)?.length).toBe(2);
      // Both print templates inject escaped specialAreaBadgeHtml inside .ls-meta-bottom & .port-meta-bottom
      expect(src.match(/\$\{specialAreaBadgeHtml\}/g)?.length).toBe(2);
      expect(src).toContain("escapeHtml(effectiveSpecialAreaLabel.value)");
      expect(src).toContain('class="meta-special-area"');
      // Auto-sync + manual refresh + tourism toggle + CSV export column
      expect(src).toContain("runFlashAreasSync({ force: false })");
      expect(src).toContain("handleRefreshFlashAreas");
      expect(src).toContain("includeTourismAreas");
      expect(src).toContain('"พื้นที่พิเศษ"');
      // Preserves thermal print & 60fps invariants
      expect(src).not.toContain("TH Sarabun New");
      expect(src).not.toMatch(/animation:[^;]*\binfinite\b/);
    });
  });
});
