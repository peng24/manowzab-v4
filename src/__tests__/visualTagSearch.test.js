import { describe, it, expect } from "vitest";
import {
  extractVisualQueryFromText,
  getVisualTagMeta,
  isVisualGarmentInquiry,
  searchStockByVisualQuery,
  matchesGalleryVisualSearch,
} from "../utils/visualTagSearchUtils";
import { resolveSmartAnswer, isSmartQuestionText } from "../utils/smartAnswerUtils";
import {
  buildPhotoGalleryItems,
  filterPhotoGalleryItems,
  extractPreservedProductFields,
} from "../utils/productImageUtils";

const DEC24_SAMPLE_STOCK = {
  "1": {
    price: 50,
    details: "อก 48 ยาว 31 ไซส์ 2XL",
    owner: "พี่หญิง",
    imageUrl: "https://cdn.example.com/1.webp",
    visualTags: ["หลากสี", "ลายกราฟิก", "ลายดอก", "แขนกุด", "คอกลม"],
  },
  "5": {
    price: 60,
    details: "อก 48-50 ยาว 28 ไซส์ 2XL สีขาว",
    owner: "แม่ตุ๊ก",
    imageUrl: "https://cdn.example.com/5.webp",
    visualTags: ["สีขาว", "ฉลุ", "ลายลูกไม้", "คอกลม", "ตาข่าย"],
  },
  "8": {
    price: 60,
    details: "อก 48 ยาว 29",
    owner: "พี่หนิง",
    imageUrl: "https://cdn.example.com/8.webp",
    visualTags: ["สีดำ", "ลายลูกไม้", "ฉลุ", "คอวี", "แขนยาว"],
  },
  "15": {
    price: 20,
    details: "อก 52-54 ยาว 31",
    owner: "",
    imageUrl: "https://cdn.example.com/15.webp",
    visualTags: ["สีแดง", "ลายดอก", "แขนสั้น", "คอกลม"],
  },
  "25": {
    price: 60,
    details: "อก 46 ยาว 27",
    owner: "",
    imageUrl: "https://cdn.example.com/25.webp",
    visualTags: ["สีดำ", "สีพื้น", "คอวี", "แขนกุด"],
  },
  "45": {
    price: 50,
    details: "อก 40-42 ยาว 21",
    owner: "คุณกำไร",
    imageUrl: "https://cdn.example.com/45.webp",
    visualTags: ["สีดำ", "แขนกุด", "เสื้อกั๊ก", "ลูกฟูก"],
  },
};

