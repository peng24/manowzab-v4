/**
 * Runs in MAIN world on youtube.com/live_chat* frames (read-only).
 * Copies YouTube Polymer's internal `authorExternalChannelId` (UC...) and
 * `timestampUsec` onto `data-mz-*` attributes so the isolated reader script
 * can match returning customers' exact Channel IDs in Manowzab.
 */
(function () {
  if (window.__manowzabMainHookLoaded) return;
  window.__manowzabMainHookLoaded = true;

  const RENDERER_SELECTOR =
    "yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer, yt-live-chat-membership-item-renderer";

  function stampRenderer(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.getAttribute("data-mz-channel-id") && el.getAttribute("data-mz-ts")) return;

    try {
      const data = el.data || el.__data?.data || el.__data || null;
      if (!data || typeof data !== "object") return;

      const channelId =
        data.authorExternalChannelId ||
        data.authorEndpoint?.browseEndpoint?.browseId ||
        "";
      if (channelId && typeof channelId === "string") {
        el.setAttribute("data-mz-channel-id", channelId);
      }

      const ts = data.timestampUsec;
      if (ts) {
        el.setAttribute("data-mz-ts", String(ts));
      }
    } catch {
      // Ignore Polymer read errors silently
    }
  }

  function scanTree(root) {
    if (!root) return;
    if (root.matches && root.matches(RENDERER_SELECTOR)) {
      stampRenderer(root);
    }
    if (root.querySelectorAll) {
      root.querySelectorAll(RENDERER_SELECTOR).forEach(stampRenderer);
    }
  }

  function attachObserver() {
    const container =
      document.querySelector("#items.yt-live-chat-item-list-renderer") ||
      document.querySelector("yt-live-chat-item-list-renderer #items") ||
      document.querySelector("#item-scroller");

    if (!container) {
      setTimeout(attachObserver, 1000);
      return;
    }

    scanTree(container);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type !== "childList") continue;
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) scanTree(node);
        });
      }
    });

    observer.observe(container, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachObserver, { once: true });
  } else {
    attachObserver();
  }
})();
