/**
 * Visual Attribute Tag Search & Customer Description Matching Utilities
 * Matches Thai customer/admin garment descriptions (e.g. "ตัวฉลุดำอก44ยังอยู่ไหมค่ะ",
 * "มะระ เอาสีแดง 20บาท", "ลายดอก อก 48 ว่าง") against stock items' Marqo-FashionSigLIP
 * `visualTags`, `details`, `price`, and `owner` — pure, O(N), zero side effects.
 */

import { normalizeChatText } from "./chatParserUtils";

// Synonym table mapping Thai customer phrases -> canonical visualTags from fashion_tag_bank.npz
const COLOR_SYNONYMS = [
  { tag: "สีดำ", regex: /(?:สีดำ|ดำ(?![าำะ]))/i },
  { tag: "สีขาว", regex: /(?:สีขาว|ขาว)/i },
  { tag: "สีแดง", regex: /(?:สีแดง|แดง|เลือดหมู)/i },
  { tag: "สีกรม", regex: /(?:สีกรม|กรมท่า|กรม|น้ำเงิน|สีน้ำเงิน)/i },
  { tag: "สีฟ้า", regex: /(?:สีฟ้า|ฟ้า)/i },
  { tag: "สีชมพู", regex: /(?:สีชมพู|ชมพู|บานเย็น|โอรส)/i },
  { tag: "สีเขียว", regex: /(?:สีเขียว|เขียว|ขี้ม้า)/i },
  { tag: "สีเหลือง", regex: /(?:สีเหลือง|เหลือง|มัสตาร์ด)/i },
  { tag: "สีส้ม", regex: /(?:สีส้ม|ส้ม|อิฐ)/i },
  { tag: "สีม่วง", regex: /(?:สีม่วง|ม่วง)/i },
  { tag: "สีน้ำตาล", regex: /(?:สีน้ำตาล|น้ำตาล|กาแฟ)/i },
  { tag: "สีครีม", regex: /(?:สีครีม|ครีม|เบจ|กากี)/i },
  { tag: "สีเทา", regex: /(?:สีเทา|เทา)/i },
  { tag: "หลากสี", regex: /(?:หลากสี|สีสัน|ลายสี)/i },
];

const PATTERN_SYNONYMS = [
  { tag: "ฉลุ", regex: /(?:ฉลุ|ฉลู|ตาไก่)/i },
  { tag: "ลายลูกไม้", regex: /(?:ลายลูกไม้|ลูกไม้)/i },
  { tag: "ลายดอก", regex: /(?:ลายดอก|ดอกไม้|ดอกเล็ก|ดอกใหญ่)/i },
  { tag: "ลายจุด", regex: /(?:ลายจุด|จุดเล็ก|จุดใหญ่|โพลก้า)/i },
  { tag: "ลายทาง", regex: /(?:ลายทาง|ลายริ้ว|ทางขวาง|ทางตรง)/i },
  { tag: "ลายสก็อต", regex: /(?:ลายสก็อต|สก็อต|ตาราง)/i },
  { tag: "ลายเสือ", regex: /(?:ลายเสือ|ลายเสีอ)/i },
  { tag: "ลายกราฟิก", regex: /(?:ลายกราฟิก|กราฟิก|ลายวินเทจ|โบฮีเมียน)/i },
  { tag: "สีพื้น", regex: /(?:สีพื้น|พื้นเรียบ|เรียบๆ)/i },
];

