import "./assets/banner.css";
import bannerFrameUrl from "./assets/banner-frame.webp";
import qrCodeUrl from "./assets/line-qr-manowzab.png";
import { resolveBannerDateLabel, computeOverlayScale } from "./utils/bannerDateUtils.js";

const BASE_CANVAS_W = 1000;
const BASE_CANVAS_H = 703;

function initLiveBanner() {
  const params = new URLSearchParams(window.location.search);
  const queryDate = params.get("date") || "";
  const preview = (params.get("preview") || "").trim().toLowerCase();

  // Optional preview background for browser testing only (default is 100% transparent)
  if (preview === "dark") {
    document.documentElement.classList.add("preview-dark");
    document.body.classList.add("preview-dark");
  } else if (preview === "checker") {
    document.documentElement.classList.add("preview-checker");
    document.body.classList.add("preview-checker");
  }

  // Bind Nano Banana transparent sticker frame + real scannable LINE QR image
  const frameImg = document.getElementById("banner-frame-img");
  if (frameImg) {
    frameImg.src = bannerFrameUrl;
  }

  const qrImg = document.getElementById("banner-qr-img");
  if (qrImg) {
    qrImg.src = qrCodeUrl;
  }

  // Auto-update Thai date (Asia/Bangkok) on load and every 15s (midnight rollover safe)
  const dateEl = document.getElementById("banner-date");
  const renderDate = () => {
    if (!dateEl) return;
    const label = resolveBannerDateLabel(queryDate, new Date(), "Asia/Bangkok");
    if (dateEl.textContent !== label) {
      dateEl.textContent = label;
    }
  };
  renderDate();

  if (!queryDate) {
    window.setInterval(renderDate, 15000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) renderDate();
    });
  }

  // Fit-to-viewport auto scaling for any CameraFi Live / OBS WebView overlay box
  const scalerEl = document.getElementById("banner-scaler");
  const updateScale = () => {
    if (!scalerEl) return;
    const scale = computeOverlayScale(window.innerWidth, window.innerHeight, BASE_CANVAS_W, BASE_CANVAS_H, 16);
    scalerEl.style.transform = `scale(${scale.toFixed(4)})`;
  };

  updateScale();
  window.addEventListener("resize", updateScale, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateScale).catch(() => {});
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLiveBanner, { once: true });
} else {
  initLiveBanner();
}
