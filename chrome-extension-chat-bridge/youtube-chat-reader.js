/**
 * Runs in ISOLATED world on youtube.com/live_chat* frames.
 * Watches incoming YouTube Live Chat messages via MutationObserver and relays them
 * to Manowzab Command Center (either automatically in Auto mode, or on 1-click in Click mode).
 */
(function () {
  if (window.__manowzabChatReaderLoaded) return;
  window.__manowzabChatReaderLoaded = true;

  const RENDERER_SELECTOR =
    "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer";

  let currentMode = "auto"; // "auto" | "click" | "paused"
  let currentStatus = null;
  const sentIds = new Set();
  const MAX_SENT_IDS = 2000;

  function injectStyles() {
    if (document.getElementById("mz-bridge-styles")) return;
    const style = document.createElement("style");
    style.id = "mz-bridge-styles";
    style.textContent = `
      #mz-bridge-bar {
        position: fixed;
        top: 6px;
        right: 10px;
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 999px;
        background: rgba(11, 15, 23, 0.94);
        border: 1px solid rgba(163, 230, 53, 0.55);
        color: #f8fafc;
        font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
        font-size: 11px;
        font-weight: 700;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
        user-select: none;
      }
      #mz-bridge-bar .mz-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ef4444;
        flex-shrink: 0;
      }
      #mz-bridge-bar .mz-dot.ok { background: #a3e635; }
      #mz-bridge-bar .mz-dot.warn { background: #facc15; }
      #mz-bridge-bar .mz-brand {
        color: #bef264;
        margin-right: 2px;
      }
      #mz-bridge-bar button.mz-mode-btn {
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(30, 41, 59, 0.9);
        color: #cbd5e1;
        border-radius: 999px;
        padding: 2px 7px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        line-height: 1.3;
      }
      #mz-bridge-bar button.mz-mode-btn.active-auto {
        background: #a3e635;
        border-color: #bef264;
        color: #0b0f17;
      }
      #mz-bridge-bar button.mz-mode-btn.active-click {
        background: #facc15;
        border-color: #fde047;
        color: #0b0f17;
      }
      #mz-bridge-bar button.mz-mode-btn.active-paused {
        background: #475569;
        border-color: #94a3b8;
        color: #f8fafc;
      }
      #mz-bridge-bar .mz-count {
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
      }
      .mz-send-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        margin-left: 6px;
        padding: 1px 7px;
        border-radius: 999px;
        border: 1px solid rgba(163, 230, 53, 0.65);
        background: rgba(163, 230, 53, 0.18);
        color: #bef264;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        vertical-align: middle;
        line-height: 1.4;
      }
      .mz-send-btn:hover {
        background: #a3e635;
        color: #0b0f17;
      }
      .mz-send-btn.sent {
        border-color: rgba(74, 222, 128, 0.4);
        background: rgba(22, 101, 52, 0.45);
        color: #86efac;
      }
      body.mz-mode-auto .mz-send-btn:not(.sent) {
        opacity: 0.45;
      }
      body.mz-mode-auto .mz-send-btn:hover {
        opacity: 1;
      }
      body.mz-mode-paused .mz-send-btn {
        display: none;
      }
    `;
    document.head.appendChild(style);
  }

  function applyBodyModeClass() {
    document.body.classList.remove("mz-mode-auto", "mz-mode-click", "mz-mode-paused");
    document.body.classList.add(`mz-mode-${currentMode}`);
  }

  function renderFloatingBar() {
    if (!document.body) return;
    let bar = document.getElementById("mz-bridge-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mz-bridge-bar";
      bar.innerHTML = `
        <span class="mz-dot" title="สถานะการเชื่อมต่อ Manowzab"></span>
        <span class="mz-brand">🍋 มะนาว</span>
        <button type="button" class="mz-mode-btn" data-mode="auto">Auto</button>
        <button type="button" class="mz-mode-btn" data-mode="click">คลิกส่ง</button>
        <button type="button" class="mz-mode-btn" data-mode="paused">พัก</button>
        <span class="mz-count">0</span>
      `;
      bar.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-mode]");
        if (!btn) return;
        const mode = btn.getAttribute("data-mode");
        chrome.runtime.sendMessage({ type: "SET_MODE", mode }, (status) => {
          if (chrome.runtime.lastError || !status) return;
          updateFromStatus(status);
        });
      });
      document.body.appendChild(bar);
    }

    const dot = bar.querySelector(".mz-dot");
    const ack = currentStatus?.lastWebappAck;
    const hasTab = (currentStatus?.manowzabTabCount || 0) > 0;
    const relayTag = currentStatus?.crossProfile ? " (ข้ามโปรไฟล์)" : "";
    dot.classList.remove("ok", "warn");
    if (hasTab && ack && !ack.needsBoard) {
      dot.classList.add("ok");
      dot.title = `เชื่อมต่อกระดาน ${ack.currentVideoId} แล้ว${relayTag}`;
    } else if (hasTab) {
      dot.classList.add("warn");
      dot.title = `เจอแท็บ Manowzab แล้ว${relayTag} — กรุณากดเปิดกระดานสำรองก่อน`;
    } else if (currentStatus?.relayOnline) {
      dot.classList.add("warn");
      dot.title = "Relay เปิดอยู่แล้ว — กรุณาเปิดแท็บ Manowzab ในอีกโปรไฟล์";
    } else {
      dot.title = "ไม่พบแท็บ Manowzab (หากเปิดคนละโปรไฟล์ กรุณารัน start-chat-bridge-relay.bat)";
    }

    bar.querySelectorAll("button[data-mode]").forEach((btn) => {
      const m = btn.getAttribute("data-mode");
      btn.classList.remove("active-auto", "active-click", "active-paused");
      if (m === currentMode) {
        btn.classList.add(`active-${m}`);
      }
    });

    const countEl = bar.querySelector(".mz-count");
    if (countEl) {
      countEl.textContent = String(currentStatus?.sentCount || 0);
    }
  }

  function updateFromStatus(status) {
    if (!status) return;
    currentStatus = status;
    if (status.mode) currentMode = status.mode;
    applyBodyModeClass();
    renderFloatingBar();
  }

  function extractMessageTextAndRuns(msgEl) {
    if (!msgEl) return { text: "", runs: [] };
    const runs = [];
    let fullText = "";

    msgEl.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.textContent || "";
        if (val) {
          fullText += val;
          runs.push({ text: val });
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "IMG") {
          const alt = node.getAttribute("alt") || node.getAttribute("shared-tooltip-text") || "";
          const src = node.getAttribute("src") || "";
          if (alt) fullText += alt;
          if (src) {
            runs.push({
              emoji: {
                shortcuts: alt ? [alt] : [],
                image: { thumbnails: [{ url: src }] },
              },
            });
          }
        } else {
          const inner = node.textContent || "";
          if (inner) {
            fullText += inner;
            runs.push({ text: inner });
          }
        }
      }
    });

    return { text: fullText.trim(), runs };
  }

  function extractChatPayload(el, mode) {
    const authorName = el.querySelector("#author-name")?.textContent?.trim() || "";
    const msgEl = el.querySelector("#message");
    const { text, runs } = extractMessageTextAndRuns(msgEl);
    if (!text) return null;

    const rawId = el.getAttribute("id") || "";
    const channelId = el.getAttribute("data-mz-channel-id") || authorName;
    const rawTs = el.getAttribute("data-mz-ts") || "";
    const avatar = el.querySelector("#author-photo img#img, #img")?.getAttribute("src") || "";
    const authorType = (el.getAttribute("author-type") || "").toLowerCase();

    return {
      id: rawId || `ytdom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      text,
      runs,
      authorName: authorName || "ลูกค้า YouTube",
      channelId,
      avatar,
      isChatOwner: authorType === "owner",
      isChatModerator: authorType === "moderator",
      publishedAt: rawTs || Date.now(),
      mode,
    };
  }

  function markButtonSent(btn, label = "✓ ส่งแล้ว") {
    if (!btn) return;
    btn.classList.add("sent");
    btn.textContent = label;
  }

  function sendRendererMessage(el, mode, btnEl) {
    const payload = extractChatPayload(el, mode);
    if (!payload) return;

    if (mode === "auto" && sentIds.has(payload.id)) return;
    sentIds.add(payload.id);
    if (sentIds.size > MAX_SENT_IDS) {
      const first = sentIds.values().next().value;
      sentIds.delete(first);
    }

    chrome.runtime.sendMessage({ type: "YT_CHAT_MESSAGE", payload }, (res) => {
      if (chrome.runtime.lastError) return;
      if (res && res.delivered > 0) {
        markButtonSent(btnEl, mode === "auto" ? "✓" : "✓ ส่งแล้ว");
      } else if (mode === "click" && btnEl) {
        btnEl.textContent = "ไม่พบแท็บ!";
        setTimeout(() => {
          btnEl.textContent = "ส่งเข้ากระดาน";
        }, 1800);
      }
    });
  }

  function attachRowButton(el) {
    if (el.querySelector(".mz-send-btn")) return el.querySelector(".mz-send-btn");
    const contentHost = el.querySelector("#content") || el;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mz-send-btn";
    btn.textContent = "ส่งเข้ากระดาน";
    btn.title = "คลิกส่งข้อความ + ชื่อลูกค้านี้เข้า Manowzab Command Center";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      sendRendererMessage(el, "click", btn);
    });
    contentHost.appendChild(btn);
    return btn;
  }

  function handleRenderer(el, isInitialBacklog) {
    if (!el || el.nodeType !== 1 || el.getAttribute("data-mz-seen") === "1") return;
    el.setAttribute("data-mz-seen", "1");

    // Allow Polymer + youtube-main-hook.js a tiny tick to hydrate #message & data-mz-channel-id
    setTimeout(() => {
      const btn = attachRowButton(el);
      if (isInitialBacklog) {
        el.setAttribute("data-mz-initial", "1");
        return;
      }
      if (currentMode === "auto") {
        sendRendererMessage(el, "auto", btn);
      }
    }, 60);
  }

  function scanExistingBacklog(container) {
    container.querySelectorAll(RENDERER_SELECTOR).forEach((el) => handleRenderer(el, true));
  }

  function startObserver() {
    const container =
      document.querySelector("#items.yt-live-chat-item-list-renderer") ||
      document.querySelector("yt-live-chat-item-list-renderer #items") ||
      document.querySelector("#item-scroller");

    if (!container) {
      setTimeout(startObserver, 1000);
      return;
    }

    scanExistingBacklog(container);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type !== "childList") continue;
        m.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches(RENDERER_SELECTOR)) {
            handleRenderer(node, false);
          } else if (node.querySelectorAll) {
            node.querySelectorAll(RENDERER_SELECTOR).forEach((el) => handleRenderer(el, false));
          }
        });
      }
    });

    observer.observe(container, { childList: true, subtree: true });
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "BRIDGE_STATUS") {
      updateFromStatus(message.payload);
    }
  });

  function init() {
    injectStyles();
    applyBodyModeClass();
    renderFloatingBar();
    chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
      if (!chrome.runtime.lastError && status) {
        updateFromStatus(status);
      }
    });
    // Periodically refresh status dot when bridging across Chrome profiles
    setInterval(() => {
      try {
        chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
          if (!chrome.runtime.lastError && status) {
            updateFromStatus(status);
          }
        });
      } catch {
        // Extension reloaded
      }
    }, 15000);
    startObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
