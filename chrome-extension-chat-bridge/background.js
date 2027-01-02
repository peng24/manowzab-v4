const MANOWZAB_TAB_PATTERNS = [
  "https://*.github.io/manowzab-v4*",
  "http://localhost/*",
  "http://127.0.0.1/*",
];

const YOUTUBE_TAB_PATTERNS = [
  "https://www.youtube.com/*",
  "https://studio.youtube.com/*",
];

const RELAY_BASE_URL = "http://127.0.0.1:17899";
const RELAY_COOLDOWN_MS = 10000;
const STATUS_BROADCAST_DEBOUNCE_MS = 800;

const DEFAULT_STATE = {
  mode: "auto", // "auto" | "click" | "paused"
  sentCount: 0,
  lastWebappAck: null,
};

let cachedState = null;
const recentRoutedIds = new Set();
const MAX_ROUTED_IDS = 1500;

const activeManowzabPorts = new Set();
let relayPollRunning = false;
let lastRelaySeq = -1;
let lastRelayMetaSeq = 0;
let lastKnownRelayStatus = null;
let lastLocalMessage = null;
let relayBackoffUntil = 0;
let broadcastTimer = null;
// Strict FIFO serial queue so consecutive chat batches NEVER overtake each other
let outboundSendChain = Promise.resolve();

function enqueueOutboundSend(taskFn) {
  const next = outboundSendChain.then(taskFn, taskFn);
  outboundSendChain = next.catch(() => {});
  return next;
}

function rememberId(key) {
  if (!key) return;
  recentRoutedIds.add(key);
  if (recentRoutedIds.size > MAX_ROUTED_IDS) {
    const first = recentRoutedIds.values().next().value;
    recentRoutedIds.delete(first);
  }
}

async function getState() {
  if (cachedState) return cachedState;
  const stored = await chrome.storage.local.get(["mode", "sentCount", "lastWebappAck"]);
  cachedState = {
    mode: stored.mode || DEFAULT_STATE.mode,
    sentCount: Number(stored.sentCount) || 0,
    lastWebappAck: stored.lastWebappAck || null,
  };
  return cachedState;
}

function patchState(patch) {
  cachedState = {
    ...(cachedState || DEFAULT_STATE),
    ...patch,
  };
  chrome.storage.local.set(patch).catch(() => {});
  return cachedState;
}

async function queryTabsSafe(patterns) {
  try {
    return await chrome.tabs.query({ url: patterns });
  } catch {
    return [];
  }
}

function pickPrimaryManowzabTab(manowzabTabs) {
  if (!manowzabTabs || manowzabTabs.length === 0) return null;
  const mainTabs = manowzabTabs.filter((t) => {
    const u = String(t.url || "");
    return !/\/(shipping|history|address|photos|banner)(\/|\?|$)/i.test(u);
  });
  // Never fall back to subpages (/shipping/, /photos/, etc.) — they cannot ingest live chats
  return mainTabs.length > 0 ? mainTabs[0] : null;
}