const STYLE_SYNONYMS = [
  { tag: "คอวี", regex: /คอวี/i },
  { tag: "คอกลม", regex: /คอกลม/i },
  { tag: "คอปก", regex: /(?:คอปก|มีปก|โปโล)/i },
  { tag: "สายเดี่ยว", regex: /สายเดี่ยว/i },
  { tag: "แขนกุด", regex: /(?:แขนกุด|เสื้อกล้าม)/i },
  { tag: "แขนสั้น", regex: /แขนสั้น/i },
  { tag: "แขนยาว", regex: /แขนยาว/i },
  { tag: "แขนพอง", regex: /(?:แขนพอง|แขนตุ๊กตา|แขนระบาย)/i },
  { tag: "เสื้อคลุม", regex: /(?:เสื้อคลุม|เสือคลุม|คาร์ดิแกน|คลุม)/i },
  { tag: "เดรส", regex: /(?:เดรส|ชุดกระโปรง)/i },
  { tag: "เชิ้ต", regex: /(?:เชิ้ต|เสื้อเชิ้ต|กระดุมหน้า)/i },
  { tag: "ระบาย", regex: /(?:ระบาย|ผูกโบว์|อัดพลีท|พลีท)/i },
  { tag: "เสื้อกั๊ก", regex: /(?:เสื้อกั๊ก|กั๊ก)/i },
];

const FABRIC_SYNONYMS = [
  { tag: "ผ้ายีนส์", regex: /(?:ผ้ายีนส์|ยีนส์)/i },
  { tag: "ไหมพรม", regex: /ไหมพรม/i },
  { tag: "ชีฟอง", regex: /ชีฟอง/i },
  { tag: "ตาข่าย", regex: /ตาข่าย/i },
  { tag: "ผ้ายืด", regex: /(?:ผ้ายืด|คอตตอน)/i },
  { tag: "ลูกฟูก", regex: /(?:ลูกฟูก|กำมะหยี่)/i },
];

const BUST_QUERY_REGEX = /(?:รอบอก|อก)\s*(\d{2})(?:\s*[-/]\s*(\d{2}))?/i;
const PRICE_QUERY_REGEX = /(?:(?:ราคา|ตัวละ)\s*(\d{2,3})|(\d{2,3})\s*(?:บาท|บ\.|฿))/i;
const VACANT_QUERY_REGEX = /(?:ว่าง|ยังอยู่|เหลือ|อยู่มั้ย|อยู่ไหม)/i;
const VISUAL_INQUIRY_INTENT_REGEX = /(?:ยังอยู่|อยู่ไหม|อยู่มั้ย|ว่างไหม|ว่างมั้ย|เหลือไหม|เหลือมั้ย|มีไหม|มีมั้ย|เบอร์อะไร|รหัสอะไร|ตัวที่เท่าไหร่|ตัวที่เท่าไร|รายการที่เท่าไหร่|รายการที่เท่าไร|ตัวไหน|ขอดู|เอาตัว|เอาสี|รับสี|อยากได้)/i;

/**
 * Extracts structured garment search attributes from a Thai customer/admin message or gallery search box.
 * @param {string} rawText
 */
export function extractVisualQueryFromText(rawText) {
  const text = normalizeChatText(rawText || "");
  if (!text) {
    return {
      colors: [],
      patterns: [],
      styles: [],
      fabrics: [],
      bust: null,
      price: null,
      onlyVacant: false,
      hasInquiryIntent: false,
      cueCount: 0,
      allTags: [],
    };
  }

  const colors = COLOR_SYNONYMS.filter((s) => s.regex.test(text)).map((s) => s.tag);
  const patterns = PATTERN_SYNONYMS.filter((s) => s.regex.test(text)).map((s) => s.tag);
  const styles = STYLE_SYNONYMS.filter((s) => s.regex.test(text)).map((s) => s.tag);
  const fabrics = FABRIC_SYNONYMS.filter((s) => s.regex.test(text)).map((s) => s.tag);

  let bust = null;
  const bustMatch = text.match(BUST_QUERY_REGEX);
  if (bustMatch) {
    const b1 = parseInt(bustMatch[1], 10);
    if (b1 >= 30 && b1 <= 70) bust = b1;
  }

  let price = null;
  const priceMatch = text.match(PRICE_QUERY_REGEX);
  if (priceMatch) {
    const p = parseInt(priceMatch[1] || priceMatch[2], 10);
    if (p >= 10 && p <= 500) price = p;
  }

  const onlyVacant = VACANT_QUERY_REGEX.test(text);
  const hasInquiryIntent = VISUAL_INQUIRY_INTENT_REGEX.test(text);
  const allTags = [...new Set([...colors, ...patterns, ...styles, ...fabrics])];
  const cueCount = allTags.length + (bust !== null ? 1 : 0) + (price !== null ? 1 : 0);

  return {
    colors,
    patterns,
    styles,
    fabrics,
    bust,
    price,
    onlyVacant,
    hasInquiryIntent,
    cueCount,
    allTags,
  };
}

