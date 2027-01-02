/**
 * Runs in MAIN world on youtube.com/live_chat* frames (read-only).
 * Copies YouTube Polymer's internal `authorExternalChannelId` (UC...) and
 * `timestampUsec` onto `data-mz-*` attributes so the isolated reader script
 * can match returning customers' exact Channel IDs in Manowzab.
 *
 * Performance: Observes direct children of `#items` (`subtree: false`) only.
 */
(function () {
  if (window.__manowzabMainHookLoaded) return;
  window.__manowzabMainHookLoaded = true;

  const RENDERER_TAGS = new Set([
    "YT-LIVE-CHAT-TEXT-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-PAID-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-MEMBERSHIP-ITEM-RENDERER",
  ]);

  function stampRenderer(el, allowRetry = true) {
    if (!el || el.nodeType !== 1 || !RENDERER_TAGS.has(el.tagName)) return;
    if (el.hasAttribute("data-mz-channel-id")) return;

    try {
      const data = el.data || el.__data?.data || el.__data || null;
      if (!data || typeof data !== "object") {
        if (allowRetry) {
          setTimeout(() => stampRenderer(el, false), 35);
        }
        return;
      }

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

  let activeItems = null;
  let activeObserver = null;

  function attachObserver() {
    const items =
      document.querySelector("#items.yt-live-chat-item-list-renderer") ||
      document.querySelector("yt-live-chat-item-list-renderer #items");

    if (!items) {
      setTimeout(attachObserver, 1200);
      return;
    }

    if (items === activeItems && activeItems.isConnected) return;
    if (activeObserver) activeObserver.disconnect();
    activeItems = items;

    for (let i = 0; i < items.children.length; i++) {
      stampRenderer(items.children[i], false);
    }

    // Direct children only (subtree: false) -> zero inner-DOM mutation storms
    activeObserver = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          stampRenderer(added[j], true);
        }
      }
    });

    activeObserver.observe(items, { childList: true, subtree: false });
  }

  // Re-attach cleanly if YouTube Studio switches Top Chat <-> Live Chat or swaps streams
  setInterval(() => {
    if (!activeItems || !activeItems.isConnected) {
      attachObserver();
    }
  }, 3000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachObserver, { once: true });
  } else {
    attachObserver();
  }
})();
