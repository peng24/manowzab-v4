/**
 * Runs in ISOLATED world on youtube.com/live_chat* frames.
 * Ultra-lightweight YouTube Live Chat observer:
 * - Observes `#items` with `subtree: false` (direct children only)
 * - Zero DOM button injection in `auto` / `paused` modes (only in `click` mode)
 * - Zero IPC/sendMessage in `auto` mode when no Manowzab board is connected
 * - Single batched 80ms flush timer instead of 1 setTimeout per message
 */
(function () {
  if (window.__manowzabChatReaderLoaded) return;
  window.__manowzabChatReaderLoaded = true;

  const RENDERER_TAGS = new Set([
    "YT-LIVE-CHAT-TEXT-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-PAID-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-MEMBERSHIP-ITEM-RENDERER",
  ]);

  let currentMode = "auto"; // "auto" | "click" | "paused"
  let currentStatus = null;
  let itemsContainer = null;
  let lastTrackedBoardId = "";
  let isBarCollapsed = false;

  const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

  function getFrameVideoId() {
    try {
      const v = new URLSearchParams(window.location.search).get("v");
      if (v && YT_ID_REGEX.test(v)) return v;
    } catch {
      // ignore
    }
    return "";
  }

  function isStreamMismatched() {
    const boardId = String(currentStatus?.lastWebappAck?.currentVideoId || "").trim();
    const frameVid = getFrameVideoId();
    // Enforce exact match whenever BOTH sides have standard 11-char YouTube Video IDs
    // (custom test IDs like "test_bridge_01" remain allowed for pre-live testing).
    if (YT_ID_REGEX.test(frameVid) && YT_ID_REGEX.test(boardId)) {
      return frameVid !== boardId;
    }
    return false;
  }

  const sentIds = new Set();
  const MAX_SENT_IDS = 2000;

  const pendingAutoBatch = [];
  let batchTimer = null;
  let domOrderSeq = 0;
  let lastFallbackTsMs = 0;

  function parseServerTimestampMs(rawTs) {
    if (!rawTs) return 0;
    const n = Number(rawTs);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n > 1e14 ? Math.floor(n / 1000) : Math.floor(n);
  }

  function nextMonotonicFallbackMs() {
    const now = Date.now();
    lastFallbackTsMs = now > lastFallbackTsMs ? now : lastFallbackTsMs + 1;
    return lastFallbackTsMs;
  }

  let statusIntervalId = null;

  function isContextValid() {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

  function safeSendRuntimeMessage(msg, cb) {
    if (!isContextValid()) {
      if (statusIntervalId) {
        clearInterval(statusIntervalId);
        statusIntervalId = null;
      }
      return;
    }
    try {
      chrome.runtime.sendMessage(msg, (res) => {
        if (chrome.runtime.lastError) return;
        cb?.(res);
      });
    } catch {
      if (statusIntervalId) {
        clearInterval(statusIntervalId);
        statusIntervalId = null;
      }
    }
  }

  function isTargetBoardReady() {
    if (!currentStatus) return false;
    const hasTab = (currentStatus.manowzabTabCount || 0) > 0;
    const ack = currentStatus.lastWebappAck;
    if (!hasTab || !ack || ack.needsBoard) return false;
    if (isStreamMismatched()) return false;
    return true;
  }

  function injectStyles() {
    if (document.getElementById("mz-bridge-styles")) return;
    const style = document.createElement("style");
    style.id = "mz-bridge-styles";
    style.textContent = `
      #mz-bridge-bar {
        position: fixed;
        top: 8px;
        right: 44px;
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 4px 8px;
        border-radius: 999px;
        background: rgba(11, 15, 23, 0.95);
        border: 1px solid rgba(163, 230, 53, 0.55);
        color: #f8fafc;
        font-family: "Kanit", system-ui, -apple-system, "Segoe UI", sans-serif;
        font-size: 11px;
        font-weight: 700;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.48);
        user-select: none;
      }
      #mz-bridge-bar.collapsed .mz-body {
        display: none;
      }
      #mz-bridge-bar .mz-toggle {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: none;
        padding: 0;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      #mz-bridge-bar .mz-body {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      #mz-bridge-bar .mz-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #fb7185;
        flex-shrink: 0;
      }
      #mz-bridge-bar .mz-dot.ok { background: #a3e635; }
      #mz-bridge-bar .mz-dot.warn { background: #facc15; }
      #mz-bridge-bar .mz-dot.paused { background: #94a3b8; }
      #mz-bridge-bar .mz-status-pill {
        padding: 1px 6px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 700;
        background: rgba(251, 113, 133, 0.18);
        color: #fda4af;
        white-space: nowrap;
      }
      #mz-bridge-bar .mz-status-pill.ok {
        background: rgba(163, 230, 53, 0.18);
        color: #bef264;
      }
      #mz-bridge-bar .mz-status-pill.warn {
        background: rgba(250, 204, 21, 0.2);
        color: #fde047;
      }
      #mz-bridge-bar .mz-status-pill.paused {
        background: rgba(148, 163, 184, 0.2);
        color: #cbd5e1;
      }
      #mz-bridge-bar button.mz-mode-btn {
        border: 1px solid rgba(148, 163, 184, 0.32);
        background: rgba(30, 41, 59, 0.92);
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
        padding-left: 2px;
      }
      .mz-send-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        margin-left: 6px;
        padding: 1px 8px;
        border-radius: 999px;
        border: 1px solid rgba(163, 230, 53, 0.72);
        background: rgba(163, 230, 53, 0.2);
        color: #ecfccb;
        font-family: "Kanit", system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        vertical-align: middle;
        line-height: 1.45;
      }
      .mz-send-btn:hover {
        background: #a3e635;
        color: #0b0f17;
      }
      .mz-send-btn.sent {
        border-color: rgba(74, 222, 128, 0.45);
        background: rgba(22, 101, 52, 0.52);
        color: #86efac;
      }
    `;
    document.head.appendChild(style);
  }

  function renderFloatingBar() {
    if (!document.body) return;
    let bar = document.getElementById("mz-bridge-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mz-bridge-bar";
      bar.innerHTML = `
        <button type="button" class="mz-toggle" title="คลิกเพื่อย่อ/ขยายแถบมะนาว">
          <span class="mz-dot"></span>
          <span>🍋</span>
        </button>
        <div class="mz-body">
          <span class="mz-status-pill">รอเชื่อม</span>
          <button type="button" class="mz-mode-btn" data-mode="auto">Auto</button>
          <button type="button" class="mz-mode-btn" data-mode="click">คลิกส่ง</button>
          <button type="button" class="mz-mode-btn" data-mode="paused">พัก</button>
          <span class="mz-count" title="จำนวนข้อความที่ส่งเข้ากระดานแล้ว">0</span>
        </div>
      `;
      bar.addEventListener("click", (e) => {
        if (e.target.closest(".mz-toggle")) {
          isBarCollapsed = !isBarCollapsed;
          bar.classList.toggle("collapsed", isBarCollapsed);
          return;
        }
        const btn = e.target.closest("button[data-mode]");
        if (!btn) return;
        const mode = btn.getAttribute("data-mode");
        safeSendRuntimeMessage({ type: "SET_MODE", mode }, (status) => {
          if (status) updateFromStatus(status);
        });
      });
      document.body.appendChild(bar);
    }

    bar.classList.toggle("collapsed", isBarCollapsed);

    const dot = bar.querySelector(".mz-dot");
    const statusPill = bar.querySelector(".mz-status-pill");
    const ack = currentStatus?.lastWebappAck;
    const hasTab = (currentStatus?.manowzabTabCount || 0) > 0;
    const relayTag = currentStatus?.crossProfile ? " (ข้ามโปรไฟล์)" : "";
    const mismatched = isStreamMismatched();

    dot.classList.remove("ok", "warn", "paused");
    statusPill.classList.remove("ok", "warn", "paused");

    if (currentMode === "paused") {
      dot.classList.add("paused");
      statusPill.classList.add("paused");
      statusPill.textContent = "พัก";
      statusPill.title = "พักการส่งแชทชั่วคราว";
    } else if (mismatched) {
      dot.classList.add("warn");
      statusPill.classList.add("warn");
      statusPill.textContent = "คนละไลฟ์";
      statusPill.title = `แท็บนี้คือ ${getFrameVideoId()} แต่กระดาน Manowzab เปิด ${ack?.currentVideoId} (บล็อก Auto กันแชทปน)`;
    } else if (hasTab && ack && !ack.needsBoard) {
      dot.classList.add("ok");
      statusPill.classList.add("ok");
      statusPill.textContent = "พร้อม";
      statusPill.title = `เชื่อมต่อกระดาน ${ack.currentVideoId} แล้ว${relayTag}`;
    } else if (hasTab) {
      dot.classList.add("warn");
      statusPill.classList.add("warn");
      statusPill.textContent = "เปิดกระดาน";
      statusPill.title = `เจอแท็บ Manowzab แล้ว${relayTag} — กรุณากดเปิดกระดานสำรองก่อน`;
    } else if (currentStatus?.relayOnline) {
      dot.classList.add("warn");
      statusPill.classList.add("warn");
      statusPill.textContent = "รอเว็บ";
      statusPill.title = "Relay เปิดอยู่แล้ว — กรุณาเปิดแท็บ Manowzab ในอีกโปรไฟล์";
    } else {
      statusPill.textContent = "รอ Relay";
      statusPill.title = "ยังไม่พบแท็บ Manowzab — ดับเบิลคลิก start-chat-bridge-relay.bat หากคนละโปรไฟล์";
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

  function syncClickButtonsForMode() {
    if (!itemsContainer) return;
    if (currentMode === "click") {
      // Attach buttons only to visible existing rows
      for (let i = 0; i < itemsContainer.children.length; i++) {
        const el = itemsContainer.children[i];
        if (RENDERER_TAGS.has(el.tagName)) attachRowButton(el);
      }
    } else {
      // Cleanly remove injected buttons in auto/paused modes (0 extra DOM nodes!)
      itemsContainer.querySelectorAll(".mz-send-btn").forEach((b) => b.remove());
    }
  }

  function updateFromStatus(status) {
    if (!status) return;
    const prevMode = currentMode;
    const nextBoardId = String(status?.lastWebappAck?.currentVideoId || "").trim();
    if (nextBoardId && lastTrackedBoardId && nextBoardId !== lastTrackedBoardId) {
      // Board switched -> clear dedupe cache and re-mark visible rows as baseline
      sentIds.clear();
      if (itemsContainer && itemsContainer.isConnected) {
        for (let i = 0; i < itemsContainer.children.length; i++) {
          const eid = itemsContainer.children[i].getAttribute?.("id");
          if (eid) sentIds.add(eid);
        }
      }
    }
    if (nextBoardId) lastTrackedBoardId = nextBoardId;
    currentStatus = status;
    if (status.mode) currentMode = status.mode;
    renderFloatingBar();
    if (prevMode !== currentMode) {
      syncClickButtonsForMode();
    }
  }

  function extractMessageTextAndRuns(msgEl) {
    if (!msgEl) return { text: "", runs: [] };
    const runs = [];
    let fullText = "";

    const children = msgEl.childNodes;
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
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
    }

    return { text: fullText.trim(), runs };
  }

  function extractChatPayload(el, mode, domSeq = 0) {
    const authorName = el.querySelector("#author-name")?.textContent?.trim() || "";
    const msgEl = el.querySelector("#message");
    const { text, runs } = extractMessageTextAndRuns(msgEl);
    if (!text) return null;

    const rawId = el.getAttribute("id") || "";
    const channelId = el.getAttribute("data-mz-channel-id") || authorName;
    const rawTs = el.getAttribute("data-mz-ts") || "";
    const avatar = el.querySelector("#author-photo img#img, #img")?.getAttribute("src") || "";
    const authorType = (el.getAttribute("author-type") || "").toLowerCase();

    const serverTsMs = parseServerTimestampMs(rawTs);
    let publishedAtMs;
    if (mode === "click") {
      // Manual click on older row: keep fresh timestamp if older than 4s so TTS speaks cleanly
      const now = Date.now();
      publishedAtMs = serverTsMs > 0 && now - serverTsMs <= 4000 ? serverTsMs : nextMonotonicFallbackMs();
    } else {
      // Auto mode: preserve YouTube's true server timestamp; monotonic fallback if unavailable
      publishedAtMs = serverTsMs > 0 ? serverTsMs : nextMonotonicFallbackMs();
      if (publishedAtMs > lastFallbackTsMs) {
        lastFallbackTsMs = publishedAtMs;
      }
    }

    return {
      id: rawId || `ytdom_${publishedAtMs}_${domSeq || Math.random().toString(36).slice(2, 7)}`,
      text,
      runs,
      authorName: authorName || "ลูกค้า YouTube",
      channelId,
      avatar,
      isChatOwner: authorType === "owner",
      isChatModerator: authorType === "moderator",
      publishedAt: publishedAtMs,
      domSeq: domSeq || ++domOrderSeq,
      mode,
    };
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

    safeSendRuntimeMessage({ type: "YT_CHAT_MESSAGE", payload }, (res) => {
      if (res && res.delivered > 0) {
        if (btnEl) {
          btnEl.classList.add("sent");
          btnEl.textContent = "✓ ส่งแล้ว";
        }
      } else if (mode === "click" && btnEl) {
        btnEl.textContent = "ยังไม่เชื่อม!";
        setTimeout(() => {
          btnEl.textContent = "+ ส่ง";
        }, 1800);
      }
    });
  }

  function attachRowButton(el) {
    if (el.querySelector(".mz-send-btn")) return;
    const contentHost = el.querySelector("#content") || el;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mz-send-btn";
    btn.textContent = "+ ส่ง";
    btn.title = "คลิกส่งข้อความ + ชื่อลูกค้านี้เข้า Manowzab Command Center";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      sendRendererMessage(el, "click", btn);
    });
    contentHost.appendChild(btn);
  }

  function flushPendingAutoBatch() {
    batchTimer = null;
    if (pendingAutoBatch.length === 0) return;
    const batch = pendingAutoBatch.splice(0, pendingAutoBatch.length);
    if (currentMode !== "auto" || !isTargetBoardReady()) return;

    const payloads = [];
    for (let i = 0; i < batch.length; i++) {
      const { el, domSeq } = batch[i];
      if (!el || !el.isConnected) continue;
      const payload = extractChatPayload(el, "auto", domSeq);
      if (!payload) continue;
      if (sentIds.has(payload.id)) continue;
      sentIds.add(payload.id);
      if (sentIds.size > MAX_SENT_IDS) {
        const first = sentIds.values().next().value;
        sentIds.delete(first);
      }
      payloads.push(payload);
    }

    if (payloads.length === 0) return;

    // Sort strictly by true chronological timestamp, then exact DOM arrival sequence
    payloads.sort((a, b) => (a.publishedAt - b.publishedAt) || (a.domSeq - b.domSeq));

    // Send entire ordered batch atomically in 1 single IPC call (zero out-of-order races!)
    safeSendRuntimeMessage({ type: "YT_CHAT_BATCH", payloads });
  }

  function queueAutoRenderer(el) {
    pendingAutoBatch.push({ el, domSeq: ++domOrderSeq });
    if (!batchTimer) {
      batchTimer = setTimeout(flushPendingAutoBatch, 80);
    }
  }

  function handleIncomingNode(node) {
    if (!node || node.nodeType !== 1 || !RENDERER_TAGS.has(node.tagName)) return;

    // Fast path: paused or Auto-without-board -> literally zero work!
    if (currentMode === "paused") return;
    if (currentMode === "click") {
      attachRowButton(node);
      return;
    }
    if (currentMode === "auto") {
      if (!isTargetBoardReady()) return;
      queueAutoRenderer(node);
    }
  }

  let activeObserver = null;

  function startObserver() {
    const items =
      document.querySelector("#items.yt-live-chat-item-list-renderer") ||
      document.querySelector("yt-live-chat-item-list-renderer #items");

    if (!items) {
      setTimeout(startObserver, 1200);
      return;
    }

    if (items === itemsContainer && itemsContainer.isConnected) return;
    if (activeObserver) activeObserver.disconnect();
    itemsContainer = items;

    // Mark pre-existing rows as seen so switching Top Chat -> Live Chat never replays old chats
    for (let i = 0; i < items.children.length; i++) {
      const existing = items.children[i];
      if (RENDERER_TAGS.has(existing.tagName)) {
        const eid = existing.getAttribute("id");
        if (eid) sentIds.add(eid);
      }
    }

    if (currentMode === "click") {
      syncClickButtonsForMode();
    }

    // Direct children only (subtree: false) -> 0 inner mutation overhead
    activeObserver = new MutationObserver((mutations) => {
      if (currentMode === "paused") return;
      if (currentMode === "auto" && !isTargetBoardReady()) return;

      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          handleIncomingNode(added[j]);
        }
      }
    });

    activeObserver.observe(items, { childList: true, subtree: false });
  }

  // Re-attach cleanly if YouTube Studio replaces #items when switching Top Chat <-> Live Chat
  setInterval(() => {
    if (!isContextValid()) return;
    if (!itemsContainer || !itemsContainer.isConnected) {
      startObserver();
    }
  }, 3000);

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "BRIDGE_STATUS") {
      updateFromStatus(message.payload);
    }
  });

  function init() {
    injectStyles();
    renderFloatingBar();
    safeSendRuntimeMessage({ type: "GET_STATUS" }, (status) => {
      if (status) updateFromStatus(status);
    });
    // Gentle status refresh every 15s (skipped when tab is hidden)
    statusIntervalId = setInterval(() => {
      if (document.hidden) return;
      safeSendRuntimeMessage({ type: "GET_STATUS" }, (status) => {
        if (status) updateFromStatus(status);
      });
    }, 15000);
    startObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
