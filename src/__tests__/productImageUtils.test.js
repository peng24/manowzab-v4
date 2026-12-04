import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getSafeProductImageUrl,
  hasProductImage,
  extractPreservedProductFields,
} from "../utils/productImageUtils.js";

describe("productImageUtils (Cloudflare R2 HTTPS safety & cancel preservation)", () => {
  it("accepts valid HTTPS R2 URLs and blocks Base64, HTTP, and javascript: XSS", () => {
    const valid = "https://pub-123456.r2.dev/products/AbCdEfGh123/15.webp?v=1764830000000";
    expect(getSafeProductImageUrl(valid)).toBe(valid);
    expect(getSafeProductImageUrl(`  ${valid}  `)).toBe(valid);

    expect(getSafeProductImageUrl("data:image/webp;base64,UklGRh4AAABXRUJQ")).toBe("");
    expect(getSafeProductImageUrl("http://pub-123456.r2.dev/products/15.webp")).toBe("");
    expect(getSafeProductImageUrl("javascript:alert(1)")).toBe("");
    expect(getSafeProductImageUrl("")).toBe("");
    expect(getSafeProductImageUrl(null)).toBe("");
    expect(getSafeProductImageUrl(12345)).toBe("");
  });

  it("detects main and try-on product images safely", () => {
    expect(hasProductImage(null)).toBe(false);
    expect(hasProductImage({ price: 80 })).toBe(false);
    expect(hasProductImage({ imageUrl: "data:image/png;base64,xxx" })).toBe(false);
    expect(
      hasProductImage({ imageUrl: "https://pub-abc.r2.dev/products/vid1/1.webp?v=1" })
    ).toBe(true);
    expect(
      hasProductImage({ tryonImageUrl: "https://pub-abc.r2.dev/products/vid1/1_tryon.webp?v=2" })
    ).toBe(true);
  });

  it("preserves price, details, and R2 image URLs while stripping booking owner fields on cancel", () => {
    const item = {
      owner: "พี่นก",
      uid: "UC_12345",
      time: 1764830000000,
      queue: [{ owner: "พี่อ้อย" }],
      backdated: true,
      price: 80,
      details: "  อก 48-50 ยาว 28  ",
      imageUrl: "https://pub-abc.r2.dev/products/vid1/14.webp?v=100",
      tryonImageUrl: "https://pub-abc.r2.dev/products/vid1/14_tryon.webp?v=200",
      imageUpdatedAt: 1764830000200,
    };

    const kept = extractPreservedProductFields(item);
    expect(kept).toEqual({
      price: 80,
      details: "อก 48-50 ยาว 28",
      imageUrl: "https://pub-abc.r2.dev/products/vid1/14.webp?v=100",
      tryonImageUrl: "https://pub-abc.r2.dev/products/vid1/14_tryon.webp?v=200",
      imageUpdatedAt: 1764830000200,
    });
    expect(kept.owner).toBeUndefined();
    expect(kept.uid).toBeUndefined();
    expect(kept.queue).toBeUndefined();
  });

  it("drops unsafe imageUrl values and returns empty object when item has no preserved metadata", () => {
    expect(
      extractPreservedProductFields({
        owner: "ลูกค้า",
        imageUrl: "data:image/jpeg;base64,BAD",
        imageUpdatedAt: 123456,
      })
    ).toEqual({});
  });

  it("wires imageUrl & tryonImageUrl into StockItemCard/StockGrid v-memo and both modals", () => {
    const root = path.resolve(process.cwd(), "src");
    const cardSrc = fs.readFileSync(path.join(root, "components/StockItemCard.vue"), "utf8");
    const gridSrc = fs.readFileSync(path.join(root, "components/StockGrid.vue"), "utf8");
    const histSrc = fs.readFileSync(path.join(root, "components/HistoryModal.vue"), "utf8");

    expect(cardSrc).toContain("item.imageUrl");
    expect(cardSrc).toContain("item.tryonImageUrl");
    expect(cardSrc).toContain("stock-photo-icon");

    expect(gridSrc).toContain("getStockItem(i).imageUrl");
    expect(gridSrc).toContain("ProductPhotoViewer");

    expect(histSrc).toContain("ProductPhotoViewer");
    expect(histSrc).toContain("history-photo-icon");
    expect(histSrc).toContain("extractPreservedProductFields");
  });
});