/**
 * Returns true if a chat message is a visual garment description inquiry/request
 * suitable for Smart Answer visual search (never fires on bare chatter or pure greetings).
 * @param {string} rawText
 */
export function isVisualGarmentInquiry(rawText) {
  const q = extractVisualQueryFromText(rawText);
  if (q.allTags.length === 0) return false;
  // Require either >= 2 cues (e.g. "สีดำ ฉลุ", "สีแดง 20บาท", "ลายดอก อก48")
  // OR 1 visual tag + clear inquiry/selection intent (e.g. "ตัวสีขาวยังอยู่ไหม", "มีลายดอกไหม")
  return q.cueCount >= 2 || q.hasInquiryIntent;
}

/**
 * Parses bust range `[min, max]` from an item's `details` string (e.g. "อก 48-50 ยาว 28").
 * @param {string} details
 * @returns {[number, number]|null}
 */
export function parseItemBustRange(details) {
  if (!details || typeof details !== "string") return null;
  const m = details.match(/อก\s*(\d{2})(?:\s*[-/]\s*(\d{2}))?/);
  if (!m) return null;
  const b1 = parseInt(m[1], 10);
  const b2 = m[2] ? parseInt(m[2], 10) : b1;
  if (isNaN(b1) || b1 < 30 || b1 > 75) return null;
  return [Math.min(b1, b2), Math.max(b1, b2)];
}

/**
 * Ranks stock items matching a Thai visual description query against `visualTags`, `details`, `price`, `owner`.
 * @param {Object|Array} stockItems - Firebase stock map `{ "1": {...}, ... }` or array
 * @param {string} rawText
 * @param {Object} [options]
 * @param {number} [options.limit=3]
 * @param {number} [options.minScore=3.0]
 */