describe("Visual Attribute Tag Search & Customer Description Matching", () => {
  it("matches real Dec 24 customer question 'ตัวฉลุดำอก44ยังอยู่ไหมค่ะ' to #8", () => {
    const q = extractVisualQueryFromText("ตัวฉลุดำอก44ยังอยู่ไหมค่ะ");
    expect(q.colors).toContain("สีดำ");
    expect(q.patterns).toContain("ฉลุ");
    expect(q.bust).toBe(44);
    expect(isVisualGarmentInquiry("ตัวฉลุดำอก44ยังอยู่ไหมค่ะ")).toBe(true);
    expect(isSmartQuestionText("ตัวฉลุดำอก44ยังอยู่ไหมค่ะ")).toBe(true);

    const matches = searchStockByVisualQuery(DEC24_SAMPLE_STOCK, "ตัวฉลุดำอก44ยังอยู่ไหมค่ะ");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].itemId).toBe(8);

    const answer = resolveSmartAnswer(
      { text: "ตัวฉลุดำอก44ยังอยู่ไหมค่ะ", displayName: "ชิติกา", uid: "UC_test1" },
      { stockData: DEC24_SAMPLE_STOCK }
    );
    expect(answer).not.toBeNull();
    expect(answer.category).toBe("visual-search");
    expect(answer.itemId).toBe(8);
    expect(answer.headline).toContain("#8");
    expect(answer.headline).toContain("พี่หนิง");
    expect(answer.pills[0].action).toBe("jump-to-item");
    expect(answer.pills[0].itemId).toBe(8);
  });

  it("matches real Dec 24 admin description 'มะระ เอาสีแดง 20บาท' to #15 (vacant)", () => {
    const answer = resolveSmartAnswer(
      { text: "มะระ เอาสีแดง 20บาท", displayName: "Manowzab", isAdmin: true },
      { stockData: DEC24_SAMPLE_STOCK }
    );
    expect(answer).not.toBeNull();
    expect(answer.category).toBe("visual-search");
    expect(answer.itemId).toBe(15);
    expect(answer.headline).toContain("#15");
    expect(answer.headline).toContain("ยังว่าง");
    expect(answer.tone).toBe("emerald");
  });

  it("shows green checkmark (NOT ❌) when the matched item is already booked by the SAME customer", () => {
    const stockOwnedByMara = {
      ...DEC24_SAMPLE_STOCK,
      "15": { ...DEC24_SAMPLE_STOCK["15"], owner: "มะระ" },
    };
    const answer = resolveSmartAnswer(
      {
        text: "มะระ เอาสีแดง 20บาท",
        displayName: "Manowzab",
        proxyCustomerName: "มะระ",
        isAdmin: true,
      },
      { stockData: stockOwnedByMara }
    );
    expect(answer).not.toBeNull();
    expect(answer.itemId).toBe(15);
    expect(answer.tone).toBe("emerald");
    expect(answer.headline).toContain("✅ มะระได้แล้ว");
    expect(answer.headline).not.toContain("❌");
    expect(answer.pills[0].tone).toBe("emerald");
    expect(answer.pills[0].text).toContain("✅ มะระ");
    expect(answer.pills[0].text).not.toContain("❌");
  });

  it("matches 'เสื้อแขนกุดสีดำยังว่างไหม' to #25 (vacant black sleeveless)", () => {
    const matches = searchStockByVisualQuery(DEC24_SAMPLE_STOCK, "เสื้อแขนกุดสีดำยังว่างไหม");
    expect(matches[0].itemId).toBe(25);
    expect(matches[0].isVacant).toBe(true);
  });

  it("does NOT trigger visual search on casual greetings or chatter", () => {
    expect(isVisualGarmentInquiry("สวัสดีค่ะ")).toBe(false);
    expect(isVisualGarmentInquiry("หิวข้าวแต่ต้องอดใจไว้")).toBe(false);
    expect(isVisualGarmentInquiry("รับค่ะ")).toBe(false);
  });

  it("supports vacant filter, visualTag chip filter, and multi-token Thai search in Photo Gallery", () => {
    const { items, stats } = buildPhotoGalleryItems(DEC24_SAMPLE_STOCK, 45, {});
    expect(stats.vacant).toBeGreaterThanOrEqual(2);

    const vacantOnly = filterPhotoGalleryItems(items, { filter: "vacant" });
    expect(vacantOnly.some((it) => it.itemId === 15)).toBe(true);
    expect(vacantOnly.some((it) => it.itemId === 8)).toBe(false);

    const eyeletItems = filterPhotoGalleryItems(items, { visualTag: "ฉลุ" });
    expect(eyeletItems.map((it) => it.itemId)).toEqual([5, 8]);

    const searchBlackEyelet = filterPhotoGalleryItems(items, { query: "ฉลุ ดำ" });
    expect(searchBlackEyelet.map((it) => it.itemId)).toEqual([8]);

    const searchRedFloralVacant = filterPhotoGalleryItems(items, { query: "ว่าง ลายดอก แดง" });
    expect(searchRedFloralVacant.map((it) => it.itemId)).toEqual([15]);

    expect(matchesGalleryVisualSearch(items.find((i) => i.itemId === 15), "แดง 20")).toBe(true);
  });

  it("preserves visualTags when canceling/clearing an item's owner", () => {
    const kept = extractPreservedProductFields(DEC24_SAMPLE_STOCK["8"]);
    expect(kept.visualTags).toEqual(["สีดำ", "ลายลูกไม้", "ฉลุ", "คอวี", "แขนยาว"]);
    expect(kept.price).toBe(60);
    expect(kept.imageUrl).toBe("https://cdn.example.com/8.webp");
  });

  it("assigns distinct category colors and swatches to each visual tag group", () => {
    const white = getVisualTagMeta("สีขาว");
    const red = getVisualTagMeta("สีแดง");
    const eyelet = getVisualTagMeta("ฉลุ");
    const floral = getVisualTagMeta("ลายดอก");
    const roundNeck = getVisualTagMeta("คอกลม");
    const sleeve = getVisualTagMeta("แขนสั้น");
    const fabric = getVisualTagMeta("ตาข่าย");

    expect(white.category).toBe("color");
    expect(white.swatch).toBe("#ffffff");
    expect(red.className).not.toBe(white.className);
    expect(eyelet.category).toBe("pattern");
    expect(floral.className).not.toBe(eyelet.className);
    expect(roundNeck.category).toBe("style");
    expect(sleeve.className).not.toBe(roundNeck.className);
    expect(fabric.category).toBe("fabric");
    expect(white.order).toBeLessThan(eyelet.order);
    expect(eyelet.order).toBeLessThan(roundNeck.order);
    expect(roundNeck.order).toBeLessThan(fabric.order);
  });
});
