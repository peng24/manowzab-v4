import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getSafeProductImageUrl,
  hasProductImage,
  extractPreservedProductFields,
  buildProductImageMap,
  detectNewProductImages,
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

  it("buildProductImageMap & detectNewProductImages detect only genuine new/updated HTTPS photos", () => {
    const u1 = "https://pub-abc.r2.dev/products/vid1/1.webp?v=100";
    const u2 = "https://pub-abc.r2.dev/products/vid1/2.webp?v=200";
    const u2Updated = "https://pub-abc.r2.dev/products/vid1/2.webp?v=250";
    const u3Tryon = "https://pub-abc.r2.dev/products/vid1/3_tryon.webp?v=300";

    // Baseline hydration: existing photos should produce zero events when unchanged
    const initialStock = {
      1: { owner: "พี่นก", price: 80, imageUrl: u1, imageUpdatedAt: 100 },
      bad: { imageUrl: "data:image/webp;base64,BAD" },
    };
    const baseline = buildProductImageMap(initialStock);
    expect(baseline.size).toBe(1);
    expect(baseline.get(1)?.imageUrl).toBe(u1);

    // Owner/price edit on #1 without image change -> zero events
    const afterBooking = {
      1: { owner: "พี่อ้อย", price: 60, imageUrl: u1, imageUpdatedAt: 100 },
    };
    const bookingRes = detectNewProductImages(baseline, afterBooking);
    expect(bookingRes.events).toHaveLength(0);

    // Brand-new photo arrives on #2 -> emits isUpdated: false
    const afterNewPhoto = {
      1: { owner: "พี่อ้อย", price: 60, imageUrl: u1, imageUpdatedAt: 100 },
      2: { price: 80, imageUrl: u2, imageUpdatedAt: 200 },
      99: { imageUrl: "http://insecure.example/99.webp" }, // blocked
    };
    const newPhotoRes = detectNewProductImages(bookingRes.nextImageMap, afterNewPhoto);
    expect(newPhotoRes.events).toHaveLength(1);
    expect(newPhotoRes.events[0]).toMatchObject({
      itemId: 2,
      displayUrl: u2,
      isUpdated: false,
      isTryon: false,
      imageUpdatedAt: 200,
    });

    // Multi-event batch: #2 regenerated + #3 try-on added -> sorted newest-first
    const afterBatch = {
      ...afterNewPhoto,
      2: { price: 60, imageUrl: u2Updated, imageUpdatedAt: 250 },
      3: { price: 80, tryonImageUrl: u3Tryon, imageUpdatedAt: 300 },
    };
    const batchRes = detectNewProductImages(newPhotoRes.nextImageMap, afterBatch);
    expect(batchRes.events).toHaveLength(2);
    expect(batchRes.events[0]).toMatchObject({
      itemId: 3,
      displayUrl: u3Tryon,
      isTryon: true,
      isUpdated: false,
    });
    expect(batchRes.events[1]).toMatchObject({
      itemId: 2,
      displayUrl: u2Updated,
      isTryon: false,
      isUpdated: true,
    });

    // Removing images (e.g. cleared board) produces zero events and clears map
    const clearedRes = detectNewProductImages(batchRes.nextImageMap, {});
    expect(clearedRes.events).toHaveLength(0);
    expect(clearedRes.nextImageMap.size).toBe(0);
  });

  it("mounts bottom-left horizontal ProductPhotoToast in App.vue with GPU-only finite animations and zero audio/chat calls", () => {
    const root = path.resolve(process.cwd(), "src");
    const appSrc = fs.readFileSync(path.join(root, "App.vue"), "utf8");
    const toastSrc = fs.readFileSync(path.join(root, "components/ProductPhotoToast.vue"), "utf8");

    expect(appSrc).toContain("ProductPhotoToast");
    expect(toastSrc).toContain("product-photo-toast-stack");
    expect(toastSrc).toContain("left: 20px");
    expect(toastSrc).toContain("bottom: 20px");
    expect(toastSrc).toContain("width: 120px");
    expect(toastSrc).toContain("height: 160px");
    expect(toastSrc).toContain("TransitionGroup");
    expect(toastSrc).toContain("buildProductImageMap");
    expect(toastSrc).toContain("detectNewProductImages");
    expect(toastSrc).toContain("hydratedVideoId");
    // 60fps & Zero Price TTS / Zero Chat invariants
    expect(toastSrc).not.toMatch(/\binfinite\b/);
    expect(toastSrc).not.toContain("queueAudio");
    expect(toastSrc).not.toContain("ttsService");
    expect(toastSrc).toContain("prefers-reduced-motion");
  });
});