async function relayFetch(
  path,
  { method = "GET", body = null, timeoutMs = 1500, bypassCooldown = false } = {},
) {
  if (!bypassCooldown && Date.now() < relayBackoffUntil) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${RELAY_BASE_URL}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    relayBackoffUntil = 0;
    const data = await res.json();
    lastKnownRelayStatus = data?.status || (data?.relayOnline ? data : lastKnownRelayStatus);
    return data;
  } catch {
    relayBackoffUntil = Date.now() + RELAY_COOLDOWN_MS;
    lastKnownRelayStatus = null;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function deliverMetaToLocalManowzab(payload) {
  if (!payload || typeof payload !== "object") return false;
  const manowzabTabs = await queryTabsSafe(MANOWZAB_TAB_PATTERNS);
  const target = pickPrimaryManowzabTab(manowzabTabs);
  if (!target || !target.id) return false;
  try {
    await chrome.tabs.sendMessage(target.id, {
      type: "YT_LIVE_META",
      payload,
    });
    return true;
  } catch {
    return false;
  }
}

async function routeLiveMetaToManowzab(payload) {
  if (!payload || typeof payload !== "object") return { delivered: false };
  const localOk = await deliverMetaToLocalManowzab(payload);
  if (localOk) return { delivered: true, via: "local" };
  const relayRes = await relayFetch("/meta", {
    method: "POST",
    body: { payload },
    timeoutMs: 1500,
  });
  return { delivered: Boolean(relayRes?.ok), via: "relay" };
}

async function deliverBatchToLocalManowzab(payloads) {
  if (!Array.isArray(payloads) || payloads.length === 0) return 0;
  const manowzabTabs = await queryTabsSafe(MANOWZAB_TAB_PATTERNS);
  const target = pickPrimaryManowzabTab(manowzabTabs);
  if (!target || !target.id) return 0;

  try {
    await chrome.tabs.sendMessage(target.id, {
      type: "YT_CHAT_BATCH",
      payloads,
    });
    return payloads.length;
  } catch {
    return 0;
  }
}

async function buildStatusSnapshot({ probeRelay = true, bypassCooldown = false } = {}) {
  const [state, manowzabTabs, ytTabs] = await Promise.all([
    getState(),
    queryTabsSafe(MANOWZAB_TAB_PATTERNS),
    queryTabsSafe(YOUTUBE_TAB_PATTERNS),
  ]);

  const primaryLocalManowzab = pickPrimaryManowzabTab(manowzabTabs);
  const hasLocalManowzab = Boolean(primaryLocalManowzab);

  let relayStatus = null;
  if (probeRelay) {
    const role = hasLocalManowzab ? "manowzab" : ytTabs.length > 0 ? "yt" : "";
    relayStatus = await relayFetch(role ? `/status?role=${role}` : "/status", {
      timeoutMs: 1000,
      bypassCooldown,
    });
  } else {
    relayStatus = lastKnownRelayStatus;
  }

  const relayOnline = Boolean(relayStatus?.relayOnline);
  const hasRemoteManowzab = !hasLocalManowzab && relayOnline && Boolean(relayStatus?.manowzabOnline);
  const effectiveManowzabCount = hasLocalManowzab ? 1 : hasRemoteManowzab ? 1 : 0;

  const effectiveAck = hasLocalManowzab
    ? state.lastWebappAck
    : hasRemoteManowzab
      ? relayStatus.lastWebappAck || null
      : null;

  const effectiveMode = relayOnline && relayStatus?.mode ? relayStatus.mode : state.mode;
  const effectiveSentCount = relayOnline
    ? Math.max(state.sentCount, Number(relayStatus?.sentCount) || 0)
    : state.sentCount;
  const effectiveYtCount =
    ytTabs.length > 0 ? ytTabs.length : relayOnline && relayStatus?.ytOnline ? 1 : 0;

  if (effectiveMode !== state.mode) {
    patchState({ mode: effectiveMode });
  }

  const effectiveLastMessage =
    relayOnline && relayStatus?.lastMessage
      ? relayStatus.lastMessage
      : lastLocalMessage;

  return {
    connected: true,
    mode: effectiveMode,
    sentCount: effectiveSentCount,
    manowzabTabCount: effectiveManowzabCount,
    ytTabCount: effectiveYtCount,
    lastWebappAck: effectiveAck,
    lastMessage: effectiveLastMessage,
    relayOnline,
    crossProfile: hasRemoteManowzab || (hasLocalManowzab && relayOnline && Boolean(relayStatus?.ytOnline)),
  };
}

async function broadcastStatusNow({ probeRelay = false } = {}) {
  const status = await buildStatusSnapshot({ probeRelay });
  const [manowzabTabs, ytTabs] = await Promise.all([
    queryTabsSafe(MANOWZAB_TAB_PATTERNS),
    queryTabsSafe(YOUTUBE_TAB_PATTERNS),
  ]);

  const msg = { type: "BRIDGE_STATUS", payload: status };
  for (const tab of [...manowzabTabs, ...ytTabs]) {
    if (!tab.id) continue;
    chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
  }
  return status;
}

function scheduleStatusBroadcast() {
  if (broadcastTimer) return;
  broadcastTimer = setTimeout(() => {
    broadcastTimer = null;
    broadcastStatusNow({ probeRelay: false }).catch(() => {});
  }, STATUS_BROADCAST_DEBOUNCE_MS);
}

async function routeChatBatchToManowzab(rawPayloads) {
  const state = await getState();
  const list = Array.isArray(rawPayloads) ? rawPayloads : [rawPayloads];

  const ordered = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object" || !String(raw.text || "").trim()) continue;
    const msgMode = raw.mode || state.mode;
    if (msgMode === "auto" && state.mode !== "auto") continue;
    const dedupeKey = raw.id ? `${msgMode}:${raw.id}` : "";
    if (msgMode === "auto" && dedupeKey && recentRoutedIds.has(dedupeKey)) continue;
    ordered.push({ payload: { ...raw, mode: msgMode }, dedupeKey, msgMode });
  }

  if (ordered.length === 0) {
    return { delivered: 0, skipped: "empty_or_duplicate" };
  }

  const payloadsToSend = ordered.map((o) => o.payload);
  const hasManualClick = ordered.some((o) => o.msgMode === "click");

  // 1. Try local Manowzab tab in the same Chrome profile first (atomic ordered batch!)
  const localDelivered = await deliverBatchToLocalManowzab(payloadsToSend);
  if (localDelivered > 0) {
    for (const o of ordered) rememberId(o.dedupeKey);
    const last = payloadsToSend[payloadsToSend.length - 1];
    if (last) {
      lastLocalMessage = {
        authorName: String(last.authorName || "").slice(0, 40),
        text: String(last.text || "").slice(0, 80),
        at: Date.now(),
      };
    }
    const nextCount = state.sentCount + localDelivered;
    patchState({ sentCount: nextCount });
    scheduleStatusBroadcast();
    return { delivered: localDelivered, via: "local", sentCount: nextCount };
  }

  // 2. Cross-Profile Relay fallback (atomic ordered /chat-batch POST — zero HTTP race!)
  const relayRes = await relayFetch("/chat-batch", {
    method: "POST",
    body: { payloads: payloadsToSend },
    timeoutMs: 2500,
    bypassCooldown: hasManualClick,
  });

  if (relayRes && relayRes.ok) {
    if (relayRes.delivered > 0) {
      for (const o of ordered) rememberId(o.dedupeKey);
      const nextCount = Math.max(
        state.sentCount + relayRes.delivered,
        Number(relayRes.status?.sentCount) || 0,
      );
      patchState({ sentCount: nextCount });
      scheduleStatusBroadcast();
      return { delivered: relayRes.delivered, via: "relay", sentCount: nextCount };
    }
    return { delivered: 0, via: "relay", error: "no_remote_manowzab" };
  }

  return { delivered: 0, error: "no_manowzab_tab" };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ensureRelayPollLoop() {
  if (relayPollRunning) return;
  relayPollRunning = true;

  try {
    while (activeManowzabPorts.size > 0) {
      const manowzabTabs = await queryTabsSafe(MANOWZAB_TAB_PATTERNS);
      if (!pickPrimaryManowzabTab(manowzabTabs)) break;

      if (lastRelaySeq < 0) {
        const st = await getState();
        if (st.lastWebappAck) {
          await relayFetch("/ack", {
            method: "POST",
            body: { payload: st.lastWebappAck },
            timeoutMs: 1200,
            bypassCooldown: true,
          });
        }
      }

      const data = await relayFetch(`/poll?since=${lastRelaySeq}&timeout=12000`, {
        timeoutMs: 15000,
        bypassCooldown: true,
      });

      if (!data || !data.ok) {
        // Relay server isn't running — back off quietly for 5s and reset seq so ACK & meta resume on reconnect
        lastRelaySeq = -1;
        lastRelayMetaSeq = 0;
        await sleep(5000);
        continue;
      }

      // Self-heal ACK if Relay restarted or lost lastWebappAck while Manowzab stayed open
      if (data.status && !data.status.lastWebappAck) {
        const st = await getState();
        if (st.lastWebappAck) {
          await relayFetch("/ack", {
            method: "POST",
            body: { payload: st.lastWebappAck },
            timeoutMs: 1200,
            bypassCooldown: true,
          });
        }
      }

      if (typeof data.latestSeq === "number") {
        lastRelaySeq = Math.max(lastRelaySeq, data.latestSeq);
      }

      if (data.status?.mode) {
        const st = await getState();
        if (st.mode !== data.status.mode) {
          patchState({ mode: data.status.mode });
          scheduleStatusBroadcast();
        }
      }

      if (data.status?.latestMeta && (data.status.latestMeta.seq || 0) > lastRelayMetaSeq) {
        lastRelayMetaSeq = data.status.latestMeta.seq;
        await deliverMetaToLocalManowzab(data.status.latestMeta);
      }

      if (Array.isArray(data.messages) && data.messages.length > 0) {
        // Ensure strict seq ascending order from Relay
        const sortedEntries = [...data.messages].sort((a, b) => (a.seq || 0) - (b.seq || 0));
        const batchPayloads = [];
        for (const entry of sortedEntries) {
          const p = entry?.payload;
          if (!p) continue;
          const mMode = p.mode || "auto";
          const dedupeKey = p.id ? `relay:${mMode}:${p.id}` : "";
          if (mMode === "auto" && dedupeKey && recentRoutedIds.has(dedupeKey)) continue;
          rememberId(dedupeKey);
          batchPayloads.push({ ...p, mode: mMode, _relaySeq: entry.seq || 0 });
        }
        if (batchPayloads.length > 0) {
          await deliverBatchToLocalManowzab(batchPayloads);
          scheduleStatusBroadcast();
        }
      }
    }
  } finally {
    relayPollRunning = false;
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "manowzab-relay-port") return;
  activeManowzabPorts.add(port);
  ensureRelayPollLoop();

  port.onMessage.addListener(async (msg) => {
    if (msg?.type === "WEBAPP_ACK" && msg.payload) {
      const ack = {
        ...msg.payload,
        tabId: port.sender?.tab?.id || null,
        updatedAt: Date.now(),
      };
      patchState({ lastWebappAck: ack });
      await relayFetch("/ack", { method: "POST", body: { payload: ack }, timeoutMs: 1200 });
      scheduleStatusBroadcast();
    }
  });

  port.onDisconnect.addListener(() => {
    activeManowzabPorts.delete(port);
  });
});

