import http from "node:http";
import { pathToFileURL } from "node:url";

export const DEFAULT_RELAY_HOST = "127.0.0.1";
export const DEFAULT_RELAY_PORT = 17899;

const MAX_BUFFER_SIZE = 500;
const LONG_POLL_TIMEOUT_MS = 15000;

export function createChatBridgeRelayServer() {
  let nextSeq = 1;
  let nextMetaSeq = 0;
  const messages = []; // [{ seq, payload, receivedAt }]
  const waiters = new Set(); // Set<{ since, res, timer }>
  let state = {
    mode: "auto", // "auto" | "click" | "paused"
    sentCount: 0,
    lastWebappAck: null,
    lastMessage: null, // { authorName, text, at }
    latestMeta: null, // { seq, videoId, title, concurrent, isLive, source, updatedAt }
    manowzabLastSeenAt: 0,
    ytLastSeenAt: 0,
  };

  function isManowzabOnline(now = Date.now()) {
    return state.manowzabLastSeenAt > 0 && now - state.manowzabLastSeenAt < 45000;
  }

  function isYoutubeOnline(now = Date.now()) {
    return state.ytLastSeenAt > 0 && now - state.ytLastSeenAt < 45000;
  }

  function getPublicStatus() {
    const now = Date.now();
    const manowzabOnline = isManowzabOnline(now);
    return {
      ok: true,
      relayOnline: true,
      mode: state.mode,
      sentCount: state.sentCount,
      manowzabOnline,
      ytOnline: isYoutubeOnline(now),
      lastWebappAck: manowzabOnline ? state.lastWebappAck : null,
      lastMessage: state.lastMessage,
      latestMeta: state.latestMeta,
      latestSeq: nextSeq - 1,
    };
  }

  function setCorsHeaders(res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    res.setHeader("Cache-Control", "no-store");
  }

  function sendJson(res, statusCode, body) {
    if (res.writableEnded) return;
    setCorsHeaders(res);
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(body));
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
        if (raw.length > 256 * 1024) {
          reject(new Error("payload_too_large"));
        }
      });
      req.on("end", () => {
        if (!raw.trim()) return resolve({});
        try {
          resolve(JSON.parse(raw));
        } catch {
          reject(new Error("invalid_json"));
        }
      });
      req.on("error", reject);
    });
  }

  function flushWaiters() {
    for (const waiter of Array.from(waiters)) {
      const pending = messages.filter((m) => m.seq > waiter.since);
      if (pending.length > 0) {
        clearTimeout(waiter.timer);
        waiters.delete(waiter);
        sendJson(waiter.res, 200, {
          ok: true,
          messages: pending,
          latestSeq: nextSeq - 1,
          status: getPublicStatus(),
        });
      }
    }
  }

  const server = http.createServer(async (req, res) => {
    setCorsHeaders(res);
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || "/", `http://${DEFAULT_RELAY_HOST}`);
    const pathname = url.pathname;

    if (req.method === "GET" && (pathname === "/health" || pathname === "/status")) {
      const role = url.searchParams.get("role");
      if (role === "yt") state.ytLastSeenAt = Date.now();
      if (role === "manowzab") state.manowzabLastSeenAt = Date.now();
      sendJson(res, 200, getPublicStatus());
      return;
    }

    if (req.method === "GET" && pathname === "/poll") {
      state.manowzabLastSeenAt = Date.now();
      const sinceParam = url.searchParams.get("since");
      // First connect (since=-1 or omitted): start from latestSeq so old messages aren't replayed
      const since =
        sinceParam === null || Number(sinceParam) < 0
          ? nextSeq - 1
          : Math.max(0, Number(sinceParam) || 0);

      const pending = messages.filter((m) => m.seq > since);
      if (pending.length > 0) {
        sendJson(res, 200, {
          ok: true,
          messages: pending,
          latestSeq: nextSeq - 1,
          status: getPublicStatus(),
        });
        return;
      }

      const timeoutMs = Math.min(
        LONG_POLL_TIMEOUT_MS,
        Math.max(500, Number(url.searchParams.get("timeout")) || LONG_POLL_TIMEOUT_MS),
      );
      const waiter = { since, res, timer: null };
      waiter.timer = setTimeout(() => {
        waiters.delete(waiter);
        sendJson(res, 200, {
          ok: true,
          messages: [],
          latestSeq: nextSeq - 1,
          status: getPublicStatus(),
        });
      }, timeoutMs);

      waiters.add(waiter);
      req.on("close", () => {
        clearTimeout(waiter.timer);
        waiters.delete(waiter);
      });
      return;
    }

    if (req.method === "POST" && (pathname === "/chat" || pathname === "/chat-batch")) {
      try {
        const body = await readJsonBody(req);
        const rawList =
          pathname === "/chat-batch" && Array.isArray(body?.payloads)
            ? body.payloads
            : [body?.payload || body];

        const validPayloads = rawList.filter(
          (p) => p && typeof p === "object" && String(p.text || "").trim().length > 0,
        );
        if (validPayloads.length === 0) {
          sendJson(res, 400, { ok: false, error: "empty_text" });
          return;
        }
        state.ytLastSeenAt = Date.now();

        const addedEntries = [];
        const manowzabOnline = isManowzabOnline();
        for (const payload of validPayloads) {
          const entry = {
            seq: nextSeq++,
            payload,
            receivedAt: Date.now(),
          };
          messages.push(entry);
          addedEntries.push(entry);
          if (manowzabOnline) {
            state.sentCount += 1;
            state.lastMessage = {
              authorName: String(payload.authorName || "").slice(0, 40),
              text: String(payload.text || "").slice(0, 80),
              at: Date.now(),
            };
          }
        }

        if (messages.length > MAX_BUFFER_SIZE) {
          messages.splice(0, messages.length - MAX_BUFFER_SIZE);
        }

        flushWaiters();

        sendJson(res, 200, {
          ok: true,
          seq: addedEntries[addedEntries.length - 1].seq,
          count: addedEntries.length,
          delivered: manowzabOnline ? addedEntries.length : 0,
          via: "relay",
          status: getPublicStatus(),
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || "bad_request" });
      }
      return;
    }

    if (req.method === "POST" && pathname === "/ack") {
      try {
        const body = await readJsonBody(req);
        state.manowzabLastSeenAt = Date.now();
        state.lastWebappAck = {
          ...(body?.payload || body || {}),
          updatedAt: Date.now(),
        };
        sendJson(res, 200, getPublicStatus());
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || "bad_request" });
      }
      return;
    }

    if (req.method === "POST" && pathname === "/meta") {
      try {
        const body = await readJsonBody(req);
        const payload = body?.payload || body;
        if (!payload || typeof payload !== "object") {
          sendJson(res, 400, { ok: false, error: "invalid_meta" });
          return;
        }
        state.ytLastSeenAt = Date.now();
        state.latestMeta = {
          ...payload,
          seq: ++nextMetaSeq,
          updatedAt: Date.now(),
        };
        // Wake waiting Manowzab /poll so viewer stats & live title update immediately
        for (const waiter of Array.from(waiters)) {
          clearTimeout(waiter.timer);
          waiters.delete(waiter);
          sendJson(waiter.res, 200, {
            ok: true,
            messages: messages.filter((m) => m.seq > waiter.since),
            latestSeq: nextSeq - 1,
            status: getPublicStatus(),
          });
        }
        sendJson(res, 200, getPublicStatus());
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || "bad_request" });
      }
      return;
    }

    if (req.method === "POST" && pathname === "/mode") {
      try {
        const body = await readJsonBody(req);
        const mode = body?.mode;
        if (["auto", "click", "paused"].includes(mode)) {
          state.mode = mode;
        }
        sendJson(res, 200, getPublicStatus());
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || "bad_request" });
      }
      return;
    }

    if (req.method === "POST" && pathname === "/reset") {
      state.sentCount = 0;
      state.lastMessage = null;
      sendJson(res, 200, getPublicStatus());
      return;
    }

    sendJson(res, 404, { ok: false, error: "not_found" });
  });

  server.on("close", () => {
    for (const waiter of waiters) {
      clearTimeout(waiter.timer);
      if (!waiter.res.writableEnded) waiter.res.end();
    }
    waiters.clear();
  });

  return server;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const port = Number(process.env.MZ_BRIDGE_PORT) || DEFAULT_RELAY_PORT;
  const server = createChatBridgeRelayServer();
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.log("====================================================");
      console.log(`  Relay is ALREADY running on http://${DEFAULT_RELAY_HOST}:${port}`);
      console.log("  You can close this duplicate window safely.");
      console.log("====================================================");
      process.exit(0);
    }
    console.error("[Relay Error]", err);
    process.exit(1);
  });
  server.listen(port, DEFAULT_RELAY_HOST, () => {
    console.log("====================================================");
    console.log("  Manowzab Cross-Profile Chat Bridge Relay READY!");
    console.log(`  Listening on http://${DEFAULT_RELAY_HOST}:${port}`);
    console.log("  - Open YouTube Live Chat in Profile A");
    console.log("  - Open Manowzab Command Center in Profile B");
    console.log("  - Keep this window minimized while streaming");
    console.log("====================================================");
  });
}
