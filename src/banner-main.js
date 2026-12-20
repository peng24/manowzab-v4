import "./assets/banner.css";
import qrCodeUrl from "./assets/line-qr-manowzab.png";
import { resolveBannerDateLabel, computeOverlayScale } from "./utils/bannerDateUtils.js";

const BASE_CANVAS_W = 660;
const BASE_CANVAS_H = 248;

function initLiveBanner() {
  const params = new URLSearchParams(window.location.search);
  const queryDate = params.get("date") || "";
  const theme = (params.get("theme") || "").trim().toLowerCase();
  const preview = (params.get("preview") || "").trim().toLowerCase();

  // Optional preview background for browser testing only (default is 100% transparent)
  if (preview === "dark") {
    document.documentElement.classList.add("preview-dark");
    document.body.classList.add("preview-dark");
  } else if (preview === "checker") {
    document.documentElement.classList.add("preview-checker");
    document.body.classList.add("preview-checker");
  }

  const cardEl = document.getElementById("mz-banner-card");
  if (cardEl && theme === "dark") {
    cardEl.classList.add("theme-dark");
  }

  // Bind bundled LINE QR image cleanly across dev & GitHub Pages base path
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
    if (!scalerEl || !cardEl) return;
    const rect = cardEl.getBoundingClientRect();
    const naturalW = cardEl.offsetWidth || BASE_CANVAS_W;
    const naturalH = cardEl.offsetHeight || rect.height || BASE_CANVAS_H;
    const scale = computeOverlayScale(window.innerWidth, window.innerHeight, naturalW, naturalH, 18);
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
