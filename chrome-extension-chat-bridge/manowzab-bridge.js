/**
 * Runs on Manowzab Command Center tabs (GitHub Pages & localhost).
 * Bridges chrome.runtime messages <-> window.postMessage safely and holds a
 * lightweight Port so Cross-Profile Relay long-polling stays instant (< 5ms).
 */
(function () {
  // Never run bridge on standalone subpages (only the main Command Center has App.vue chat processor)
  if (/\/(shipping|history|address|photos|banner)(\/|\?|$)/i.test(window.location.pathname || "")) {
    return;
  }
  if (window.__manowzabWebBridgeLoaded) return;
  window.__manowzabWebBridgeLoaded = true;

  const EXT_SOURCE = "manowzab-chat-bridge-ext";
  const WEB_SOURCE = "manowzab-webapp";

  let relayPort = null;
  let lastAckPayload = null;
  let pingIntervalId = null;

  function isContextValid() {
    try {
      return typeof chrome !== "undefined" && Boolean(chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

  function stopBridge() {
    if (pingIntervalId) {
      clearInterval(pingIntervalId);
      pingIntervalId = null;
    }
    relayPort = null;
  }

  function postToPage(type, payload) {
    window.postMessage(
      {
        source: EXT_SOURCE,
        type,
        payload,
      },
      window.location.origin,
    );
  }

  function connectRelayPort() {
    if (!isContextValid()) {
      stopBridge();
      return;
    }
    try {
      relayPort = chrome.runtime.connect({ name: "manowzab-relay-port" });
      relayPort.onDisconnect.addListener(() => {
        relayPort = null;
        if (!isContextValid()) {
          stopBridge();
          return;
        }
        setTimeout(connectRelayPort, 1500);
      });
      if (lastAckPayload) {
        relayPort.postMessage({ type: "WEBAPP_ACK", payload: lastAckPayload });
      }
    } catch {
      stopBridge();
    }
  }

  // Receive messages from background.js -> forward to Vue app (preserving exact FIFO batch order)
  if (isContextValid()) {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!message || !message.type) return false;
      if (message.type === "YT_CHAT_BATCH") {
        const list = Array.isArray(message.payloads) ? message.payloads : [];
        if (lastAckPayload && lastAckPayload.supportsBatch === true) {
          postToPage("YT_CHAT_BATCH", list);
        } else {
          // Backward-compatible synchronous FIFO delivery for v26.12.20 tabs
          for (let i = 0; i < list.length; i++) {
            postToPage("YT_CHAT_MESSAGE", list[i]);
          }
        }
        sendResponse({ ok: true });
        return true;
      }
      if (
        message.type === "YT_CHAT_MESSAGE" ||
        message.type === "YT_LIVE_META" ||
        message.type === "BRIDGE_STATUS"
      ) {
        postToPage(message.type, message.payload);
        sendResponse({ ok: true });
        return true;
      }
      return false;
    });
  }

  // Receive ACK from Vue app -> forward to background.js (and Cross-Profile Relay)
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== WEB_SOURCE) return;
    if (msg.type === "BRIDGE_ACK") {
      lastAckPayload = msg.payload || {};
      if (!isContextValid()) {
        stopBridge();
        return;
      }
      if (relayPort) {
        try {
          relayPort.postMessage({ type: "WEBAPP_ACK", payload: lastAckPayload });
          return;
        } catch {
          relayPort = null;
        }
      }
      try {
        chrome.runtime.sendMessage({ type: "WEBAPP_ACK", payload: lastAckPayload }, () => {
          void chrome.runtime.lastError;
        });
      } catch {
        stopBridge();
      }
    }
  });

  function pingStatus() {
    if (!isContextValid()) {
      stopBridge();
      return;
    }
    try {
      if (!relayPort) connectRelayPort();
      chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
        if (chrome.runtime.lastError || !status) return;
        postToPage("BRIDGE_STATUS", status);
      });
    } catch {
      stopBridge();
    }
  }

  connectRelayPort();
  pingStatus();
  pingIntervalId = setInterval(pingStatus, 18000);
})();
