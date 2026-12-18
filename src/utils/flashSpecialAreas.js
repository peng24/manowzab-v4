import { thaiToArabic } from "./chatParserUtils";
import { extractPostalCode } from "./addressParser";
import bundledSnapshot from "../data/flashSpecialAreas.json";

export const DEFAULT_SPECIAL_AREA_LABEL = "พื้นที่พิเศษ(ค่าส่ง90บาท)";
export const DEFAULT_SPECIAL_AREA_FEE_BAHT = 90;
export const SPECIAL_SHIPPING_FEE_PRESETS = Object.freeze([70, 80, 90, 100, 120]);
export const FLASH_UPCOUNTRY_SURCHARGE_BAHT = 50; // พื้นที่ห่างไกล +50฿
export const FLASH_TOURISM_SURCHARGE_BAHT = 30; // พื้นที่ท่องเที่ยวพิเศษ (0-7 กก.) +30฿
export const FLASH_ISLAND_EXTRA_SURCHARGE_BAHT = 30; // หมู่เกาะบวกเพิ่มอีก +30฿ (รวม +60฿)
export const FLASH_LOCAL_STORAGE_KEY = "manowzab_flash_special_areas_v1";
export const FLASH_INCLUDE_TOURISM_KEY = "manowzab_flash_include_tourism";
export const FLASH_LABEL_TEXT_KEY = "manowzab_special_area_label";
export const FLASH_SOURCE_PAGE = "https://www.flashexpress.co.th/fle/outer/remote";
export const FLASH_UPCOUNTRY_API = "https://www.flashexpress.co.th/webApi/tools/getUpcountryAddress";
export const FLASH_TOURISM_API = "https://www.flashexpress.co.th/webApi/rate/getTourism";
export const FLASH_SPECIAL_AREAS_RTDB_PATH = "settings/flash_special_areas";
export const MIN_UPCOUNTRY_ROWS = 100;
export const MIN_TOURISM_ROWS = 20;
export const AUTO_UPDATE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const ERROR_BACKOFF_TTL_MS = 30 * 60 * 1000; // 30 minutes backoff after failed live fetch

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF]/g;
const ZIP_CODE_STRICT_REGEX = /^[1-9]\d{4}$/;
const ADMIN_CLEAN_REGEX = /[\s.\-–—_,;:()[\]{}/\\ฯ'"]+/g;
const LEADING_SUBDISTRICT_PREFIX_REGEX = /^(?:ตำบล|แขวง|ต\.)\s*/;
const LEADING_DISTRICT_PREFIX_REGEX = /^(?:อำเภอ|เขต|อ\.)\s*/;
const LEADING_PROVINCE_PREFIX_REGEX = /^(?:จังหวัด|จ\.)\s*/;

// Matches administrative markers safely (handles both spaced & unspaced Thai addresses like "ต.นาเกลืออ.บางละมุงจ.ชลบุรี")
const SUBDISTRICT_TOKEN_REGEX =
  /(?<!อบ|รพ\.ส|พ\.ต\.|ร\.ต\.|จ\.ส\.|พล\.|น\.ต\.|ผ\.ต\.|ส\.)(?:ตำบล|แขวง|ต\.)\s*([ก-๙\-–]+?)(?=(?:\s|$|[,()/\\0-9]|(?:อำเภอ|เขต|อ\.|จังหวัด|จ\.|กทม|กรุงเทพ|โทร|tel\b|รหัส)))/gi;
const DISTRICT_TOKEN_REGEX =
  /(?<!ผ|ร\.|ส\.|พ\.|จ\.|น\.|ท\.|บ\.|ว\.)(?:อำเภอ|เขต|อ\.)\s*([ก-๙\-–]+?)(?=(?:\s|$|[,()/\\0-9]|(?:จังหวัด|จ\.|กทม|กรุงเทพ|โทร|tel\b|รหัส)))/gi;
const PROVINCE_TOKEN_REGEX =
  /(?<!อบ|ผว|ส|พ\.|ร\.|ท\.|บ\.)(?:จังหวัด|จ\.)\s*([ก-๙]+?)(?=(?:\s|$|[,()/\\0-9]|(?:โทร|tel\b|รหัส)))/gi;

// Full-zip minimum subdistrict counts from official Flash Express tables.
// If Flash later removes even 1 subdistrict from a previously full zip,
// active row count drops below this threshold and automatically falls back to strict subdistrict matching.
const KNOWN_FULL_UPCOUNTRY_ZIP_MIN_COUNTS = Object.freeze({
  "50260": 6,
  "50270": 7,
  "50310": 6,
  "50350": 3,
  "55130": 6,
  "55220": 4,
  "58110": 13,
  "58120": 8,
  "58130": 10,
  "58140": 6,
  "58150": 4,
  "63150": 6,
  "63170": 6,
  "67260": 4,
  "71180": 7,
  "71240": 3,
  "82150": 4,
  "94000": 13,
  "94110": 10,
  "94120": 8,
  "94130": 9,
  "94140": 16,
  "94150": 17,
  "94160": 12,
  "94170": 12,
  "94180": 7,
  "94190": 7,
  "94220": 4,
  "94230": 3,
  "95000": 14,
  "95110": 5,
  "95120": 9,
  "95130": 6,
  "95140": 16,
  "95150": 3,
  "95160": 4,
  "95170": 1,
  "96000": 7,
  "96110": 8,
  "96120": 4,
  "96130": 10,
  "96140": 6,
  "96150": 9,
  "96160": 6,
  "96170": 6,
  "96180": 6,
  "96190": 5,
  "96210": 6,
  "96220": 5,
});

const KNOWN_FULL_TOURISM_ZIP_MIN_COUNTS = Object.freeze({
  "20120": 1,
  "23170": 2,
  "81000": 10,
  "81150": 3,
  "81180": 2,
  "81210": 1,
  "82110": 6,
  "82130": 5,
  "82140": 4,
  "82160": 2,
  "82190": 3,
  "82220": 1,
  "83000": 7,
  "83100": 2,
  "83110": 6,
  "83120": 2,
  "83130": 2,
  "83150": 3,
  "84140": 4,
  "84280": 2,
  "84310": 1,
  "84320": 1,
  "84330": 1,
  "84360": 1,
});

// Postal codes known to share BOTH normal mainland subdistricts and special island/tourist subdistricts.
const KNOWN_PARTIAL_SPECIAL_ZIPS = new Set([
  "20150", // บางละมุง: เฉพาะ นาเกลือ, หนองปรือ
  "20260", // บางละมุง: เฉพาะ หนองปรือ
  "21160", // เมืองระยอง: เฉพาะ เพ (เกาะเสม็ด)
  "23000", // ตราด: เฉพาะ อ.เกาะกูด (เกาะกูด, เกาะหมาก) — ไม่รวม อ.เมืองตราด
  "81120", // กระบี่: เฉพาะ อ.เกาะลันตา (เกาะกลาง, คลองยาง) — ไม่รวม อ.คลองท่อม
  "81130", // เหนือคลอง: เฉพาะ เกาะศรีบอยา
  "82000", // เมืองพังงา: เฉพาะ เกาะปันหยี
  "84220", // สุราษฎร์ธานี: เฉพาะ ต.ดอนสัก (อ.ดอนสัก) และ ต.อ่างทอง (อ.เกาะสมุย)
  "85000", // เมืองระนอง: เฉพาะ ปากน้ำ, เกาะพยาม
  "91000", // เมืองสตูล: เฉพาะ ปูยู, เกาะสาหร่าย, ตำมะลัง
  "92110", // กันตัง: เฉพาะ เกาะลิบง
  "92120", // ปะเหลียน: เฉพาะ เกาะสุกร
]);

// Whole-district minimum unique subdistrict counts (used for partial-zip district match or no-zip addresses).
const KNOWN_FULL_DISTRICT_MIN_SUBDISTRICTS = Object.freeze({
  "เชียงใหม่|ดอยเต่า": 6,
  "เชียงใหม่|แม่แจ่ม": 7,
  "เชียงใหม่|อมก๋อย": 6,
  "เชียงใหม่|เวียงแหง": 3,
  "เชียงใหม่|กัลยาณิวัฒนา": 3,
  "น่าน|ทุ่งช้าง": 4,
  "น่าน|เฉลิมพระเกียรติ": 2,
  "น่าน|บ่อเกลือ": 4,
  "แม่ฮ่องสอน|สบเมย": 6,
  "แม่ฮ่องสอน|แม่สะเรียง": 7,
  "แม่ฮ่องสอน|แม่ลาน้อย": 8,
  "แม่ฮ่องสอน|ปาย": 7,
  "แม่ฮ่องสอน|ขุนยวม": 6,
  "แม่ฮ่องสอน|ปางมะผ้า": 4,
  "ตาก|ท่าสองยาง": 6,
  "ตาก|อุ้มผาง": 6,
  "เพชรบูรณ์|น้ำหนาว": 4,
  "กาญจนบุรี|ทองผาภูมิ": 7,
  "กาญจนบุรี|สังขละบุรี": 3,
  "พังงา|คุระบุรี": 4,
  "ชลบุรี|เกาะสีชัง": 1,
  "ตราด|เกาะกูด": 2,
  "ตราด|เกาะช้าง": 2,
  "กระบี่|เมืองกระบี่": 10,
  "กระบี่|เกาะลันตา": 5,
  "พังงา|ตะกั่วป่า": 8,
  "พังงา|ตะกั่วทุ่ง": 7,
  "พังงา|เกาะยาว": 3,
  "สุราษฎร์ธานี|เกาะสมุย": 7,
  "สุราษฎร์ธานี|เกาะพะงัน": 3,
});

// Whole-province minimum rows (only when customer completely omits postal code).
const KNOWN_FULL_PROVINCE_MIN_ROWS = Object.freeze({
  ปัตตานี: { category: "upcountry", min: 115 },
  ยะลา: { category: "upcountry", min: 55 },
  นราธิวาส: { category: "upcountry", min: 75 },
  ภูเก็ต: { category: "tourism", min: 20 },
});

// High-signal landmark/island aliases mapped to exact official Flash subdistricts.
// Only fires when that target subdistrict is STILL present in the active Flash dataset
// AND no contradicting non-special subdistrict is explicitly written.
const LANDMARK_SUBDISTRICT_ALIASES = Object.freeze([
  { zip: "21160", keywords: ["เกาะเสม็ด", "เสม็ด"], subdistrict: "เพ", label: "เกาะเสม็ด (ต.เพ)" },
  { zip: "91000", keywords: ["เกาะหลีเป๊ะ", "หลีเป๊ะ", "เกาะอาดัง", "เกาะตะรุเตา"], subdistrict: "เกาะสาหร่าย", label: "เกาะหลีเป๊ะ/ตะรุเตา (ต.เกาะสาหร่าย)" },
  { zip: "81000", keywords: ["เกาะพีพี", "ไร่เลย์"], subdistrict: "อ่าวนาง", label: "เกาะพีพี/ไร่เลย์ (ต.อ่าวนาง)" },
  { zip: "81210", keywords: ["เกาะพีพี", "พีพี"], subdistrict: "อ่าวนาง", label: "เกาะพีพี (ต.อ่าวนาง)" },
  { zip: "20150", keywords: ["เมืองพัทยา", "พัทยาเหนือ", "พัทยากลาง", "พัทยาใต้", "จอมเทียน", "พัทยา"], subdistrict: "หนองปรือ", altSubdistrict: "นาเกลือ", label: "เมืองพัทยา (ต.นาเกลือ/หนองปรือ)" },
  { zip: "20260", keywords: ["เมืองพัทยา", "พัทยาเหนือ", "พัทยากลาง", "พัทยาใต้", "จอมเทียน", "พัทยา"], subdistrict: "หนองปรือ", label: "เมืองพัทยา (ต.หนองปรือ)" },
]);

// All 77 Thai provinces (longest first) to detect bare province mentions & catch zip typos.
const THAI_PROVINCES = Object.freeze([
  "กรุงเทพมหานคร",
  "ประจวบคีรีขันธ์",
  "พระนครศรีอยุธยา",
  "นครศรีธรรมราช",
  "อุบลราชธานี",
  "นครราชสีมา",
  "สุราษฎร์ธานี",
  "สมุทรปราการ",
  "สมุทรสงคราม",
  "ฉะเชิงเทรา",
  "กาญจนบุรี",
  "กำแพงเพชร",
  "นครสวรรค์",
  "ปราจีนบุรี",
  "เพชรบูรณ์",
  "แม่ฮ่องสอน",
  "สมุทรสาคร",
  "สุพรรณบุรี",
  "หนองบัวลำภู",
  "อำนาจเจริญ",
  "อุตรดิตถ์",
  "อุทัยธานี",
  "จันทบุรี",
  "เชียงราย",
  "เชียงใหม่",
  "นครนายก",
  "นครปฐม",
  "นครพนม",
  "นนทบุรี",
  "นราธิวาส",
  "บุรีรัมย์",
  "ปทุมธานี",
  "ปัตตานี",
  "เพชรบุรี",
  "พิษณุโลก",
  "มหาสารคาม",
  "มุกดาหาร",
  "ราชบุรี",
  "สกลนคร",
  "ศรีสะเกษ",
  "สุโขทัย",
  "หนองคาย",
  "อุดรธานี",
  "กาฬสินธุ์",
  "ขอนแก่น",
  "ชัยนาท",
  "ชัยภูมิ",
  "ชลบุรี",
  "ชุมพร",
  "บึงกาฬ",
  "พะเยา",
  "พังงา",
  "พัทลุง",
  "พิจิตร",
  "ภูเก็ต",
  "ยโสธร",
  "ระนอง",
  "ระยอง",
  "ร้อยเอ็ด",
  "ลพบุรี",
  "ลำปาง",
  "ลำพูน",
  "สงขลา",
  "สระแก้ว",
  "สระบุรี",
  "สิงห์บุรี",
  "สุรินทร์",
  "อ่างทอง",
  "กระบี่",
  "ตรัง",
  "ตราด",
  "น่าน",
  "แพร่",
  "ยะลา",
  "สตูล",
  "ตาก",
  "เลย",
]);

/**
 * Normalizes a Thai administrative name (province / district / subdistrict) for exact matching.
 * Strips spaces, hyphens (e.g. "สุไหงโก-ลก" -> "สุไหงโกลก"), dots, and zero-width characters.
 * @param {string} value
 * @returns {string}
 */
export function normalizeThaiAdminName(value) {
  if (!value) return "";
  return String(value)
    .replace(ZERO_WIDTH_REGEX, "")
    .trim()
    .toLowerCase()
    .replace(ADMIN_CLEAN_REGEX, "");
}

function normalizeProvinceAlias(rawProvince) {
  const cleaned = normalizeThaiAdminName(String(rawProvince || "").replace(LEADING_PROVINCE_PREFIX_REGEX, ""));
  if (!cleaned) return "";
  if (cleaned === "กทม" || cleaned === "กรุงเทพ" || cleaned === "กรุงเทพฯ" || cleaned === "กรุงเทพมหานคร") {
    return "กรุงเทพมหานคร";
  }
  return cleaned;
}

/**
 * Extracts explicit Thai administrative tokens (subdistrict, district, province) and postal code
 * from a free-form shipping address string.
 * @param {string} rawAddress
 * @param {string} [explicitPostalCode]
 * @returns {{ postalCode: string, subdistrict: string, district: string, province: string, normalizedText: string }}
 */
export function extractThaiAdminParts(rawAddress = "", explicitPostalCode = "") {
  const arabicText = thaiToArabic(String(rawAddress || ""))
    .replace(ZERO_WIDTH_REGEX, "")
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const rawZip = thaiToArabic(String(explicitPostalCode || "")).replace(/\D/g, "");
  const postalCode = ZIP_CODE_STRICT_REGEX.test(rawZip)
    ? rawZip
    : extractPostalCode(arabicText).postalCode || "";

  let subdistrict = "";
  let district = "";
  let province = "";

  // Prefer the LAST valid administrative marker (landmark prefixes like "อบต." or "รพ.สต." occur earlier).
  for (const match of arabicText.matchAll(SUBDISTRICT_TOKEN_REGEX)) {
    const token = normalizeThaiAdminName(String(match[1] || "").replace(LEADING_SUBDISTRICT_PREFIX_REGEX, ""));
    if (token && token.length >= 2) {
      subdistrict = token;
    }
  }

  for (const match of arabicText.matchAll(DISTRICT_TOKEN_REGEX)) {
    const token = normalizeThaiAdminName(String(match[1] || "").replace(LEADING_DISTRICT_PREFIX_REGEX, ""));
    if (token && token.length >= 2) {
      district = token;
    }
  }

  for (const match of arabicText.matchAll(PROVINCE_TOKEN_REGEX)) {
    const token = normalizeProvinceAlias(match[1]);
    if (token && token.length >= 2) {
      province = token;
    }
  }

  // Fallback bare province detection (e.g. "123 ถ.สุขุมวิท กทม 10110" or "99 อ.เบตง ยะลา 95110")
  if (!province && arabicText) {
    if (/(?:^|\s|\d)(?:กทม\.?|กรุงเทพ(?:มหานคร|ฯ)?)(?=\s|$|\d|,)/.test(arabicText)) {
      province = "กรุงเทพมหานคร";
    } else {
      // Find the province name that occurs latest in the address string (avoid street names like "ถ.พังงา ... จ.ภูเก็ต")
      let bestIdx = -1;
      let bestProv = "";
      for (const p of THAI_PROVINCES) {
        const idx = arabicText.lastIndexOf(p);
        if (idx === -1) continue;
        // Skip road/soi names immediately preceding the province word (e.g. "ถ.พังงา", "ถนนเพชรบุรี", "ซ.ระนอง")
        const before = arabicText.slice(Math.max(0, idx - 6), idx);
        if (/(?:ถ\.|ถนน|ซ\.|ซอย|ต\.|ตำบล|อ\.|อำเภอ|มบ\.|หมู่บ้าน)\s*$/.test(before)) continue;
        const after = arabicText.slice(idx + p.length, idx + p.length + 1);
        if (after && /[ก-๙]/.test(after)) continue;
        if (idx > bestIdx) {
          bestIdx = idx;
          bestProv = p;
        }
      }
      if (bestProv) {
        province = bestProv;
      }
    }
  }

  return {
    postalCode,
    subdistrict,
    district,
    province,
    normalizedText: arabicText,
  };
}

/**
 * Normalizes raw Flash Express rows from any supported format:
 * - Official API object: `{ postal_code, province_name, city_name, district_name }`
 * - Compact tuple: `["50260", "เชียงใหม่", "ดอยเต่า", "บงตัน"]`
 * - Pipe-delimited string: `"50260|เชียงใหม่|ดอยเต่า|บงตัน"`
 * @param {Array} rawRows
 * @returns {Array<[string, string, string, string]>}
 */
export function normalizeFlashAreaRows(rawRows) {
  if (!Array.isArray(rawRows)) return [];
  const seen = new Set();
  const result = [];

  for (const item of rawRows) {
    let postalCode = "";
    let province = "";
    let city = "";
    let district = "";

    if (typeof item === "string") {
      const parts = item.split("|");
      if (parts.length < 4) continue;
      postalCode = parts[0].trim();
      province = parts[1].trim();
      city = parts[2].trim();
      district = parts[3].trim();
    } else if (Array.isArray(item) && item.length >= 4) {
      postalCode = String(item[0] ?? "").trim();
      province = String(item[1] ?? "").trim();
      city = String(item[2] ?? "").trim();
      district = String(item[3] ?? "").trim();
    } else if (item && typeof item === "object") {
      postalCode = String(item.postal_code ?? item.postalCode ?? item.z ?? "").trim();
      province = String(item.province_name ?? item.province ?? item.p ?? "").trim();
      city = String(item.city_name ?? item.city ?? item.c ?? "").trim();
      district = String(item.district_name ?? item.district ?? item.subdistrict ?? item.d ?? "").trim();
    } else {
      continue;
    }

    if (!ZIP_CODE_STRICT_REGEX.test(postalCode) || !province || !city || !district) {
      continue;
    }

    const key = `${postalCode}|${province}|${city}|${district}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push([postalCode, province, city, district]);
  }

  result.sort((a, b) => {
    for (let i = 0; i < 4; i++) {
      if (a[i] === b[i]) continue;
      return a[i] < b[i] ? -1 : 1;
    }
    return 0;
  });

  return result;
}

/**
 * Serializes normalized tuple rows into a compact newline-delimited string for Firebase RTDB / localStorage.
 * Avoids Firebase RTDB sparse-array deserialization pitfalls and keeps payload ~18 KB total.
 * @param {Array<[string, string, string, string]>} rows
 * @returns {string}
 */
export function serializeFlashAreaLines(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  return rows.map((r) => `${r[0]}|${r[1]}|${r[2]}|${r[3]}`).join("\n");
}

/**
 * Parses a compact newline-delimited string back into normalized tuple rows.
 * @param {string} text
 * @returns {Array<[string, string, string, string]>}
 */
export function parseFlashAreaLines(text) {
  if (typeof text !== "string" || !text.trim()) return [];
  return normalizeFlashAreaRows(text.split(/\r?\n/));
}

/**
 * Deterministic synchronous 64-bit hex hash (dual FNV-1a) for fast browser/Node dataset comparison.
 * @param {Array<[string, string, string, string]>} upcountry
 * @param {Array<[string, string, string, string]>} tourism
 * @returns {string}
 */
export function computeFlashDatasetHash(upcountry = [], tourism = []) {
  const input = `${serializeFlashAreaLines(upcountry)}\n---\n${serializeFlashAreaLines(tourism)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

/**
 * Validates and constructs a normalized Flash Express special areas dataset.
 * Returns null if sanity thresholds fail so corrupted/empty API responses can never wipe out valid data.
 * @param {object} raw
 * @returns {object | null}
 */
export function validateFlashSpecialAreaDataset(raw) {
  if (!raw || typeof raw !== "object") return null;

  const upcountry =
    typeof raw.upcountryText === "string"
      ? parseFlashAreaLines(raw.upcountryText)
      : normalizeFlashAreaRows(raw.upcountry);
  const tourism =
    typeof raw.tourismText === "string"
      ? parseFlashAreaLines(raw.tourismText)
      : normalizeFlashAreaRows(raw.tourism);

  if (upcountry.length < MIN_UPCOUNTRY_ROWS || tourism.length < MIN_TOURISM_ROWS) {
    return null;
  }

  const updatedAtMs = toTimestampMs(raw.updatedAt) || Date.now();
  const checkedAtMs = toTimestampMs(raw.checkedAt) || updatedAtMs;

  return {
    version: 1,
    source: typeof raw.source === "string" && raw.source ? raw.source : FLASH_SOURCE_PAGE,
    origin: typeof raw.origin === "string" && raw.origin ? raw.origin : "bundled",
    updatedAt: new Date(updatedAtMs).toISOString(),
    updatedAtMs,
    checkedAt: new Date(checkedAtMs).toISOString(),
    checkedAtMs,
    contentHash: computeFlashDatasetHash(upcountry, tourism),
    upcountry,
    tourism,
    lastDiff: raw.lastDiff && typeof raw.lastDiff === "object" ? raw.lastDiff : null,
  };
}

function toTimestampMs(val) {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
  if (typeof val === "string" && val.trim()) {
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

/**
 * Returns the validated bundled official Flash Express snapshot shipped with the app.
 */
export function getBundledFlashSpecialAreaDataset() {
  const ds = validateFlashSpecialAreaDataset({
    ...bundledSnapshot,
    origin: "bundled",
    checkedAt: bundledSnapshot.updatedAt,
  });
  if (!ds) {
    throw new Error("Bundled flashSpecialAreas.json failed validation");
  }
  return ds;
}

function keyToAreaObj(key, category) {
  const [postalCode, province, city, district] = key.split("|");
  return { postalCode, province, city, district, category };
}

/**
 * Computes added/removed subdistricts between two normalized datasets.
 * @param {object | null} prevDataset
 * @param {object} nextDataset
 */
export function diffFlashSpecialAreaDatasets(prevDataset, nextDataset) {
  const prevUp = new Set((prevDataset?.upcountry || []).map((r) => r.join("|")));
  const nextUp = new Set((nextDataset?.upcountry || []).map((r) => r.join("|")));
  const prevTo = new Set((prevDataset?.tourism || []).map((r) => r.join("|")));
  const nextTo = new Set((nextDataset?.tourism || []).map((r) => r.join("|")));

  const upcountryAdded = [...nextUp].filter((k) => !prevUp.has(k)).map((k) => keyToAreaObj(k, "upcountry"));
  const upcountryRemoved = [...prevUp].filter((k) => !nextUp.has(k)).map((k) => keyToAreaObj(k, "upcountry"));
  const tourismAdded = [...nextTo].filter((k) => !prevTo.has(k)).map((k) => keyToAreaObj(k, "tourism"));
  const tourismRemoved = [...prevTo].filter((k) => !nextTo.has(k)).map((k) => keyToAreaObj(k, "tourism"));

  const addedCount = upcountryAdded.length + tourismAdded.length;
  const removedCount = upcountryRemoved.length + tourismRemoved.length;

  return {
    changed: addedCount > 0 || removedCount > 0,
    addedCount,
    removedCount,
    upcountryAdded,
    upcountryRemoved,
    tourismAdded,
    tourismRemoved,
  };
}

/**
 * Builds an O(1) lookup index from a validated Flash Express special areas dataset.
 * @param {object} dataset
 */
export function createFlashSpecialAreaIndex(dataset) {
  const upRows = dataset?.upcountry || [];
  const toRows = dataset?.tourism || [];

  const byZipUp = new Map();
  const byZipTo = new Map();
  const byProvinceUp = new Map();
  const byProvinceTo = new Map();
  const districtSubdistrictsUp = new Map();
  const districtSubdistrictsTo = new Map();
  const allZipsUp = new Set();
  const allZipsTo = new Set();

  const indexRow = (tuple, category, byZip, byProv, distSubs, zipSet) => {
    const [postalCode, province, city, district] = tuple;
    const entry = {
      postalCode,
      province,
      city,
      district,
      category,
      normProvince: normalizeThaiAdminName(province),
      normCity: normalizeThaiAdminName(city),
      normDistrict: normalizeThaiAdminName(district),
    };
    zipSet.add(postalCode);
    if (!byZip.has(postalCode)) byZip.set(postalCode, []);
    byZip.get(postalCode).push(entry);

    if (!byProv.has(entry.normProvince)) byProv.set(entry.normProvince, []);
    byProv.get(entry.normProvince).push(entry);

    const distKey = `${entry.normProvince}|${entry.normCity}`;
    if (!distSubs.has(distKey)) distSubs.set(distKey, new Set());
    distSubs.get(distKey).add(entry.normDistrict);
  };

  for (const r of upRows) {
    indexRow(r, "upcountry", byZipUp, byProvinceUp, districtSubdistrictsUp, allZipsUp);
  }
  for (const r of toRows) {
    indexRow(r, "tourism", byZipTo, byProvinceTo, districtSubdistrictsTo, allZipsTo);
  }

  return {
    dataset,
    byZipUp,
    byZipTo,
    byProvinceUp,
    byProvinceTo,
    districtSubdistrictsUp,
    districtSubdistrictsTo,
    counts: {
      upcountry: upRows.length,
      tourism: toRows.length,
      total: upRows.length + toRows.length,
      upcountryZips: allZipsUp.size,
      tourismZips: allZipsTo.size,
      totalZips: new Set([...allZipsUp, ...allZipsTo]).size,
    },
  };
}

function doesCityMatch(extractedDistrict, candidateNormCity) {
  if (!extractedDistrict || !candidateNormCity) return false;
  if (extractedDistrict === candidateNormCity) return true;
  // "อ.เมือง" matches "เมืองยะลา", "เมืองภูเก็ต", "เมืองกระบี่", etc.
  if (extractedDistrict === "เมือง" && candidateNormCity.startsWith("เมือง")) return true;
  if (candidateNormCity === "เมือง" && extractedDistrict.startsWith("เมือง")) return true;
  return false;
}

function getCategoryLabel(category) {
  return category === "tourism" ? "พื้นที่ท่องเที่ยวพิเศษ" : "พื้นที่ห่างไกล";
}

function formatAreaDetail(entry, customReason = "") {
  const catText = getCategoryLabel(entry.category);
  const base = `${catText} Flash: ต.${entry.district} อ.${entry.city} จ.${entry.province} ${entry.postalCode}`;
  return customReason ? `${base} (${customReason})` : base;
}

/**
 * Checks whether a delivery address falls within Flash Express Thailand's special surcharge areas
 * ("พื้นที่ห่างไกล" and optionally "พื้นที่ท่องเที่ยวพิเศษ").
 *
 * Returns:
 * - `isSpecial`: boolean — true when confidently inside a special area
 * - `needsReview`: boolean — true when postal code is partial (e.g. 23000, 85000, 91000, 21160, 20150)
 *   and the address did not state a subdistrict/island name
 * - `category`: 'upcountry' | 'tourism' | null
 * - `categoryLabel`: Thai label for tooltip/UI
 * - `confidence`: 'exact' | 'island-name' | 'alias' | 'district-match' | 'zip-full' | 'zip-dynamic' | 'province-full' | null
 * - `matchedEntry`: matched Flash area record (or null)
 * - `candidateAreas`: candidate records for review tooltip
 * - `reason`: human-readable Thai description
 *
 * @param {ReturnType<typeof createFlashSpecialAreaIndex>} index
 * @param {{ address?: string, postalCode?: string }} input
 * @param {{ includeTourism?: boolean }} [options]
 */
export function matchFlashSpecialArea(index, input = {}, options = {}) {
  const includeTourism = options.includeTourism !== false;
  const empty = {
    isSpecial: false,
    needsReview: false,
    category: null,
    categoryLabel: "",
    confidence: null,
    postalCode: "",
    matchedEntry: null,
    candidateAreas: [],
    reason: "",
  };

  if (!index) return empty;
  const rawAddress = String(input?.address || "").trim();
  const explicitZip = String(input?.postalCode || "").trim();
  if (!rawAddress && !explicitZip) return empty;

  const parts = extractThaiAdminParts(rawAddress, explicitZip);
  const { postalCode, subdistrict, district, province, normalizedText } = parts;

  // 1) Postal-code lookup path (most common and fastest — O(1))
  if (postalCode) {
    const upCandidates = index.byZipUp.get(postalCode) || [];
    const toCandidates = includeTourism ? index.byZipTo.get(postalCode) || [] : [];
    const candidates = upCandidates.length && toCandidates.length
      ? [...upCandidates, ...toCandidates]
      : upCandidates.length
        ? upCandidates
        : toCandidates;

    if (candidates.length > 0) {
      // Guard against postal code typo on a clearly different province (e.g. "กทม 95000")
      const candidateProvinces = new Set(candidates.map((c) => c.normProvince));
      if (province && !candidateProvinces.has(province)) {
        return { ...empty, postalCode };
      }

      // Narrow candidates by explicit province if multiple provinces share a zip (e.g. 58130, 83000)
      const provFiltered = province
        ? candidates.filter((c) => c.normProvince === province)
        : candidates;

      // Step A1: Exact parsed subdistrict token match (never raw .includes() so short names like "เพ"/"ถนน"/"วัด" stay safe)
      if (subdistrict) {
        const exactMatch = provFiltered.find(
          (c) => c.normDistrict === subdistrict && (!district || doesCityMatch(district, c.normCity))
        );
        if (exactMatch) {
          return {
            isSpecial: true,
            needsReview: false,
            category: exactMatch.category,
            categoryLabel: getCategoryLabel(exactMatch.category),
            confidence: "exact",
            postalCode,
            matchedEntry: exactMatch,
            candidateAreas: provFiltered,
            reason: formatAreaDetail(exactMatch),
          };
        }
        // Relax district mismatch if exact subdistrict matches uniquely in the same zip (handles typo in อ.)
        const subOnlyMatch = provFiltered.find((c) => c.normDistrict === subdistrict);
        if (subOnlyMatch && !district) {
          return {
            isSpecial: true,
            needsReview: false,
            category: subOnlyMatch.category,
            categoryLabel: getCategoryLabel(subOnlyMatch.category),
            confidence: "exact",
            postalCode,
            matchedEntry: subOnlyMatch,
            candidateAreas: provFiltered,
            reason: formatAreaDetail(subOnlyMatch),
          };
        }
      }

      // Step A2: Distinct island name written without "ต." prefix (e.g. "เกาะพยาม จ.ระนอง 85000", "เกาะลิบง 92110")
      const normWholeNoSpace = normalizedText.replace(/[\s\-–—]+/g, "");
      if (!subdistrict && normWholeNoSpace) {
        const islandEntry = provFiltered.find(
          (c) => c.normDistrict.startsWith("เกาะ") && c.normDistrict.length >= 6 && normWholeNoSpace.includes(c.normDistrict)
        );
        if (islandEntry) {
          return {
            isSpecial: true,
            needsReview: false,
            category: islandEntry.category,
            categoryLabel: getCategoryLabel(islandEntry.category),
            confidence: "island-name",
            postalCode,
            matchedEntry: islandEntry,
            candidateAreas: provFiltered,
            reason: formatAreaDetail(islandEntry, "ชื่อเกาะ"),
          };
        }

        // Step A3: High-signal landmark aliases (เกาะเสม็ด 21160, เกาะหลีเป๊ะ 91000, เกาะพีพี 81000/81210, พัทยา 20150/20260)
        for (const alias of LANDMARK_SUBDISTRICT_ALIASES) {
          if (alias.zip !== postalCode) continue;
          if (!alias.keywords.some((kw) => normWholeNoSpace.includes(kw))) continue;
          const target = provFiltered.find(
            (c) => c.normDistrict === alias.subdistrict || (alias.altSubdistrict && c.normDistrict === alias.altSubdistrict)
          );
          if (target) {
            return {
              isSpecial: true,
              needsReview: false,
              category: target.category,
              categoryLabel: getCategoryLabel(target.category),
              confidence: "alias",
              postalCode,
              matchedEntry: target,
              candidateAreas: provFiltered,
              reason: formatAreaDetail(target, alias.label),
            };
          }
        }
      }

      // Step A4: Full-district match inside a mixed/partial zip (e.g. "อ.เกาะกูด 23000", "อ.เกาะลันตา 81120", "อ.เกาะสมุย 84220")
      if (district) {
        const distEntries = provFiltered.filter((c) => doesCityMatch(district, c.normCity));
        if (distEntries.length > 0 && !subdistrict) {
          const sample = distEntries[0];
          const distKey = `${sample.normProvince}|${sample.normCity}`;
          const minSubs = KNOWN_FULL_DISTRICT_MIN_SUBDISTRICTS[distKey];
          const activeSubs =
            sample.category === "upcountry"
              ? index.districtSubdistrictsUp.get(distKey)?.size || 0
              : index.districtSubdistrictsTo.get(distKey)?.size || 0;
          if (minSubs && activeSubs >= minSubs) {
            return {
              isSpecial: true,
              needsReview: false,
              category: sample.category,
              categoryLabel: getCategoryLabel(sample.category),
              confidence: "district-match",
              postalCode,
              matchedEntry: sample,
              candidateAreas: distEntries,
              reason: `${getCategoryLabel(sample.category)} Flash: ทั้ง อ.${sample.city} จ.${sample.province} ${postalCode}`,
            };
          }
        }
      }

      // Step A5: Verified full-zip special area (only if active row count still meets expected full count!)
      const isVerifiedFullUp =
        KNOWN_FULL_UPCOUNTRY_ZIP_MIN_COUNTS[postalCode] !== undefined &&
        upCandidates.length >= KNOWN_FULL_UPCOUNTRY_ZIP_MIN_COUNTS[postalCode];
      const isVerifiedFullTo =
        includeTourism &&
        KNOWN_FULL_TOURISM_ZIP_MIN_COUNTS[postalCode] !== undefined &&
        toCandidates.length >= KNOWN_FULL_TOURISM_ZIP_MIN_COUNTS[postalCode];

      if (isVerifiedFullUp || isVerifiedFullTo) {
        const sample = (isVerifiedFullUp ? upCandidates : toCandidates).find(
          (c) => (!province || c.normProvince === province) && (!district || doesCityMatch(district, c.normCity))
        ) || (isVerifiedFullUp ? upCandidates[0] : toCandidates[0]);
        return {
          isSpecial: true,
          needsReview: false,
          category: sample.category,
          categoryLabel: getCategoryLabel(sample.category),
          confidence: "zip-full",
          postalCode,
          matchedEntry: sample,
          candidateAreas: provFiltered,
          reason: `${getCategoryLabel(sample.category)} Flash: รหัสไปรษณีย์ ${postalCode} จ.${sample.province}`,
        };
      }

      // Step A6: Known partial zip OR previously full zip that Flash partially reduced OR brand-new dynamic zip
      const isKnownPartial = KNOWN_PARTIAL_SPECIAL_ZIPS.has(postalCode);

      // If explicit subdistrict is present and did NOT match any candidate above, it is a normal subdistrict!
      if (subdistrict) {
        return { ...empty, postalCode };
      }

      // If explicit district contradicts ALL candidates (e.g. "อ.เมืองตราด 23000" when candidate is "อ.เกาะกูด",
      // or "อ.คลองท่อม 81120" when candidate is "อ.เกาะลันตา"), it is definitely NOT special!
      if (district && !provFiltered.some((c) => doesCityMatch(district, c.normCity))) {
        return { ...empty, postalCode };
      }

      // Brand-new zip added by Flash in a future auto-update with >= 4 subdistricts and no contradicting subdistrict/district
      if (!isKnownPartial && KNOWN_FULL_UPCOUNTRY_ZIP_MIN_COUNTS[postalCode] === undefined && KNOWN_FULL_TOURISM_ZIP_MIN_COUNTS[postalCode] === undefined && provFiltered.length >= 4) {
        const sample = provFiltered[0];
        return {
          isSpecial: true,
          needsReview: false,
          category: sample.category,
          categoryLabel: getCategoryLabel(sample.category),
          confidence: "zip-dynamic",
          postalCode,
          matchedEntry: sample,
          candidateAreas: provFiltered,
          reason: `${getCategoryLabel(sample.category)} Flash: รหัสไปรษณีย์ ${postalCode} จ.${sample.province} (${provFiltered.length} ตำบล)`,
        };
      }

      // Partial/ambiguous zip with NO subdistrict written in address -> flag for 1-click visual review!
      const relevantCandidates = district
        ? provFiltered.filter((c) => doesCityMatch(district, c.normCity))
        : provFiltered;
      const listNames = [...new Set(relevantCandidates.map((c) => `ต.${c.district}`))].slice(0, 5).join(", ");
      const sample = relevantCandidates[0] || provFiltered[0];
      return {
        isSpecial: false,
        needsReview: true,
        category: sample.category,
        categoryLabel: getCategoryLabel(sample.category),
        confidence: null,
        postalCode,
        matchedEntry: null,
        candidateAreas: relevantCandidates,
        reason: `รหัส ${postalCode} มีเฉพาะบางตำบลที่เป็น${getCategoryLabel(sample.category)} (${listNames}) — กรุณาตรวจตำบลในที่อยู่`,
      };
    }

    // Valid 5-digit postal code was present and is NOT in Flash's active lists at all.
    return { ...empty, postalCode };
  }

  // 2) Fallback path when address completely lacks a 5-digit postal code
  if (!province) return empty;

  const provUp = index.byProvinceUp.get(province) || [];
  const provTo = includeTourism ? index.byProvinceTo.get(province) || [] : [];
  const provCandidates = provUp.length && provTo.length
    ? [...provUp, ...provTo]
    : provUp.length
      ? provUp
      : provTo;
  if (provCandidates.length === 0) return empty;

  // Exact province + district + subdistrict match
  if (subdistrict && district) {
    const exact = provCandidates.find(
      (c) => c.normDistrict === subdistrict && doesCityMatch(district, c.normCity)
    );
    if (exact) {
      return {
        isSpecial: true,
        needsReview: false,
        category: exact.category,
        categoryLabel: getCategoryLabel(exact.category),
        confidence: "exact",
        postalCode: exact.postalCode,
        matchedEntry: exact,
        candidateAreas: [exact],
        reason: formatAreaDetail(exact, "ไม่มีรหัสไปรษณีย์"),
      };
    }
  }

  // Whole-district match without zip (e.g. "อ.ปาย จ.แม่ฮ่องสอน", "อ.เกาะสมุย จ.สุราษฎร์ธานี")
  if (district) {
    const distEntries = provCandidates.filter((c) => doesCityMatch(district, c.normCity));
    if (distEntries.length > 0) {
      const sample = distEntries[0];
      const distKey = `${sample.normProvince}|${sample.normCity}`;
      const minSubs = KNOWN_FULL_DISTRICT_MIN_SUBDISTRICTS[distKey];
      const activeSubs =
        sample.category === "upcountry"
          ? index.districtSubdistrictsUp.get(distKey)?.size || 0
          : index.districtSubdistrictsTo.get(distKey)?.size || 0;
      if (minSubs && activeSubs >= minSubs) {
        return {
          isSpecial: true,
          needsReview: false,
          category: sample.category,
          categoryLabel: getCategoryLabel(sample.category),
          confidence: "district-match",
          postalCode: sample.postalCode,
          matchedEntry: sample,
          candidateAreas: distEntries,
          reason: `${getCategoryLabel(sample.category)} Flash: ทั้ง อ.${sample.city} จ.${sample.province}`,
        };
      }
    }
  }

  // Whole-province match without zip (ปัตตานี, ยะลา, นราธิวาส, and ภูเก็ต when tourism enabled)
  const fullProvSpec = KNOWN_FULL_PROVINCE_MIN_ROWS[province];
  if (fullProvSpec) {
    if (fullProvSpec.category === "upcountry" && provUp.length >= fullProvSpec.min) {
      const sample = provUp[0];
      return {
        isSpecial: true,
        needsReview: false,
        category: "upcountry",
        categoryLabel: getCategoryLabel("upcountry"),
        confidence: "province-full",
        postalCode: "",
        matchedEntry: sample,
        candidateAreas: [],
        reason: `พื้นที่ห่างไกล Flash: ทั้ง จ.${sample.province}`,
      };
    }
    if (fullProvSpec.category === "tourism" && includeTourism && provTo.length >= fullProvSpec.min) {
      const sample = provTo[0];
      return {
        isSpecial: true,
        needsReview: false,
        category: "tourism",
        categoryLabel: getCategoryLabel("tourism"),
        confidence: "province-full",
        postalCode: "",
        matchedEntry: sample,
        candidateAreas: [],
        reason: `พื้นที่ท่องเที่ยวพิเศษ Flash: ทั้ง จ.${sample.province}`,
      };
    }
  }

  return empty;
}

/**
 * Extracts the configured special-area shipping fee (in Baht) from a label string
 * such as "พื้นที่พิเศษ(ค่าส่ง90บาท)". Falls back to 90 when missing/invalid.
 * @param {string} [labelText]
 * @returns {number}
 */
export function extractSpecialAreaLabelFeeBaht(labelText = DEFAULT_SPECIAL_AREA_LABEL) {
  const arabic = thaiToArabic(String(labelText || ""));
  const feeMatch =
    arabic.match(/ค่าส่ง\s*(\d{1,4})/) ||
    arabic.match(/(\d{1,4})\s*(?:บาท|฿)/) ||
    arabic.match(/(\d{2,4})/);
  if (feeMatch) {
    const parsed = parseInt(feeMatch[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 5000) {
      return parsed;
    }
  }
  return DEFAULT_SPECIAL_AREA_FEE_BAHT;
}

/**
 * Parses an individual customer's custom special-area shipping fee (in Baht).
 * Accepts numbers or strings (including Thai numerals). Returns `null` if blank/invalid.
 * @param {number|string|null|undefined} value
 * @returns {number|null}
 */
export function parseSpecialShippingFee(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    const rounded = Math.round(value);
    return rounded >= 1 && rounded <= 9999 ? rounded : null;
  }
  const arabic = thaiToArabic(String(value)).trim();
  if (!arabic) return null;
  const digitsMatch = arabic.match(/\d+/);
  if (!digitsMatch) return null;
  const parsed = parseInt(digitsMatch[0], 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 9999) return null;
  return parsed;
}

/**
 * Resolves an individual customer's custom special-area shipping fee across:
 * 1. Direct `customer.specialShippingFee`
 * 2. Active address entry inside `customer.addresses`
 * 3. Central `address_book[normKey].specialShippingFee` or its active address entry
 * Returns `null` when no individual fee is saved (meaning use the default label/fee).
 *
 * @param {object|null} customer
 * @param {Record<string, any>|null} [addressBook]
 * @returns {number|null}
 */
export function resolveCustomerSpecialShippingFee(customer, addressBook = null) {
  if (!customer || typeof customer !== "object") return null;

  const directFee = parseSpecialShippingFee(customer.specialShippingFee);
  if (directFee !== null) return directFee;

  const pickActiveAddrFee = (rawList, selectedId, activeAddrText) => {
    const list = Array.isArray(rawList)
      ? rawList.filter(Boolean)
      : rawList && typeof rawList === "object"
        ? Object.values(rawList).filter(Boolean)
        : [];
    if (list.length === 0) return null;
    let active = null;
    if (selectedId) {
      active = list.find((a) => a && a.id === selectedId) || null;
    }
    if (!active && activeAddrText) {
      const trimmed = String(activeAddrText).trim();
      active = list.find((a) => a && typeof a.address === "string" && a.address.trim() === trimmed) || null;
    }
    if (!active && list.length === 1) {
      active = list[0];
    }
    return active ? parseSpecialShippingFee(active.specialShippingFee) : null;
  };

  const fromCustAddrs = pickActiveAddrFee(
    customer.addresses,
    customer.selectedAddressId,
    customer.address
  );
  if (fromCustAddrs !== null) return fromCustAddrs;

  if (!customer.ambiguousName && addressBook && typeof addressBook === "object" && customer.name) {
    const normKey = String(customer.name)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[.#$[\]/]/g, "_");
    const bookEntry = normKey ? addressBook[normKey] : null;
    if (bookEntry && typeof bookEntry === "object") {
      const bookFee = parseSpecialShippingFee(bookEntry.specialShippingFee);
      if (bookFee !== null) return bookFee;
      const fromBookAddrs = pickActiveAddrFee(
        bookEntry.addresses,
        customer.selectedAddressId || bookEntry.selectedAddressId,
        customer.address || bookEntry.address
      );
      if (fromBookAddrs !== null) return fromBookAddrs;
    }
  }

  return null;
}

/**
 * Formats the shipping label special-area tag using a template (default "พื้นที่พิเศษ(ค่าส่ง90บาท)")
 * and an optional per-customer custom shipping fee (e.g. 70 -> "พื้นที่พิเศษ(ค่าส่ง70บาท)").
 *
 * @param {{ template?: string, feeBaht?: number|string|null }} [options]
 * @returns {string}
 */
export function formatSpecialAreaLabel({
  template = DEFAULT_SPECIAL_AREA_LABEL,
  feeBaht = null,
} = {}) {
  const baseTemplate = String(template || "").trim() || DEFAULT_SPECIAL_AREA_LABEL;
  const customFee = parseSpecialShippingFee(feeBaht);
  if (customFee === null) {
    return baseTemplate;
  }

  const normalizedTemplate = thaiToArabic(baseTemplate);
  if (/ค่าส่ง\s*\d+\s*บาท/.test(normalizedTemplate)) {
    return normalizedTemplate.replace(/ค่าส่ง\s*\d+\s*บาท/, `ค่าส่ง${customFee}บาท`);
  }
  if (/\d+\s*(?:บาท|฿)/.test(normalizedTemplate)) {
    return normalizedTemplate.replace(/\d+(\s*(?:บาท|฿))/, `${customFee}$1`);
  }
  return `${baseTemplate}(ค่าส่ง${customFee}บาท)`;
}

/**
 * Safely reads persisted special-area UI preferences from localStorage (works in Node/Vitest without DOM).
 * @param {Storage|null} [customStorage]
 * @returns {{ includeTourism: boolean, labelText: string, labelFeeBaht: number }}
 */
export function getFlashSpecialAreaPreferences(customStorage = null) {
  let storage = customStorage;
  if (!storage) {
    try {
      storage = typeof localStorage !== "undefined" ? localStorage : null;
    } catch {
      storage = null;
    }
  }
  let includeTourism = true;
  let labelText = DEFAULT_SPECIAL_AREA_LABEL;
  if (storage) {
    try {
      if (storage.getItem(FLASH_INCLUDE_TOURISM_KEY) === "false") {
        includeTourism = false;
      }
      const savedLabel = String(storage.getItem(FLASH_LABEL_TEXT_KEY) || "").trim();
      if (savedLabel) {
        labelText = savedLabel;
      }
    } catch {
      /* Storage may be restricted */
    }
  }
  return {
    includeTourism,
    labelText,
    labelFeeBaht: extractSpecialAreaLabelFeeBaht(labelText),
  };
}

/**
 * Synchronously returns the freshest locally available Flash Express special areas dataset
 * (comparing localStorage cache vs bundled official snapshot) without requiring Firebase imports.
 * @param {Storage|null} [customStorage]
 */
export function getBestLocalFlashSpecialAreaDataset(customStorage = null) {
  const bundled = getBundledFlashSpecialAreaDataset();
  let storage = customStorage;
  if (!storage) {
    try {
      storage = typeof localStorage !== "undefined" ? localStorage : null;
    } catch {
      storage = null;
    }
  }
  if (!storage) return bundled;
  try {
    const raw = storage.getItem(FLASH_LOCAL_STORAGE_KEY);
    if (!raw) return bundled;
    const local = validateFlashSpecialAreaDataset(JSON.parse(raw));
    if (!local) return bundled;
    if (local.updatedAtMs !== bundled.updatedAtMs) {
      return local.updatedAtMs > bundled.updatedAtMs ? local : bundled;
    }
    return local.checkedAtMs > bundled.checkedAtMs ? local : bundled;
  } catch {
    return bundled;
  }
}

const OFFSHORE_ISLAND_ALIAS_KEYWORDS = ["เกาะเสม็ด", "เกาะหลีเป๊ะ", "เกาะอาดัง", "เกาะตะรุเตา", "เกาะพีพี"];

/**
 * Determines whether a matched Flash Express special tourist area is an offshore island
 * subject to Flash's extra +30 Baht island surcharge (total +60 Baht for 0-7 kg).
 * @param {ReturnType<typeof matchFlashSpecialArea>|null} matchResult
 * @returns {boolean}
 */
export function isFlashTourismIslandMatch(matchResult) {
  if (!matchResult?.isSpecial || matchResult.category !== "tourism") return false;
  const entry = matchResult.matchedEntry;
  if (!entry) return false;
  if (entry.normCity?.startsWith("เกาะ") || entry.normDistrict?.startsWith("เกาะ")) return true;
  if (entry.postalCode === "81210") return true; // เกาะพีพี (ต.อ่าวนาง)
  if (entry.postalCode === "91000" && entry.normDistrict === "ปูยู") return true; // เกาะปูยู จ.สตูล
  const reason = String(matchResult.reason || "");
  if (OFFSHORE_ISLAND_ALIAS_KEYWORDS.some((kw) => reason.includes(kw))) return true;
  return false;
}

/**
 * Computes Flash Express official surcharge estimate (0-7 kg baseline) and shop label fee for a matched special area.
 * - พื้นที่ห่างไกล (upcountry): Flash +50 บาท
 * - พื้นที่ท่องเที่ยวพิเศษ (tourism mainland): Flash +30 บาท
 * - พื้นที่ท่องเที่ยวพิเศษหมู่เกาะ (tourism island): Flash +60 บาท (+30 ท่องเที่ยว +30 หมู่เกาะ)
 *
 * @param {ReturnType<typeof matchFlashSpecialArea>|null} matchResult
 * @param {{ labelText?: string, labelFeeBaht?: number }} [options]
 */
export function getFlashSpecialAreaFeeInfo(matchResult, options = {}) {
  if (!matchResult?.isSpecial) return null;
  const labelFeeBaht =
    typeof options.labelFeeBaht === "number" && options.labelFeeBaht > 0
      ? Math.round(options.labelFeeBaht)
      : extractSpecialAreaLabelFeeBaht(options.labelText);

  if (matchResult.category === "tourism") {
    const isIsland = isFlashTourismIslandMatch(matchResult);
    const flashSurchargeBaht = isIsland
      ? FLASH_TOURISM_SURCHARGE_BAHT + FLASH_ISLAND_EXTRA_SURCHARGE_BAHT
      : FLASH_TOURISM_SURCHARGE_BAHT;
    return {
      category: "tourism",
      isIsland,
      zoneTypeLabel: isIsland ? "พื้นที่ท่องเที่ยวพิเศษหมู่เกาะ" : "พื้นที่ท่องเที่ยวพิเศษ",
      flashSurchargeBaht,
      labelFeeBaht,
      surchargeText: `+${flashSurchargeBaht}฿`,
    };
  }

  return {
    category: "upcountry",
    isIsland: false,
    zoneTypeLabel: "พื้นที่ห่างไกล",
    flashSurchargeBaht: FLASH_UPCOUNTRY_SURCHARGE_BAHT,
    labelFeeBaht,
    surchargeText: `+${FLASH_UPCOUNTRY_SURCHARGE_BAHT}฿`,
  };
}

/**
 * Resolves a customer's active shipping address & postal code consistently across
 * inline `delivery_customers` fields, multi-address `addresses[]`, and `address_book`.
 *
 * @param {object|null} customer
 * @param {Record<string, any>|null} [addressBook]
 * @returns {{ address: string, postalCode: string }}
 */
export function resolveCustomerAddressForSpecialCheck(customer, addressBook = null) {
  if (!customer || typeof customer !== "object") {
    return { address: "", postalCode: "" };
  }
  const directAddr = typeof customer.address === "string" ? customer.address.trim() : "";
  const directZip = customer.postalCode ? String(customer.postalCode).trim() : "";
  if (directAddr || directZip) {
    return { address: directAddr, postalCode: directZip };
  }

  const pickFromList = (rawList, selectedId) => {
    const list = Array.isArray(rawList)
      ? rawList.filter(Boolean)
      : rawList && typeof rawList === "object"
        ? Object.values(rawList).filter(Boolean)
        : [];
    if (list.length === 0) return null;
    const picked = (selectedId && list.find((a) => a && a.id === selectedId)) || list[0];
    if (!picked || typeof picked !== "object") return null;
    const addr = typeof picked.address === "string" ? picked.address.trim() : "";
    const zip = picked.postalCode ? String(picked.postalCode).trim() : "";
    return addr || zip ? { address: addr, postalCode: zip } : null;
  };

  const fromCustomerList = pickFromList(customer.addresses, customer.selectedAddressId);
  if (fromCustomerList) return fromCustomerList;

  if (!customer.ambiguousName && addressBook && typeof addressBook === "object" && customer.name) {
    const normKey = String(customer.name)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[.#$[\]/]/g, "_");
    const bookEntry = normKey ? addressBook[normKey] : null;
    if (bookEntry && typeof bookEntry === "object") {
      const bookAddr = typeof bookEntry.address === "string" ? bookEntry.address.trim() : "";
      const bookZip = bookEntry.postalCode ? String(bookEntry.postalCode).trim() : "";
      if (bookAddr || bookZip) {
        return { address: bookAddr, postalCode: bookZip };
      }
      const fromBookList = pickFromList(bookEntry.addresses, customer.selectedAddressId || bookEntry.selectedAddressId);
      if (fromBookList) return fromBookList;
    }
  }

  return { address: "", postalCode: "" };
}

/**
 * Formats a concise Thai status summary for tooltip/toolbar display.
 * @param {object} dataset
 * @returns {string}
 */
export function formatFlashDatasetDate(dataset) {
  const ms = dataset?.checkedAtMs || dataset?.updatedAtMs || 0;
  if (!ms) return "-";
  try {
    const d = new Date(ms);
    return d.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "2-digit",
    });
  } catch {
    return "-";
  }
}
