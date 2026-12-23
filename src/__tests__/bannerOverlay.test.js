import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  formatThaiBannerDate,
  resolveBannerDateLabel,
  computeOverlayScale,
} from "../utils/bannerDateUtils.js";

const ROOT = process.cwd();

describe("Live Broadcast Overlay Banner (/banner/)", () => {
  it("formats Thailand (Asia/Bangkok) date into full Thai Buddhist Era even across UTC midnight", () => {
    // 2026-12-19 17:30 UTC is 2026-12-20 00:30 in Bangkok (UTC+7)
    const utcEvening = new Date("2026-12-19T17:30:00.000Z");
    expect(formatThaiBannerDate(utcEvening, "Asia/Bangkok")).toBe("20 ธันวาคม 2569");

    // 2027-01-01 01:00 Bangkok (2026-12-31 18:00 UTC) -> New Year BE 2570
    const newYearBkk = new Date("2026-12-31T18:00:00.000Z");
    expect(formatThaiBannerDate(newYearBkk, "Asia/Bangkok")).toBe("1 มกราคม 2570");
  });

  it("resolves default auto date and supports ISO, Thai BE slash, and custom date overrides", () => {
    const fixedNow = new Date("2026-12-20T05:00:00.000Z");
    expect(resolveBannerDateLabel("", fixedNow, "Asia/Bangkok")).toBe("20 ธันวาคม 2569");
    expect(resolveBannerDateLabel(null, fixedNow, "Asia/Bangkok")).toBe("20 ธันวาคม 2569");
    expect(resolveBannerDateLabel("2026-12-25", fixedNow)).toBe("25 ธันวาคม 2569");
    expect(resolveBannerDateLabel("25/12/69", fixedNow)).toBe("25 ธันวาคม 2569");
    expect(resolveBannerDateLabel("25/12/2569", fixedNow)).toBe("25 ธันวาคม 2569");
    expect(resolveBannerDateLabel("1 มกราคม 2570", fixedNow)).toBe("1 มกราคม 2570");
  });

  it("scales proportionally to fit CameraFi Live overlay viewports without clipping", () => {
    // Narrow mobile overlay box (360 x 180)
    const mobileScale = computeOverlayScale(360, 180, 660, 248, 18);
    expect(mobileScale).toBeCloseTo((360 - 36) / 660, 3);

    // Wide HD overlay box (1080 x 420)
    const hdScale = computeOverlayScale(1080, 420, 660, 248, 18);
    expect(hdScale).toBeGreaterThan(1.4);
    expect(hdScale).toBeLessThanOrEqual(3);

    // Invalid viewport safely falls back to 1
    expect(computeOverlayScale(0, 0, 660, 248)).toBe(1);
  });

  it("guarantees transparent background, zero auth/blur/infinite animations, and Vite MPA wiring", () => {
    const bannerHtml = fs.readFileSync(path.join(ROOT, "banner/index.html"), "utf8");
    const bannerCss = fs.readFileSync(path.join(ROOT, "src/assets/banner.css"), "utf8");
    const bannerMain = fs.readFileSync(path.join(ROOT, "src/banner-main.js"), "utf8");
    const viteConfig = fs.readFileSync(path.join(ROOT, "vite.config.js"), "utf8");

    expect(bannerHtml).toContain("095-155-5706");
    expect(bannerHtml).toContain("@ManowZab");
    expect(bannerHtml).toMatch(/meta\s+name="format-detection"\s+content="[^"]*telephone=no/i);
    expect(bannerHtml).not.toContain("mz-date-tag");
    expect(bannerHtml).not.toContain("mz-line-at");
    expect(bannerHtml).toContain("banner-date");
    expect(bannerHtml).toContain("banner-frame-img");
    expect(bannerHtml).toContain("banner-qr-img");

    expect(bannerCss).toMatch(/background:\s*transparent\s*!important/i);
    expect(bannerCss).toMatch(/a\[href\^="tel"\]/);
    expect(bannerCss).toMatch(/text-decoration:\s*none\s*!important/i);
    expect(bannerCss).not.toMatch(/backdrop-filter\s*:\s*blur\(/i);
    expect(bannerCss).not.toMatch(/infinite/i);

    expect(bannerMain).not.toContain("firebase");
    expect(bannerMain).not.toContain("initAuthListener");
    expect(bannerMain).toContain("banner-frame.webp");
    expect(bannerMain).toContain("line-qr-manowzab.png");

    expect(viteConfig).toMatch(/banner:\s*resolve\(__dirname,\s*['"]banner\/index\.html['"]\)/);
    expect(viteConfig).toMatch(/navigateFallbackDenylist:\s*\[[^\]]*banner/);
  });
});