chrome.runtime.onInstalled.addListener(async () => {
  const st = await getState();
  if (!st.mode) {
    patchState({ mode: DEFAULT_STATE.mode, sentCount: 0 });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === "GET_STATUS") {
    const isPopup = !sender?.tab;
    buildStatusSnapshot({ probeRelay: true, bypassCooldown: isPopup }).then((status) =>
      sendResponse(status),
    );
    return true;
  }

  if (message.type === "SET_MODE") {
    const nextMode = ["auto", "click", "paused"].includes(message.mode) ? message.mode : "auto";
    patchState({ mode: nextMode });
    relayFetch("/mode", {
      method: "POST",
      body: { mode: nextMode },
      timeoutMs: 1200,
      bypassCooldown: true,
    }).then(() => {
      broadcastStatusNow({ probeRelay: false }).then((status) => sendResponse(status));
    });
    return true;
  }

  if (message.type === "RESET_COUNT") {
    lastLocalMessage = null;
    patchState({ sentCount: 0 });
    relayFetch("/reset", { method: "POST", timeoutMs: 1200, bypassCooldown: true }).then(() => {
      broadcastStatusNow({ probeRelay: false }).then((status) => sendResponse(status));
    });
    return true;
  }

  if (message.type === "WEBAPP_ACK" || message.type === "WEBAPP_REGISTER") {
    const ack = {
      ...(message.payload || {}),
      tabId: sender?.tab?.id || null,
      updatedAt: Date.now(),
    };
    patchState({ lastWebappAck: ack });
    relayFetch("/ack", { method: "POST", body: { payload: ack }, timeoutMs: 1200 }).then(() => {
      scheduleStatusBroadcast();
      buildStatusSnapshot({ probeRelay: false }).then((status) => sendResponse(status));
    });
    return true;
  }

  if (message.type === "YT_CHAT_MESSAGE") {
    enqueueOutboundSend(() => routeChatBatchToManowzab([message.payload])).then((result) =>
      sendResponse(result),
    );
    return true;
  }

  if (message.type === "YT_CHAT_BATCH") {
    enqueueOutboundSend(() => routeChatBatchToManowzab(message.payloads || [])).then((result) =>
      sendResponse(result),
    );
    return true;
  }

  if (message.type === "YT_LIVE_META") {
    routeLiveMetaToManowzab(message.payload || {}).then((result) => sendResponse(result));
    return true;
  }

  return false;
});
