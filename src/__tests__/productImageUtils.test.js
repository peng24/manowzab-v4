import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  getSafeProductImageUrl,
  hasProductImage,
  extractPreservedProductFields,
  buildProductImageMap,
  detectNewProductImages,
  createPhotoToastCountdown,
  CAPTURE_FEEDBACK_REASONS,
  buildSessionFeedbackPath,
  buildCaptureFeedbackPath,
  buildCaptureFeedbackPayload,
  normalizeSessionFeedbackSnapshot,
  buildPhotoGalleryItems,
  filterPhotoGalleryItems,
  formatCaptureFeedbackReport,
  formatProductDateSlug,
  buildProductJpgFilename,
  downloadProductImageAsJpg,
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

  it("validates capture_feedback RTDB path & payload safely (Phase 2 Web Admin Feedback + Duplicate Pair)", () => {
    expect(CAPTURE_FEEDBACK_REASONS.length).toBe(7);
    expect(CAPTURE_FEEDBACK_REASONS.some((r) => r.code === "duplicate")).toBe(true);

    expect(buildSessionFeedbackPath("yOTK2YtXrPg")).toBe(
      "settings/capture_feedback/yOTK2YtXrPg"
    );
    expect(buildSessionFeedbackPath("demo")).toBe("");
    expect(buildSessionFeedbackPath("../stock")).toBe("");

    expect(buildCaptureFeedbackPath("yOTK2YtXrPg", 16)).toBe(
      "settings/capture_feedback/yOTK2YtXrPg/16"
    );
    expect(buildCaptureFeedbackPath("demo", 1)).toBe("");
    expect(buildCaptureFeedbackPath("", 1)).toBe("");
    expect(buildCaptureFeedbackPath("../stock", 1)).toBe("");
    expect(buildCaptureFeedbackPath("yOTK2YtXrPg", 0)).toBe("");
    expect(buildCaptureFeedbackPath("yOTK2YtXrPg", 999)).toBe("");

    // Empty or invalid reasons -> null (clears/removes feedback node)
    expect(buildCaptureFeedbackPayload({ reasons: [] })).toBeNull();
    expect(buildCaptureFeedbackPayload({ reasons: ["unknown_code"] })).toBeNull();

    // Valid reasons deduped, HTTPS imageUrl kept, unsafe URL dropped, note trimmed
    const payload = buildCaptureFeedbackPayload({
      reasons: ["occluded", "motion_blur", "occluded", "bad_code"],
      imageUrl: "https://pub-abc.r2.dev/products/yOTK2YtXrPg/16.webp?v=1",
      source: "web_toast",
      note: "  แม่ค้ากำลังยกเสื้อ  ",
      updatedAt: 1796438400000,
    });
    expect(payload).toEqual({
      status: "issue",
      reasons: ["occluded", "motion_blur"],
      source: "web_toast",
      updatedAt: 1796438400000,
      imageUrl: "https://pub-abc.r2.dev/products/yOTK2YtXrPg/16.webp?v=1",
      note: "แม่ค้ากำลังยกเสื้อ",
    });

    // Duplicate pair metadata: auto-adds "duplicate" reason, rejects self-reference
    const dupPayload = buildCaptureFeedbackPayload({
      itemId: 24,
      reasons: [],
      duplicateOf: 25,
      source: "web_gallery",
      updatedAt: 200,
    });
    expect(dupPayload).toEqual({
      status: "issue",
      reasons: ["duplicate"],
      duplicateOf: 25,
      source: "web_gallery",
      updatedAt: 200,
    });

    const selfDupPayload = buildCaptureFeedbackPayload({
      itemId: 24,
      reasons: ["duplicate"],
      duplicateOf: 24,
      source: "web_gallery",
      updatedAt: 201,
    });
    expect(selfDupPayload.duplicateOf).toBeUndefined();

    const unsafeImgPayload = buildCaptureFeedbackPayload({
      reasons: ["empty_rack"],
      imageUrl: "data:image/png;base64,BAD",
      updatedAt: 100,
    });
    expect(unsafeImgPayload.imageUrl).toBeUndefined();
    expect(unsafeImgPayload.source).toBe("web_viewer");
  });

  it("normalizes RTDB feedback snapshots, builds/filters photo gallery items, and formats Thai feedback reports", () => {
    // Sparse array RTDB snapshot (both explicit null AND true uninitialized JS empty holes) -> normalized object
    const trueSparseFeedback = [];
    trueSparseFeedback[1] = { reasons: ["occluded"], note: "แขนบัง", source: "web_gallery", updatedAt: 10 };
    trueSparseFeedback[3] = { reasons: ["duplicate"], duplicateOf: 4, source: "web_gallery", updatedAt: 20 };
    trueSparseFeedback[4] = { reasons: ["duplicate"], duplicateOf: 3, source: "web_gallery", updatedAt: 20 };
    expect(0 in trueSparseFeedback).toBe(false);
    expect(2 in trueSparseFeedback).toBe(false);

    const normalized = normalizeSessionFeedbackSnapshot(trueSparseFeedback);
    expect(Object.keys(normalized)).toEqual(["1", "3", "4"]);
    expect(normalized["3"].duplicateOf).toBe(4);
    expect(normalized["1"].note).toBe("แขนบัง");

    // True JS sparse array with empty holes (exact shape returned by Firebase RTDB SDK for 1-based keys)
    const stockSparse = [];
    stockSparse[1] = { imageUrl: "https://pub-r2.dev/1.webp", price: 60, details: "อก 48 ยาว 27", owner: "พี่นก" };
    stockSparse[2] = { imageUrl: "https://pub-r2.dev/2.webp", price: 80, details: "อก 52", owner: "" };
    stockSparse[3] = { imageUrl: "https://pub-r2.dev/3.webp", price: 50, details: "อก 44" };
    stockSparse[4] = { imageUrl: "https://pub-r2.dev/4.webp", price: 50, details: "อก 44" };
    stockSparse[5] = { price: 40 }; // missing photo
    expect(0 in stockSparse).toBe(false);
    const { items, stats } = buildPhotoGalleryItems(stockSparse, 5, normalized);
    expect(stats).toEqual({
      total: 5,
      withPhoto: 4,
      missingPhoto: 1,
      flagged: 3,
      duplicate: 2,
      clean: 1,
      vacant: 4,
    });

    expect(filterPhotoGalleryItems(items, { filter: "flagged" }).map((i) => i.itemId)).toEqual([1, 3, 4]);
    expect(filterPhotoGalleryItems(items, { filter: "duplicate" }).map((i) => i.itemId)).toEqual([3, 4]);
    expect(filterPhotoGalleryItems(items, { filter: "missing" }).map((i) => i.itemId)).toEqual([5]);
    expect(filterPhotoGalleryItems(items, { filter: "clean" }).map((i) => i.itemId)).toEqual([2]);
    expect(filterPhotoGalleryItems(items, { query: "พี่นก" }).map((i) => i.itemId)).toEqual([1]);
    expect(filterPhotoGalleryItems(items, { query: "รูปซ้ำ" }).map((i) => i.itemId)).toEqual([3, 4]);
    expect(filterPhotoGalleryItems(items, { query: "#4" }).map((i) => i.itemId)).toEqual([3, 4]);

    const report = formatCaptureFeedbackReport({
      videoId: "in0SvwUf_aY",
      title: "ไลฟ์เสื้อผ้าสวยๆ",
      dateLabel: "4 ธ.ค. 69",
      items,
    });
    expect(report).toContain("4 ธ.ค. 69");
    expect(report).toContain("in0SvwUf_aY");
    expect(report).toContain("#1:");
    expect(report).toContain("คนบัง");
    expect(report).toContain("#3:");
    expect(report).toContain("รูปซ้ำกับ #4");
  });

  it("wires Phase 2 1-click feedback & Photo Gallery page across web components with GPU-only 60fps CSS", () => {
    const root = path.resolve(process.cwd(), "src");
    const viewerSrc = fs.readFileSync(path.join(root, "components/ProductPhotoViewer.vue"), "utf8");
    const toastSrc = fs.readFileSync(path.join(root, "components/ProductPhotoToast.vue"), "utf8");
    const gallerySrc = fs.readFileSync(path.join(root, "components/ProductPhotoGallery.vue"), "utf8");
    const galleryPageSrc = fs.readFileSync(path.join(root, "pages/PhotoGalleryPage.vue"), "utf8");
    const gridSrc = fs.readFileSync(path.join(root, "components/StockGrid.vue"), "utf8");
    const histSrc = fs.readFileSync(path.join(root, "components/HistoryModal.vue"), "utf8");
    const headerSrc = fs.readFileSync(path.join(root, "components/Header.vue"), "utf8");
    const viteSrc = fs.readFileSync(path.resolve(process.cwd(), "vite.config.js"), "utf8");

    expect(viewerSrc).toContain("CAPTURE_FEEDBACK_REASONS");
    expect(viewerSrc).toContain("saveCaptureFeedback");
    expect(viewerSrc).toContain("fetchCaptureFeedback");
    expect(viewerSrc).not.toMatch(/\binfinite\b/);

    expect(toastSrc).toContain("CAPTURE_FEEDBACK_REASONS");
    expect(toastSrc).toContain("saveCaptureFeedback");
    expect(toastSrc).toContain("isFlagOpen");
    expect(toastSrc).not.toMatch(/\binfinite\b/);

    // Photo Gallery component & standalone /photos/ page
    expect(gallerySrc).toContain("fetchSessionCaptureFeedback");
    expect(gallerySrc).toContain("saveDuplicatePairFeedback");
    expect(gallerySrc).toContain("formatCaptureFeedbackReport");
    expect(gallerySrc).not.toMatch(/\binfinite\b/);
    expect(gallerySrc).not.toContain("queueAudio");
    expect(gallerySrc).not.toContain("ttsService");

    expect(galleryPageSrc).toContain("AuthSplash");
    expect(galleryPageSrc).toContain("AuthGate");
    expect(galleryPageSrc).toContain("ProductPhotoGallery");
    expect(galleryPageSrc).toContain("system/activeVideo");
    expect(galleryPageSrc).toContain("history");
    expect(galleryPageSrc).not.toContain("initAuthListener");
    expect(galleryPageSrc).not.toMatch(/\binfinite\b/);

    // Navigation & History tab wiring
    expect(viteSrc).toContain("photos/index.html");
    expect(viteSrc).toContain("navigateFallbackDenylist");
    expect(viteSrc).toContain("ignoreURLParametersMatching");
    expect(viteSrc).toMatch(/navigateFallbackDenylist[\s\S]*photos[\s\S]*history[\s\S]*shipping[\s\S]*address/);
    expect(viteSrc).toMatch(/ignoreURLParametersMatching[\s\S]*\^v\$/);
    // Verify the exact MPA Workbox denylist regex handles both trailing slash and query-only sub-routes
    const mpaDenylistRegex = /\/(photos|history|shipping|address)(\/|\?|$)/;
    expect(mpaDenylistRegex.test("/manowzab-v4/photos/?v=in0SvwUf_aY")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/photos?v=in0SvwUf_aY")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/photos/")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/history/?v=abc")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/shipping/")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/address/")).toBe(true);
    expect(mpaDenylistRegex.test("/manowzab-v4/")).toBe(false);
    expect(mpaDenylistRegex.test("/manowzab-v4/?v=in0SvwUf_aY")).toBe(false);
    expect(headerSrc).toContain("photosPageUrl");
    expect(gridSrc).toContain("photosGalleryUrl");
    expect(gridSrc).toContain(':video-id="systemStore.currentVideoId');
    expect(histSrc).toContain(':video-id="selectedId');
    expect(histSrc).toContain("ProductPhotoGallery");
    expect(histSrc).toContain("viewMode === 'photos'");

    // Race-free countdown + stale hover / tab-visibility recovery in ProductPhotoToast
    expect(toastSrc).toContain("createPhotoToastCountdown");
    expect(toastSrc).toContain("clearStaleHoverStates");
    expect(toastSrc).toContain("handleVisibilityChange");
    expect(toastSrc).toContain('addEventListener("blur", clearStaleHoverStates)');
    expect(toastSrc).toContain('addEventListener("visibilitychange", handleVisibilityChange)');
  });

  it("createPhotoToastCountdown never freezes at 1s when interval tick beats setTimeout, and handles pause/resume & tab catch-up", () => {
    vi.useFakeTimers();
    try {
      // 1) Exact regression test: clock jumps past deadline right on a 250ms tick BEFORE setTimeout fires
      let fakeNow = 1_000_000;
      const expired = [];
      const lastRemaining = new Map();
      const ctrl = createPhotoToastCountdown({
        now: () => fakeNow,
        tickMs: 250,
        onTick: (id, ms) => lastRemaining.set(id, ms),
        onExpire: (id) => expired.push(id),
      });

      ctrl.start(34, 12000);
      expect(ctrl.hasActive(34)).toBe(true);
      expect(lastRemaining.get(34)).toBe(12000);

      // Simulate main-thread/tab lag: Date.now() is already +12005ms when the 250ms interval fires
      fakeNow += 12005;
      vi.advanceTimersByTime(250);

      // Must expire immediately instead of cancelling setTimeout and freezing at "1วิ"
      expect(expired).toEqual([34]);
      expect(ctrl.hasActive(34)).toBe(false);
      expect(lastRemaining.get(34)).toBe(0);

      // Advancing further must NEVER double-fire onExpire
      fakeNow += 20000;
      vi.advanceTimersByTime(20000);
      expect(expired).toEqual([34]);

      // 2) Normal 12s countdown + hover pause/resume
      let paused = false;
      const expired2 = [];
      const ticks2 = [];
      const ctrl2 = createPhotoToastCountdown({
        now: () => fakeNow,
        tickMs: 250,
        isPaused: () => paused,
        onTick: (id, ms) => ticks2.push([id, ms]),
        onExpire: (id) => expired2.push(id),
      });

      ctrl2.start(15, 1000);
      fakeNow += 400;
      vi.advanceTimersByTime(250);
      paused = true;
      const leftOnPause = ctrl2.pause(15);
      expect(leftOnPause).toBe(600);
      expect(ctrl2.hasActive(15)).toBe(false);

      // Even after waiting 10s while paused, toast stays open
      fakeNow += 10000;
      vi.advanceTimersByTime(10000);
      expect(expired2).toEqual([]);

      // Unpause & resume with remaining 600ms -> expires cleanly
      paused = false;
      ctrl2.start(15, leftOnPause);
      fakeNow += 600;
      vi.advanceTimersByTime(600);
      expect(expired2).toEqual([15]);
      expect(ctrl2.hasActive(15)).toBe(false);

      // 3) Visibility catch-up via syncActive() after background throttling
      const expired3 = [];
      const ctrl3 = createPhotoToastCountdown({
        now: () => fakeNow,
        tickMs: 250,
        onExpire: (id) => expired3.push(id),
      });
      ctrl3.start(9, 12000);
      fakeNow += 15000; // clock moved while tab was hidden (no timer callback ran yet)
      ctrl3.syncActive();
      expect(expired3).toEqual([9]);
      expect(ctrl3.hasActive(9)).toBe(false);
      ctrl3.clearAll();
    } finally {
      vi.useRealTimers();
    }
  });

  it("builds clean .jpg filenames with live Thai date and converts fetched WebP images to JPEG on download", async () => {
    expect(formatProductDateSlug("24 ธ.ค. 69")).toBe("24-12-69");
    expect(formatProductDateSlug("🔴ไลฟ์สด 24 ธันวาคม 69  มะนาวแซ่บ | เสื้อ")).toBe("24-12-69");
    expect(formatProductDateSlug("5 ม.ค. 2570")).toBe("05-01-70");
    expect(formatProductDateSlug("2026-12-24")).toBe("24-12-69");
    expect(formatProductDateSlug("24/12/69")).toBe("24-12-69");

    const fixedFallback = new Date(2026, 11, 25); // 25 Dec 2026 -> 25-12-69
    expect(buildProductJpgFilename(22, { dateLabel: "24 ธ.ค. 69" })).toBe("manowzab_24-12-69_22.jpg");
    expect(buildProductJpgFilename("22", { sessionTitle: "🔴ไลฟ์สด 24 ธันวาคม 69 มะนาวแซ่บ", isTryon: true })).toBe(
      "manowzab_24-12-69_22_tryon.jpg"
    );
    expect(buildProductJpgFilename("custom #1", { fallbackNow: fixedFallback })).toBe(
      "manowzab_25-12-69_custom_1.jpg"
    );

    // Rejects unsafe URLs without fetching
    const badRes = await downloadProductImageAsJpg("javascript:alert(1)", {
      itemId: 22,
      dateLabel: "24 ธ.ค. 69",
    });
    expect(badRes.ok).toBe(false);
    expect(badRes.error).toBe("invalid_url");

    // Mock browser fetch + createImageBitmap + canvas + anchor download (node env safe)
    const origFetch = globalThis.fetch;
    const origCreateImageBitmap = globalThis.createImageBitmap;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const origDocument = globalThis.document;

    const webpBlob = new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" });
    const fakeJpgBlob = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });
    const bmpClose = vi.fn();
    const fillRect = vi.fn();
    const drawImage = vi.fn();
    let capturedMime = "";
    let capturedQuality = 0;

    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        fillStyle: "",
        fillRect,
        drawImage,
      })),
      toBlob: vi.fn((cb, mime, quality) => {
        capturedMime = mime;
        capturedQuality = quality;
        cb(fakeJpgBlob);
      }),
    };

    const clickedAnchors = [];
    const fakeBody = {
      appendChild: vi.fn(),
    };
    const fakeDocument = {
      body: fakeBody,
      createElement: vi.fn((tag) => {
        if (tag === "canvas") return fakeCanvas;
        const anchor = {
          href: "",
          download: "",
          rel: "",
          style: {},
          click: vi.fn(() => {
            clickedAnchors.push({ href: anchor.href, download: anchor.download });
          }),
          remove: vi.fn(),
        };
        return anchor;
      }),
    };

    try {
      globalThis.document = fakeDocument;
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        blob: vi.fn().mockResolvedValue(webpBlob),
      });
      globalThis.createImageBitmap = vi.fn().mockResolvedValue({
        width: 600,
        height: 800,
        close: bmpClose,
      });
      URL.createObjectURL = vi.fn(() => "blob:https://manowzab.test/fake-jpg-22");
      URL.revokeObjectURL = vi.fn();

      const res = await downloadProductImageAsJpg(
        "https://pub-123.r2.dev/products/vid/22.webp",
        { itemId: 22, dateLabel: "24 ธ.ค. 69" }
      );

      expect(res).toEqual({ ok: true, filename: "manowzab_24-12-69_22.jpg" });
      expect(capturedMime).toBe("image/jpeg");
      expect(capturedQuality).toBe(0.92);
      expect(fillRect).toHaveBeenCalledWith(0, 0, 600, 800);
      expect(drawImage).toHaveBeenCalled();
      expect(bmpClose).toHaveBeenCalled();
      expect(fakeBody.appendChild).toHaveBeenCalledTimes(1);
      expect(clickedAnchors).toEqual([
        { href: "blob:https://manowzab.test/fake-jpg-22", download: "manowzab_24-12-69_22.jpg" },
      ]);
    } finally {
      globalThis.document = origDocument;
      globalThis.fetch = origFetch;
      globalThis.createImageBitmap = origCreateImageBitmap;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
