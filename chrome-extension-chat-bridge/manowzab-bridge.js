/**
 * Runs on Manowzab Command Center tabs (GitHub Pages & localhost).
 * Bridges chrome.runtime messages <-> window.postMessage safely and holds a
 * lightweight Port so Cross-Profile Relay long-polling stays instant (< 5ms).
 */
(function () {
  if (window.__manowzabWebBridgeLoaded) return;
  window.__manowzabWebBridgeLoaded = true;

  const EXT_SOURCE = "manowzab-chat-bridge-ext";
  const WEB_SOURCE = "manowzab-webapp";

  let relayPort = null;
  let lastAckPayload = null;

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
    try {
      relayPort = chrome.runtime.connect({ name: "manowzab-relay-port" });
      relayPort.onDisconnect.addListener(() => {
        relayPort = null;
        // Reconnect gently if Chrome restarted the MV3 service worker
        setTimeout(connectRelayPort, 1500);
      });
      if (lastAckPayload) {
        relayPort.postMessage({ type: "WEBAPP_ACK", payload: lastAckPayload });
      }
    } catch {
      relayPort = null;
    }
  }

  // Receive messages from background.js -> forward to Vue app
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !message.type) return false;
    if (message.type === "YT_CHAT_MESSAGE" || message.type === "BRIDGE_STATUS") {
      postToPage(message.type, message.payload);
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });

  // Receive ACK from Vue app -> forward to background.js (and Cross-Profile Relay)
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.source !== WEB_SOURCE) return;
    if (msg.type === "BRIDGE_ACK") {
      lastAckPayload = msg.payload || {};
      if (relayPort) {
        try {
          relayPort.postMessage({ type: "WEBAPP_ACK", payload: lastAckPayload });
          return;
        } catch {
          relayPort = null;
        }
      }
      chrome.runtime.sendMessage({ type: "WEBAPP_ACK", payload: lastAckPayload }).catch?.(() => {});
    }
  });

  function pingStatus() {
    try {
      if (!relayPort) connectRelayPort();
      chrome.runtime.sendMessage({ type: "GET_STATUS" }, (status) => {
        if (chrome.runtime.lastError || !status) return;
        postToPage("BRIDGE_STATUS", status);
      });
    } catch {
      // Extension reloaded
    }
  }

  connectRelayPort();
  pingStatus();
  setInterval(pingStatus, 18000);
})();