export function searchStockByVisualQuery(stockItems, rawText, { limit = 3, minScore = 3.0 } = {}) {
  const q = extractVisualQueryFromText(rawText);
  if (!stockItems || q.allTags.length === 0) return [];

  const entries = Array.isArray(stockItems)
    ? stockItems.map((item, idx) => [String(item?.itemId ?? idx), item])
    : Object.entries(stockItems);

  const results = [];
  const colorSet = new Set(COLOR_SYNONYMS.map((c) => c.tag));

  for (const [key, item] of entries) {
    if (!item || typeof item !== "object") continue;
    const itemId = parseInt(item.itemId ?? key, 10);
    if (isNaN(itemId) || itemId < 1) continue;

    const visualTags = Array.isArray(item.visualTags)
      ? item.visualTags.filter((t) => typeof t === "string" && t.trim())
      : [];
    const detailsText = String(item.details || item.size || "");
    const itemPrice = Number(item.price) || 0;
    const itemOwner = String(item.owner || "").trim();

    // Build combined searchable tag set from both Marqo-FashionSigLIP visualTags and spoken details
    const itemTagSet = new Set(visualTags);
    const detailsQuery = extractVisualQueryFromText(detailsText);
    for (const dt of detailsQuery.allTags) itemTagSet.add(dt);

    if (itemTagSet.size === 0 && !detailsText && itemPrice <= 0) continue;

    let score = 0;
    const matchedTags = [];

    // 1. Color matching
    const itemColors = [...itemTagSet].filter((t) => colorSet.has(t));
    for (const qc of q.colors) {
      if (itemTagSet.has(qc)) {
        score += 4.0;
        matchedTags.push(qc);
      } else if (itemColors.length > 0) {
        score -= 1.8;
      }
    }

    // 2. Pattern matching (with lace <-> eyelet cross-credit for Thai shoppers)
    for (const qp of q.patterns) {
      if (itemTagSet.has(qp)) {
        score += 3.5;
        matchedTags.push(qp);
      } else if (
        (qp === "ฉลุ" && itemTagSet.has("ลายลูกไม้")) ||
        (qp === "ลายลูกไม้" && itemTagSet.has("ฉลุ"))
      ) {
        score += 2.6;
        matchedTags.push(qp === "ฉลุ" ? "ลายลูกไม้" : "ฉลุ");
      }
    }

    // 3. Style matching
    for (const qs of q.styles) {
      if (itemTagSet.has(qs)) {
        score += 2.6;
        matchedTags.push(qs);
      }
    }

    // 4. Fabric matching
    for (const qf of q.fabrics) {
      if (itemTagSet.has(qf)) {
        score += 2.6;
        matchedTags.push(qf);
      }
    }

    // Require at least one visual tag hit so pure price/bust never creates false visual matches
    if (matchedTags.length === 0) continue;

    // 5. Bust proximity matching
    if (q.bust !== null) {
      const range = parseItemBustRange(detailsText);
      if (range) {
        const [bMin, bMax] = range;
        if (q.bust >= bMin && q.bust <= bMax) {
          score += 2.5;
        } else {
          const dist = Math.min(Math.abs(q.bust - bMin), Math.abs(q.bust - bMax));
          if (dist <= 4) score += 1.4;
          else if (dist <= 6) score += 0.4;
          else score -= 1.2;
        }
      }
    }

    // 6. Exact price matching
    if (q.price !== null && itemPrice > 0) {
      if (itemPrice === q.price) score += 3.2;
      else score -= 1.8;
    }

    // 7. Gentle tie-breaker for vacant items when shopper asks availability
    if (q.onlyVacant && !itemOwner) {
      score += 0.25;
    }

    if (score >= minScore) {
      results.push({
        itemId,
        score: Math.round(score * 100) / 100,
        matchedTags: [...new Set(matchedTags)],
        visualTags,
        price: itemPrice,
        details: detailsText,
        owner: itemOwner,
        isVacant: !itemOwner,
        imageUrl: item.imageUrl || "",
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.itemId - b.itemId);
  return results.slice(0, limit);
}

/**
 * Checks whether a single photo gallery card matches a multi-token Thai search string
 * (e.g. "ฉลุ ดำ", "ลายดอก อก 48", "ว่าง แดง 20", "#15").
 * @param {Object} item
 * @param {string} rawQuery
 */
export function matchesGalleryVisualSearch(item, rawQuery) {
  const trimmed = normalizeChatText(rawQuery || "").trim().toLowerCase();
  if (!trimmed) return true;

  const tags = Array.isArray(item.visualTags) ? item.visualTags : [];
  const haystack = [
    `#${item.itemId}`,
    String(item.itemId),
    String(item.owner || ""),
    item.owner ? "จองแล้ว ขายแล้ว" : "ว่าง ยังว่าง",
    String(item.details || ""),
    item.price > 0 ? `${item.price} ฿${item.price} ${item.price}บาท` : "",
    ...tags,
    ...(item.feedback?.reasons || []),
    item.feedback?.duplicateOf ? `ซ้ำ #${item.feedback.duplicateOf}` : "",
  ]
    .join(" ")
    .toLowerCase();

  // Also map colloquial color/pattern words in query (e.g. "ดำ" -> matches "สีดำ", "ฉลู" -> "ฉลุ")
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (haystack.includes(tok)) continue;
    const mapped = extractVisualQueryFromText(tok).allTags;
    const hitMapped = mapped.some((t) => {
      const tl = t.toLowerCase();
      if (haystack.includes(tl)) return true;
      if (tl === "ฉลุ" && haystack.includes("ลายลูกไม้")) return true;
      if (tl === "ลายลูกไม้" && haystack.includes("ฉลุ")) return true;
      return false;
    });
    if (!hitMapped) return false;
  }
  return true;
}

const COLOR_TAG_META = Object.freeze({
  สีดำ: { className: "vtag-c-black", swatch: "#18181b" },
  สีขาว: { className: "vtag-c-white", swatch: "#ffffff" },
  สีแดง: { className: "vtag-c-red", swatch: "#ef4444" },
  สีกรม: { className: "vtag-c-navy", swatch: "#1e3a8a" },
  สีฟ้า: { className: "vtag-c-sky", swatch: "#38bdf8" },
  สีชมพู: { className: "vtag-c-pink", swatch: "#f472b6" },
  สีเขียว: { className: "vtag-c-green", swatch: "#22c55e" },
  สีเหลือง: { className: "vtag-c-yellow", swatch: "#facc15" },
  สีส้ม: { className: "vtag-c-orange", swatch: "#fb923c" },
  สีม่วง: { className: "vtag-c-purple", swatch: "#a855f7" },
  สีน้ำตาล: { className: "vtag-c-brown", swatch: "#b45309" },
  สีครีม: { className: "vtag-c-cream", swatch: "#f5e6c8" },
  สีเทา: { className: "vtag-c-gray", swatch: "#94a3b8" },
  หลากสี: {
    className: "vtag-c-multi",
    swatch: "conic-gradient(#f43f5e, #f59e0b, #22c55e, #38bdf8, #a855f7, #f43f5e)",
  },
});

const PATTERN_TAG_CLASS = Object.freeze({
  ฉลุ: "vtag-p-lace",
  ลายลูกไม้: "vtag-p-lace",
  ลายดอก: "vtag-p-floral",
  ลายกราฟิก: "vtag-p-floral",
  ลายทาง: "vtag-p-geo",
  ลายจุด: "vtag-p-geo",
  ลายสก็อต: "vtag-p-geo",
  ลายเสือ: "vtag-p-geo",
  สีพื้น: "vtag-p-solid",
});

const STYLE_TAG_CLASS = Object.freeze({
  คอวี: "vtag-s-neck",
  คอกลม: "vtag-s-neck",
  คอปก: "vtag-s-neck",
  สายเดี่ยว: "vtag-s-sleeve",
  แขนกุด: "vtag-s-sleeve",
  แขนสั้น: "vtag-s-sleeve",
  แขนยาว: "vtag-s-sleeve",
  แขนพอง: "vtag-s-sleeve",
  เสื้อคลุม: "vtag-s-cut",
  เดรส: "vtag-s-cut",
  เชิ้ต: "vtag-s-cut",
  ระบาย: "vtag-s-cut",
  เสื้อกั๊ก: "vtag-s-cut",
});

const FABRIC_TAGS_SET = new Set(FABRIC_SYNONYMS.map((f) => f.tag));

/**
 * Returns visual styling & grouping metadata for a canonical Thai fashion tag so
 * colors, patterns, styles, and fabrics each get a distinct color/swatch for instant scanning.
 *
 * @param {string} rawTag
 * @returns {{ category: "color"|"pattern"|"style"|"fabric"|"other", order: number, className: string, swatch: string }}
 */
export function getVisualTagMeta(rawTag) {
  const tag = typeof rawTag === "string" ? rawTag.trim() : "";
  if (COLOR_TAG_META[tag]) {
    return {
      category: "color",
      order: 0,
      className: COLOR_TAG_META[tag].className,
      swatch: COLOR_TAG_META[tag].swatch,
    };
  }
  if (PATTERN_TAG_CLASS[tag]) {
    return {
      category: "pattern",
      order: 1,
      className: PATTERN_TAG_CLASS[tag],
      swatch: "",
    };
  }
  if (STYLE_TAG_CLASS[tag]) {
    return {
      category: "style",
      order: 2,
      className: STYLE_TAG_CLASS[tag],
      swatch: "",
    };
  }
  if (FABRIC_TAGS_SET.has(tag)) {
    return {
      category: "fabric",
      order: 3,
      className: "vtag-fabric",
      swatch: "",
    };
  }
  return {
    category: "other",
    order: 4,
    className: "vtag-other",
    swatch: "",
  };
}
