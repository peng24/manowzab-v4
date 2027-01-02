// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: lemon;

/**
 * 🍋 มะนาวแซ่บ — iPhone / iPad Multi-Size Widget + ค้นหารายการว่างเรียลไทม์
 * รองรับครบทุกขนาดตาม Scriptable Docs (config.widgetFamily):
 * - Small (2x2), Medium (4x2), Large (4x4), ExtraLarge (iPad 8x4)
 * - Lock Screen: accessoryRectangular, accessoryInline, accessoryCircular
 * - แตะที่ Widget เพื่อเปิดหน้าค้นหารายการว่าง + คัดลอกเบอร์ว่าง 1 แตะ + พรีวิวทุกขนาด
 *
 * ออกแบบให้ไม่มี template literal / สัญลักษณ์พิเศษ เพื่อก๊อปวางบน iPhone ได้ 100% ไม่เพี้ยน
 * ⚠️ ห้าม commit ไฟล์นี้พร้อม API Key / รหัสผ่านจริงลง Git
 */

// ═══════════════════════════════════════════════════════════════
// ⚙️ การตั้งค่าเชื่อมต่อ Firebase
// ═══════════════════════════════════════════════════════════════
const WIDGET_VERSION = "2.3.0";
const GITHUB_RAW_URL =
  "https://raw.githubusercontent.com/peng24/manowzab-v4/main/scripts/manowzab-ios-widget.js";
const AUTO_UPDATE_INTERVAL_MS = 60 * 60 * 1000; // เช็กและอัปเดตอัตโนมัติทุก 1 ชั่วโมง
const UPDATE_META_FILENAME = "manowzab_v4_widget_update_meta.json";

const DEFAULT_CONFIG = {
  FIREBASE_DATABASE_URL:
    "https://manowlive-chat-default-rtdb.asia-southeast1.firebasedatabase.app",
  FIREBASE_API_KEY: "YOUR_FIREBASE_API_KEY",
  ADMIN_EMAIL: "YOUR_ADMIN_EMAIL",
  ADMIN_PASSWORD: "YOUR_ADMIN_PASSWORD",
  APP_URL: "https://peng24.github.io/manowzab-v4/",
  REFRESH_MINUTES: 5,
  REQUEST_TIMEOUT_SEC: 10,
  EXTERNAL_CONFIG_FILENAME: "manowzab-widget.config.json",
};

const THEME = {
  bgStart: "#142619",
  bgMid: "#0f1c15",
  bgEnd: "#0c1116",
  lime: "#a3e635",
  amber: "#fbbf24",
  sky: "#38bdf8",
  textPrimary: "#f8fafc",
  textSecondary: "#cbd5e1",
  textMuted: "#94a3b8",
  textDim: "#64748b",
  danger: "#f87171",
  dangerSoft: "#fca5a5",
};

const KEYCHAIN_AUTH_KEY = "manowzab_v4_widget_auth_v1";
const CACHE_FILENAME = "manowzab_v4_widget_live_cache_v3.json";
const MAX_STOCK_SIZE = 300;
const FALLBACK_STOCK_SIZE = 50;
const TOKEN_EXPIRY_BUFFER_MS = 120 * 1000;
const THAI_MONTHS = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

// ═══════════════════════════════════════════════════════════════
// 🧮 Pure Helpers (ตรรกะตรงกับ stock.js / stockTotals.js / useHistory.js)
// ═══════════════════════════════════════════════════════════════

function trimSlashesRight(str) {
  let s = String(str || "");
  while (s.endsWith("/")) s = s.slice(0, -1);
  return s;
}

function trimSlashesLeft(str) {
  let s = String(str || "");
  while (s.startsWith("/")) s = s.slice(1);
  return s;
}

function normalizeStockSnapshot(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] && typeof raw[i] === "object") out[i] = raw[i];
    }
    return out;
  }
  const keys = Object.keys(raw);
  for (let i = 0; i < keys.length; i++) {
    const entry = raw[keys[i]];
    if (entry && typeof entry === "object") out[keys[i]] = entry;
  }
  return out;
}

function parseValidStockSize(raw) {
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(n, MAX_STOCK_SIZE);
}

function countQueueEntries(rawQueue) {
  if (Array.isArray(rawQueue)) {
    let c = 0;
    for (let i = 0; i < rawQueue.length; i++) {
      if (rawQueue[i] && typeof rawQueue[i] === "object") c++;
    }
    return c;
  }
  if (rawQueue && typeof rawQueue === "object") {
    let c = 0;
    const vals = Object.values(rawQueue);
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] && typeof vals[i] === "object") c++;
    }
    return c;
  }
  return 0;
}

function safeHttpsUrl(url) {
  if (typeof url !== "string") return "";
  const s = url.trim();
  return s.startsWith("https://") ? s : "";
}

function buildStockInventory(rawStock, stockSize) {
  const normalized = normalizeStockSnapshot(rawStock);
  let maxKey = 0;
  const keys = Object.keys(normalized);
  for (let i = 0; i < keys.length; i++) {
    const id = Number.parseInt(keys[i], 10);
    if (Number.isFinite(id) && id >= 1 && id <= MAX_STOCK_SIZE && id > maxKey) {
      maxKey = id;
    }
  }

  const baseSize = parseValidStockSize(stockSize) || FALLBACK_STOCK_SIZE;
  const effectiveSize = Math.max(baseSize, maxKey);

  let totalSales = 0;
  let soldCount = 0;
  let queueCount = 0;
  const vacantIds = [];
  const items = [];

  for (let id = 1; id <= effectiveSize; id++) {
    const raw = normalized[id] || normalized[String(id)] || null;
    const owner = typeof raw?.owner === "string" ? raw.owner.trim() : "";
    const parsedPrice = Number.parseInt(raw?.price, 10);
    const price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0;
    const details = typeof raw?.details === "string" ? raw.details.trim() : "";
    const qLen = countQueueEntries(raw?.queue);
    const visualTags = Array.isArray(raw?.visualTags)
      ? raw.visualTags.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim())
      : [];
    const imageUrl = safeHttpsUrl(raw?.imageUrl) || safeHttpsUrl(raw?.tryonImageUrl);

    const isSold = Boolean(owner);
    if (isSold) {
      soldCount++;
      if (price > 0) totalSales += price;
    } else {
      vacantIds.push(id);
    }
    queueCount += qLen;

    items.push({
      id: id,
      owner: owner,
      price: price,
      details: details,
      visualTags: visualTags,
      imageUrl: imageUrl,
      queueCount: qLen,
      isSold: isSold,
    });
  }

  return {
    totalSales: totalSales,
    soldCount: soldCount,
    vacantCount: vacantIds.length,
    vacantIds: vacantIds,
    queueCount: queueCount,
    stockSize: effectiveSize,
    hasStockEntries: keys.length > 0,
    items: items,
  };
}

function resolveLatestSessionFromHistory(rawHistory) {
  if (!rawHistory || typeof rawHistory !== "object") return null;
  let best = null;
  const entries = Object.entries(rawHistory);
  for (let i = 0; i < entries.length; i++) {
    const videoId = entries[i][0];
    const meta = entries[i][1];
    if (!videoId || videoId === "demo" || !meta || typeof meta !== "object") continue;
    const ts = Number(meta.timestamp) || Number(meta.lastUpdated) || 0;
    if (!best || ts > best.sortTs) {
      best = {
        videoId: videoId,
        title: typeof meta.title === "string" ? meta.title.trim() : "",
        timestamp: Number(meta.timestamp) || 0,
        lastUpdated: Number(meta.lastUpdated) || 0,
        totalSales: Number(meta.totalSales) || 0,
        totalItems: Number(meta.totalItems) || 0,
        sortTs: ts,
      };
    }
  }
  return best;
}

function formatThaiLiveDate(timestamp, titleFallback) {
  const ts = Number(timestamp);
  if (Number.isFinite(ts) && ts > 0) {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      const yy = String((d.getFullYear() + 543) % 100).padStart(2, "0");
      return String(d.getDate()) + " " + THAI_MONTHS[d.getMonth()] + " " + yy;
    }
  }
  if (typeof titleFallback === "string" && titleFallback.trim()) {
    const m = titleFallback.match(
      /(\d{1,2})\s*(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)\s*(\d{2,4})/
    );
    if (m) return m[1] + " " + m[2] + " " + m[3].slice(-2);
  }
  return "รอบล่าสุด";
}

function formatVacantPreview(vacantIds, maxShow) {
  const list = Array.isArray(vacantIds) ? vacantIds : [];
  if (list.length === 0) return "🎉 ขายหมดครบทุกตัวแล้ว";
  const limit = maxShow || 8;
  const shown = list.slice(0, limit).map((id) => "#" + String(id)).join(" ");
  const extra = list.length - limit;
  return extra > 0 ? "ว่าง: " + shown + " +" + String(extra) : "ว่าง: " + shown;
}

function isConfigIncomplete(cfg) {
  if (!cfg || typeof cfg !== "object") return true;
  const req = [
    cfg.FIREBASE_DATABASE_URL,
    cfg.FIREBASE_API_KEY,
    cfg.ADMIN_EMAIL,
    cfg.ADMIN_PASSWORD,
  ];
  for (let i = 0; i < req.length; i++) {
    const v = typeof req[i] === "string" ? req[i].trim() : "";
    if (!v || /^YOUR_/i.test(v)) return true;
  }
  return false;
}

function countShallowKeys(raw) {
  return raw && typeof raw === "object" ? Object.keys(raw).length : 0;
}

function simpleFingerprint(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function formatNumber(n) {
  const num = Number(n);
  return Number.isFinite(num) ? Math.round(num).toLocaleString("en-US") : "0";
}

function formatBaht(n) {
  return "฿" + formatNumber(n);
}

function formatTimeHHmm(date) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return hh + ":" + mm;
}

function truncateText(text, maxLen) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  return s.length <= maxLen ? s : s.slice(0, Math.max(1, maxLen - 1)).trimEnd() + "…";
}

function formatErrorMessage(err) {
  const code = String(err?.code || "").toUpperCase();
  const msg = String(err?.message || err || "");
  if (code === "CONFIG_MISSING") return "กรุณากรอก API Key และอีเมล/รหัสผ่าน Admin";
  if (code === "AUTH_INVALID_CREDENTIALS" || /INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND/i.test(msg)) {
    return "อีเมลหรือรหัสผ่าน Admin ไม่ถูกต้อง";
  }
  if (code === "AUTH_INVALID_API_KEY" || /API_KEY_INVALID|API key not valid/i.test(msg)) {
    return "Firebase API Key ไม่ถูกต้อง";
  }
  if (code === "PERMISSION_DENIED" || err?.status === 403 || /Permission denied/i.test(msg)) {
    return "ไม่มีสิทธิ์เข้าถึง (ตรวจ admin_users)";
  }
  if (code === "AUTH_UNAUTHORIZED" || err?.status === 401) {
    return "โทเคนหมดอายุ กดรีเฟรชอีกครั้ง";
  }
  if (/timed out|offline|Internet|network|host|NSURLError/i.test(msg)) {
    return "เชื่อมต่อเน็ต/Firebase ไม่สำเร็จ";
  }
  return truncateText(msg || "เชื่อมต่อ Firebase ไม่สำเร็จ", 44);
}

function resolveWidgetFamily(explicitSize) {
  const allowed = [
    "small",
    "medium",
    "large",
    "extraLarge",
    "accessoryRectangular",
    "accessoryInline",
    "accessoryCircular",
  ];
  const raw =
    (typeof explicitSize === "string" && explicitSize.trim()) ||
    (typeof config !== "undefined" && typeof config.widgetFamily === "string" ? config.widgetFamily : "") ||
    "medium";
  for (let i = 0; i < allowed.length; i++) {
    if (allowed[i].toLowerCase() === raw.toLowerCase()) return allowed[i];
  }
  return "medium";
}

// ═══════════════════════════════════════════════════════════════
// 📁 Config Loader & Local Cache
// ═══════════════════════════════════════════════════════════════

async function loadConfig() {
  const merged = Object.assign({}, DEFAULT_CONFIG);
  if (typeof FileManager !== "undefined") {
    const managers = [];
    try { managers.push(FileManager.iCloud()); } catch (_) {}
    try { managers.push(FileManager.local()); } catch (_) {}
    for (let i = 0; i < managers.length; i++) {
      try {
        const fm = managers[i];
        const path = fm.joinPath(fm.documentsDirectory(), merged.EXTERNAL_CONFIG_FILENAME);
        if (!fm.fileExists(path)) continue;
        if (typeof fm.isFileStoredIniCloud === "function" && fm.isFileStoredIniCloud(path) &&
            typeof fm.isFileDownloaded === "function" && !fm.isFileDownloaded(path)) {
          if (typeof fm.downloadFileFromiCloud === "function") {
            await fm.downloadFileFromiCloud(path);
          } else {
            continue;
          }
        }
        const parsed = JSON.parse(fm.readString(path) || "null");
        if (parsed && typeof parsed === "object") {
          Object.assign(merged, parsed);
          break;
        }
      } catch (_) {}
    }
  }
  merged.FIREBASE_DATABASE_URL = trimSlashesRight(merged.FIREBASE_DATABASE_URL);
  return merged;
}

function isValidWidgetSource(code) {
  return (
    typeof code === "string" &&
    code.length > 5000 &&
    code.indexOf("// Variables used by Scriptable.") === 0 &&
    code.indexOf("function fetchWithAutoRetry") >= 0
  );
}

function extractWidgetVersion(code) {
  const m = String(code || "").match(/const\s+WIDGET_VERSION\s*=\s*"([^"]+)"/);
  return m ? m[1] : "";
}

function readUpdateMeta() {
  if (typeof FileManager === "undefined") return {};
  try {
    const fm = FileManager.local();
    const p = fm.joinPath(fm.cacheDirectory(), UPDATE_META_FILENAME);
    if (!fm.fileExists(p)) return {};
    return JSON.parse(fm.readString(p) || "{}") || {};
  } catch (_) {
    return {};
  }
}

function writeUpdateMeta(meta) {
  if (typeof FileManager === "undefined") return;
  try {
    const fm = FileManager.local();
    fm.writeString(fm.joinPath(fm.cacheDirectory(), UPDATE_META_FILENAME), JSON.stringify(meta));
  } catch (_) {}
}

function resolveCurrentScriptTarget() {
  const targetPath =
    typeof module !== "undefined" && typeof module.filename === "string" && module.filename
      ? module.filename
      : "";
  if (!targetPath || typeof FileManager === "undefined") return null;
  let fm = null;
  try {
    const ic = FileManager.iCloud();
    if (ic.fileExists(targetPath)) fm = ic;
  } catch (_) {}
  if (!fm) fm = FileManager.local();
  return { fm: fm, path: targetPath };
}

async function selfUpdateFromGitHub(cfg, timeoutOverrideSec) {
  const url = GITHUB_RAW_URL + "?t=" + String(Date.now());
  const req = new Request(url);
  req.method = "GET";
  req.timeoutInterval = timeoutOverrideSec || cfg?.REQUEST_TIMEOUT_SEC || 12;
  const code = await req.loadString();
  const status = req.response ? Number(req.response.statusCode) || 0 : 0;
  if (status < 200 || status >= 300 || !isValidWidgetSource(code)) {
    throw new Error("ดาวน์โหลดเวอร์ชันใหม่ไม่สำเร็จ (HTTP " + String(status) + ")");
  }
  const target = resolveCurrentScriptTarget();
  if (!target) {
    throw new Error("ไม่พบตำแหน่งไฟล์สคริปต์ที่จะอัปเดต");
  }
  const remoteVersion = extractWidgetVersion(code) || WIDGET_VERSION;
  let existingCode = "";
  try {
    if (target.fm.fileExists(target.path)) existingCode = target.fm.readString(target.path) || "";
  } catch (_) {}

  const changed = !existingCode || existingCode.trim() !== code.trim();
  if (changed) {
    target.fm.writeString(target.path, code);
  }
  writeUpdateMeta({
    lastCheckedAt: Date.now(),
    lastUpdatedAt: changed ? Date.now() : (readUpdateMeta().lastUpdatedAt || 0),
    version: remoteVersion,
  });
  return { updated: changed, version: remoteVersion };
}

/**
 * เช็กและโหลดอัปเดตจาก GitHub อัตโนมัติเมื่อครบ 1 ชั่วโมง (เงียบ ไม่รบกวนการแสดงผล)
 */
async function maybeAutoUpdateHourly(cfg) {
  try {
    if (!resolveCurrentScriptTarget()) return { checked: false, updated: false };
    const meta = readUpdateMeta();
    const now = Date.now();
    const lastChecked = Number(meta.lastCheckedAt) || 0;
    if (lastChecked > 0 && now - lastChecked < AUTO_UPDATE_INTERVAL_MS) {
      return { checked: false, updated: false };
    }
    // บันทึกเวลาเช็กก่อนทันที เพื่อไม่ยิงซ้ำหากเน็ตช้าหรือ GitHub ล่มชั่วคราว
    writeUpdateMeta(Object.assign({}, meta, { lastCheckedAt: now }));
    const res = await selfUpdateFromGitHub(cfg, 6);
    return { checked: true, updated: Boolean(res.updated), version: res.version };
  } catch (_) {
    return { checked: true, updated: false };
  }
}

function saveSnapshotCache(state) {
  if (typeof FileManager === "undefined") return;
  try {
    const fm = FileManager.local();
    fm.writeString(fm.joinPath(fm.cacheDirectory(), CACHE_FILENAME), JSON.stringify(state));
  } catch (_) {}
}

function loadSnapshotCache() {
  if (typeof FileManager === "undefined") return null;
  try {
    const fm = FileManager.local();
    const path = fm.joinPath(fm.cacheDirectory(), CACHE_FILENAME);
    if (!fm.fileExists(path)) return null;
    return JSON.parse(fm.readString(path) || "null");
  } catch (_) {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// 🔐 Firebase Auth REST API + Keychain Token Cache
// ═══════════════════════════════════════════════════════════════

function readKeychainAuth(sig) {
  if (typeof Keychain === "undefined") return null;
  try {
    if (!Keychain.contains(KEYCHAIN_AUTH_KEY)) return null;
    const data = JSON.parse(Keychain.get(KEYCHAIN_AUTH_KEY) || "null");
    return data && data.sig === sig ? data : null;
  } catch (_) {
    return null;
  }
}

function writeKeychainAuth(payload) {
  if (typeof Keychain === "undefined") return;
  try { Keychain.set(KEYCHAIN_AUTH_KEY, JSON.stringify(payload)); } catch (_) {}
}

function clearKeychainAuth() {
  if (typeof Keychain === "undefined") return;
  try { if (Keychain.contains(KEYCHAIN_AUTH_KEY)) Keychain.remove(KEYCHAIN_AUTH_KEY); } catch (_) {}
}

async function httpJson(url, opts) {
  const req = new Request(url);
  req.method = opts?.method || "GET";
  req.timeoutInterval = opts?.timeoutSec || 10;
  if (opts?.headers) req.headers = opts.headers;
  if (opts?.body !== undefined) {
    req.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
  }
  const raw = await req.loadString();
  const status = req.response ? Number(req.response.statusCode) || 0 : 0;
  let data = null;
  if (raw) {
    try { data = JSON.parse(raw); } catch (_) { data = { rawText: raw }; }
  }
  return { status: status, data: data };
}

async function signInWithPassword(cfg) {
  const url =
    "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" +
    encodeURIComponent(cfg.FIREBASE_API_KEY);
  const res = await httpJson(url, {
    method: "POST",
    timeoutSec: cfg.REQUEST_TIMEOUT_SEC,
    headers: { "Content-Type": "application/json" },
    body: { email: cfg.ADMIN_EMAIL, password: cfg.ADMIN_PASSWORD, returnSecureToken: true },
  });
  const status = res.status;
  const data = res.data;
  if (status < 200 || status >= 300 || !data?.idToken) {
    const fbMsg = data?.error?.message || ("Auth HTTP " + String(status));
    const err = new Error(fbMsg);
    err.status = status;
    if (/API_KEY_INVALID|API key not valid/i.test(fbMsg)) err.code = "AUTH_INVALID_API_KEY";
    else if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|USER_DISABLED/i.test(fbMsg)) err.code = "AUTH_INVALID_CREDENTIALS";
    throw err;
  }
  const expSec = Number.parseInt(data.expiresIn, 10) || 3600;
  return {
    idToken: data.idToken,
    refreshToken: data.refreshToken || "",
    expiresAt: Date.now() + expSec * 1000,
  };
}

async function exchangeRefreshToken(cfg, refreshToken) {
  const url =
    "https://securetoken.googleapis.com/v1/token?key=" +
    encodeURIComponent(cfg.FIREBASE_API_KEY);
  const res = await httpJson(url, {
    method: "POST",
    timeoutSec: cfg.REQUEST_TIMEOUT_SEC,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refreshToken),
  });
  const status = res.status;
  const data = res.data;
  if (status < 200 || status >= 300 || !data?.id_token) return null;
  const expSec = Number.parseInt(data.expires_in, 10) || 3600;
  return {
    idToken: data.id_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresAt: Date.now() + expSec * 1000,
  };
}

async function getValidIdToken(cfg, forceRefresh) {
  const sig = simpleFingerprint(String(cfg.ADMIN_EMAIL) + "|" + String(cfg.FIREBASE_API_KEY));
  const cached = readKeychainAuth(sig);
  if (!forceRefresh && cached?.idToken && Date.now() < (cached.expiresAt || 0) - TOKEN_EXPIRY_BUFFER_MS) {
    return cached.idToken;
  }
  if (cached?.refreshToken) {
    const refreshed = await exchangeRefreshToken(cfg, cached.refreshToken);
    if (refreshed?.idToken) {
      writeKeychainAuth(Object.assign({ sig: sig }, refreshed));
      return refreshed.idToken;
    }
  }
  const fresh = await signInWithPassword(cfg);
  writeKeychainAuth(Object.assign({ sig: sig }, fresh));
  return fresh.idToken;
}

// ═══════════════════════════════════════════════════════════════
// 📡 Firebase RTDB REST Fetcher
// ═══════════════════════════════════════════════════════════════

async function rtdbGet(cfg, idToken, path, queryParams) {
  const cleanPath = trimSlashesLeft(path);
  const params = [];
  if (queryParams) {
    const keys = Object.keys(queryParams);
    for (let i = 0; i < keys.length; i++) {
      params.push(encodeURIComponent(keys[i]) + "=" + encodeURIComponent(queryParams[keys[i]]));
    }
  }
  params.push("auth=" + encodeURIComponent(idToken));
  const url = cfg.FIREBASE_DATABASE_URL + "/" + cleanPath + ".json?" + params.join("&");
  const res = await httpJson(url, { method: "GET", timeoutSec: cfg.REQUEST_TIMEOUT_SEC });
  const status = res.status;
  const data = res.data;
  if (status === 401) {
    const e = new Error(data?.error || "Unauthorized");
    e.status = 401; e.code = "AUTH_UNAUTHORIZED"; throw e;
  }
  if (status === 403 || (typeof data?.error === "string" && /permission denied/i.test(data.error))) {
    const e = new Error(data?.error || "Permission denied");
    e.status = 403; e.code = "PERMISSION_DENIED"; throw e;
  }
  if (status < 200 || status >= 300) {
    const e = new Error(data?.error || ("RTDB HTTP " + String(status)));
    e.status = status; throw e;
  }
  return data;
}

async function fetchLiveDashboardData(cfg, idToken) {
  const results = await Promise.all([
    rtdbGet(cfg, idToken, "system/activeVideo"),
    rtdbGet(cfg, idToken, "system/activeVideoTitle"),
    rtdbGet(cfg, idToken, "system/isLiveFinished"),
    rtdbGet(cfg, idToken, "system/hostId"),
    rtdbGet(cfg, idToken, "settings/defaultStockSize"),
    rtdbGet(cfg, idToken, "presence", { shallow: "true" }),
    rtdbGet(cfg, idToken, "delivery_customers", { shallow: "true" }),
    rtdbGet(cfg, idToken, "history"),
  ]);

  const activeVideoRaw = results[0];
  const activeTitleRaw = results[1];
  const isLiveFinishedRaw = results[2];
  const hostIdRaw = results[3];
  const defaultStockSizeRaw = results[4];
  const presenceShallow = results[5];
  const deliveryShallow = results[6];
  const recentHistoryRaw = results[7];

  const activeVid = typeof activeVideoRaw === "string" && activeVideoRaw.trim() !== "demo"
    ? activeVideoRaw.trim() : "";
  const activeTitle = typeof activeTitleRaw === "string" ? activeTitleRaw.trim() : "";
  const hostId = typeof hostIdRaw === "string" ? hostIdRaw.trim() : "";
  const isLiveFinished = isLiveFinishedRaw === true;
  const newestHistory = resolveLatestSessionFromHistory(recentHistoryRaw);

  let videoId = "";
  let historyMeta = null;
  let isLiveActive = false;

  if (activeVid && !isLiveFinished) {
    videoId = activeVid;
    isLiveActive = true;
    historyMeta = recentHistoryRaw?.[activeVid] || null;
  } else if (newestHistory) {
    const activeMeta = activeVid ? recentHistoryRaw?.[activeVid] : null;
    const activeTs = Number(activeMeta?.timestamp) || Number(activeMeta?.lastUpdated) || 0;
    if (activeVid && activeTs >= newestHistory.sortTs) {
      videoId = activeVid;
      historyMeta = activeMeta;
    } else {
      videoId = newestHistory.videoId;
      historyMeta = newestHistory;
    }
  } else if (activeVid) {
    videoId = activeVid;
  }

  let rawStock = null;
  let videoStockSizeRaw = null;
  if (videoId) {
    const detailRes = await Promise.all([
      rtdbGet(cfg, idToken, "stock/" + videoId),
      rtdbGet(cfg, idToken, "settings/" + videoId + "/stockSize"),
      historyMeta ? Promise.resolve(historyMeta) : rtdbGet(cfg, idToken, "history/" + videoId),
    ]);
    rawStock = detailRes[0];
    videoStockSizeRaw = detailRes[1];
    historyMeta = detailRes[2] || null;
  }

  const resolvedStockSize =
    parseValidStockSize(videoStockSizeRaw) ||
    parseValidStockSize(defaultStockSizeRaw) ||
    FALLBACK_STOCK_SIZE;

  const inv = buildStockInventory(rawStock, resolvedStockSize);
  let totalSales = inv.totalSales;
  let soldCount = inv.soldCount;
  if (!inv.hasStockEntries && historyMeta) {
    totalSales = Number(historyMeta.totalSales) || 0;
    soldCount = Number(historyMeta.totalItems) || 0;
  }
  const vacantCount = inv.hasStockEntries ? inv.vacantCount : Math.max(0, inv.stockSize - soldCount);

  const sessionTitle =
    (videoId === activeVid && activeTitle && activeTitle !== "รอกระแสข้อมูล..." ? activeTitle : "") ||
    (typeof historyMeta?.title === "string" ? historyMeta.title.trim() : "") ||
    videoId || "ยังไม่มีรอบไลฟ์";

  const liveDateLabel = formatThaiLiveDate(
    historyMeta?.timestamp || historyMeta?.lastUpdated,
    sessionTitle
  );

  const onlineDevices = countShallowKeys(presenceShallow);
  const isHostOnline = Boolean(hostId && presenceShallow && presenceShallow[hostId]);

  return {
    mode: "live",
    hasValues: true,
    videoId: videoId,
    sessionTitle: sessionTitle,
    liveDateLabel: liveDateLabel,
    isLiveActive: isLiveActive,
    isHostOnline: isHostOnline,
    onlineDevices: onlineDevices,
    totalSales: totalSales,
    soldCount: soldCount,
    vacantCount: vacantCount,
    vacantIds: inv.vacantIds,
    queueCount: inv.queueCount,
    stockSize: inv.stockSize,
    deliveryCustomersCount: countShallowKeys(deliveryShallow),
    rawStock: normalizeStockSnapshot(rawStock),
    items: inv.items,
    updatedAt: new Date().toISOString(),
    errorMessage: "",
  };
}

async function fetchWithAutoRetry(cfg) {
  if (isConfigIncomplete(cfg)) {
    const err = new Error("Missing config");
    err.code = "CONFIG_MISSING";
    throw err;
  }
  let token = await getValidIdToken(cfg, false);
  try {
    const state = await fetchLiveDashboardData(cfg, token);
    return { state: state, idToken: token };
  } catch (err) {
    if (err && (err.status === 401 || err.code === "AUTH_UNAUTHORIZED")) {
      clearKeychainAuth();
      token = await getValidIdToken(cfg, true);
      const state = await fetchLiveDashboardData(cfg, token);
      return { state: state, idToken: token };
    }
    throw err;
  }
}

// ═══════════════════════════════════════════════════════════════
// 🎨 Multi-Size Widget Builders (Small / Medium / Large / XL / Lock Screen)
// ═══════════════════════════════════════════════════════════════

function createBaseWidget(cfg, isLockScreen) {
  const w = new ListWidget();
  if (!isLockScreen) {
    const grad = new LinearGradient();
    grad.colors = [new Color(THEME.bgStart), new Color(THEME.bgMid), new Color(THEME.bgEnd)];
    grad.locations = [0, 0.5, 1];
    grad.startPoint = new Point(0, 0);
    grad.endPoint = new Point(1, 1);
    w.backgroundGradient = grad;
  }
  if (typeof URLScheme !== "undefined" && typeof URLScheme.forRunningScript === "function") {
    w.url = URLScheme.forRunningScript() + "?action=search";
  } else if (cfg?.APP_URL) {
    w.url = cfg.APP_URL;
  }
  w.refreshAfterDate = new Date(Date.now() + Math.max(1, Number(cfg?.REFRESH_MINUTES) || 5) * 60000);
  return w;
}

function addPill(parent, text, textHex, bgHex, bgAlpha, fontSize) {
  const pill = parent.addStack();
  pill.layoutHorizontally();
  pill.centerAlignContent();
  pill.backgroundColor = new Color(bgHex, bgAlpha);
  pill.cornerRadius = 6;
  pill.setPadding(3, 6, 3, 6);
  const t = pill.addText(text);
  t.font = Font.semiboldSystemFont(fontSize || 10);
  t.textColor = new Color(textHex);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.72;
  return pill;
}

function addKpiCard(row, opts) {
  const card = row.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color("#ffffff", 0.065);
  card.borderColor = new Color("#ffffff", 0.1);
  card.borderWidth = 1;
  card.cornerRadius = 11;
  card.setPadding(opts.padV || 7, opts.padH || 9, opts.padV || 7, opts.padH || 9);
  card.size = new Size(0, opts.height || 72);

  const r1 = card.addStack();
  r1.layoutHorizontally();
  const title = r1.addText(opts.title);
  title.font = Font.mediumSystemFont(opts.titleSize || 10);
  title.textColor = new Color(THEME.textMuted);
  title.lineLimit = 1;
  title.minimumScaleFactor = 0.78;
  r1.addSpacer();

  card.addSpacer(3);

  const r2 = card.addStack();
  r2.layoutHorizontally();
  const val = r2.addText(opts.value);
  val.font = Font.boldRoundedSystemFont(opts.valSize || 18.5);
  val.textColor = new Color(opts.color);
  val.lineLimit = 1;
  val.minimumScaleFactor = 0.58;
  r2.addSpacer();

  card.addSpacer();

  const r3 = card.addStack();
  r3.layoutHorizontally();
  const sub = r3.addText(opts.subtitle);
  sub.font = Font.mediumSystemFont(opts.subSize || 9.5);
  sub.textColor = new Color(THEME.textSecondary);
  sub.lineLimit = 1;
  sub.minimumScaleFactor = 0.74;
  r3.addSpacer();
}

function addHeaderRow(w, state, isCompact) {
  const isError = state.mode === "error";
  const isStale = state.mode === "stale";

  const header = w.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const brand = header.addText(isCompact ? "🍋 มะนาวแซ่บ" : "🍋 มะนาวแซ่บ");
  brand.font = Font.boldSystemFont(isCompact ? 12.5 : 13.5);
  brand.textColor = new Color(THEME.textPrimary);
  brand.lineLimit = 1;
  brand.minimumScaleFactor = 0.8;

  if (state.isLiveActive && !isError) {
    header.addSpacer(5);
    addPill(header, "LIVE", THEME.lime, THEME.lime, 0.18, 9.5);
  }

  header.addSpacer();

  if (!isCompact && state.liveDateLabel) {
    addPill(header, "📅 ไลฟ์ " + state.liveDateLabel, THEME.textPrimary, "#ffffff", 0.1, 10);
    header.addSpacer(5);
  }

  if (isError) {
    addPill(header, isCompact ? "● ผิดพลาด" : "● ขาดการเชื่อมต่อ", THEME.danger, THEME.danger, 0.18, 9.5);
  } else if (isStale) {
    addPill(header, "● แคช", THEME.amber, THEME.amber, 0.18, 9.5);
  } else if (state.isHostOnline) {
    addPill(header, "● Host", THEME.lime, THEME.lime, 0.18, 9.5);
  } else if (!isCompact) {
    addPill(header, formatTimeHHmm(new Date(state.updatedAt || Date.now())), THEME.textMuted, "#ffffff", 0.08, 9.5);
  }
}

function addVacantSearchBar(w, state, maxShow, ctaText) {
  const isError = state.mode === "error";
  const bar = w.addStack();
  bar.layoutHorizontally();
  bar.centerAlignContent();
  bar.backgroundColor = new Color(isError ? THEME.danger : "#ffffff", isError ? 0.14 : 0.07);
  bar.borderColor = new Color(isError ? THEME.danger : THEME.lime, isError ? 0.25 : 0.22);
  bar.borderWidth = 1;
  bar.cornerRadius = 8;
  bar.setPadding(5, 9, 5, 9);
  bar.spacing = 6;

  const leftText = state.errorMessage
    ? "⚠️ " + state.errorMessage
    : formatVacantPreview(state.vacantIds, maxShow);
  const leftLabel = bar.addText(leftText);
  leftLabel.font = Font.mediumSystemFont(10.5);
  leftLabel.textColor = new Color(state.errorMessage ? THEME.dangerSoft : THEME.textPrimary);
  leftLabel.lineLimit = 1;
  leftLabel.minimumScaleFactor = 0.76;

  bar.addSpacer();

  const cta = bar.addText(isError ? formatTimeHHmm(new Date()) : (ctaText || "🔍 ค้นหา ↗"));
  cta.font = Font.semiboldSystemFont(10.5);
  cta.textColor = new Color(isError ? THEME.dangerSoft : THEME.lime);
  cta.lineLimit = 1;
}

// ── 1) Small Widget (2x2) ─────────────────────────────────────
function buildSmallWidget(state, cfg) {
  const w = createBaseWidget(cfg, false);
  w.setPadding(11, 12, 11, 12);
  const isError = state.mode === "error";
  const hasValues = state.hasValues !== false && !isError;

  addHeaderRow(w, state, true);
  w.addSpacer(3);

  const dateText = w.addText("📅 " + (state.liveDateLabel ? "ไลฟ์ " + state.liveDateLabel : "รอบล่าสุด"));
  dateText.font = Font.mediumSystemFont(10);
  dateText.textColor = new Color(THEME.textMuted);
  dateText.lineLimit = 1;

  w.addSpacer(6);

  const salesLabel = w.addText(hasValues ? formatBaht(state.totalSales) : "—");
  salesLabel.font = Font.boldRoundedSystemFont(23);
  salesLabel.textColor = new Color(THEME.lime);
  salesLabel.lineLimit = 1;
  salesLabel.minimumScaleFactor = 0.55;

  w.addSpacer(5);

  const statsRow = w.addStack();
  statsRow.layoutHorizontally();
  statsRow.spacing = 5;

  const soldPill = statsRow.addStack();
  soldPill.layoutVertically();
  soldPill.backgroundColor = new Color("#ffffff", 0.07);
  soldPill.cornerRadius = 7;
  soldPill.setPadding(4, 6, 4, 6);
  const sTop = soldPill.addText("ขายแล้ว");
  sTop.font = Font.mediumSystemFont(8.5);
  sTop.textColor = new Color(THEME.textMuted);
  const sVal = soldPill.addText(hasValues ? String(state.soldCount) + "/" + String(state.stockSize) : "—");
  sVal.font = Font.boldRoundedSystemFont(12);
  sVal.textColor = new Color(THEME.amber);
  sVal.lineLimit = 1;
  sVal.minimumScaleFactor = 0.7;

  const vacPill = statsRow.addStack();
  vacPill.layoutVertically();
  vacPill.backgroundColor = new Color("#ffffff", 0.07);
  vacPill.cornerRadius = 7;
  vacPill.setPadding(4, 6, 4, 6);
  const vTop = vacPill.addText("ว่าง");
  vTop.font = Font.mediumSystemFont(8.5);
  vTop.textColor = new Color(THEME.textMuted);
  const vVal = vacPill.addText(hasValues ? String(state.vacantCount) + " ตัว" : "—");
  vVal.font = Font.boldRoundedSystemFont(12);
  vVal.textColor = new Color(THEME.sky);
  vVal.lineLimit = 1;
  vVal.minimumScaleFactor = 0.7;

  statsRow.addSpacer();
  w.addSpacer();

  const footText = state.errorMessage
    ? "⚠️ " + state.errorMessage
    : "🔍 " + formatVacantPreview(state.vacantIds, 3);
  const foot = w.addText(footText);
  foot.font = Font.mediumSystemFont(9.5);
  foot.textColor = new Color(state.errorMessage ? THEME.dangerSoft : THEME.textSecondary);
  foot.lineLimit = 1;
  foot.minimumScaleFactor = 0.75;

  return w;
}

// ── 2) Medium Widget (4x2) ────────────────────────────────────
function buildMediumWidget(state, cfg) {
  const w = createBaseWidget(cfg, false);
  w.setPadding(11, 13, 10, 13);
  const hasValues = state.hasValues !== false && state.mode !== "error";

  addHeaderRow(w, state, false);
  w.addSpacer(8);

  const kpiRow = w.addStack();
  kpiRow.layoutHorizontally();
  kpiRow.centerAlignContent();
  kpiRow.spacing = 7;

  addKpiCard(kpiRow, {
    title: "ยอดขายไลฟ์ล่าสุด",
    value: hasValues ? formatBaht(state.totalSales) : "—",
    color: THEME.lime,
    subtitle: hasValues ? "จัดส่ง " + formatNumber(state.deliveryCustomersCount) + " คน" : "รอเชื่อมต่อ",
  });
  addKpiCard(kpiRow, {
    title: "ขายแล้ว",
    value: hasValues ? formatNumber(state.soldCount) + " ตัว" : "—",
    color: THEME.amber,
    subtitle: hasValues ? "ทั้งหมด " + formatNumber(state.stockSize) + " ตัว" : "รอข้อมูลสต็อก",
  });
  addKpiCard(kpiRow, {
    title: "รายการที่ว่าง",
    value: hasValues ? formatNumber(state.vacantCount) + " ตัว" : "—",
    color: THEME.sky,
    subtitle: hasValues
      ? (state.queueCount > 0 ? "คิวสำรอง " + formatNumber(state.queueCount) : "ไม่มีคิวรอ")
      : "รอข้อมูล",
  });

  w.addSpacer(7);
  addVacantSearchBar(w, state, 8, "🔍 ค้นหา ↗");
  return w;
}

// ── 3) Large (4x4) & ExtraLarge (iPad 8x4) Widget ─────────────
function buildLargeOrXlWidget(state, cfg, isXL) {
  const w = createBaseWidget(cfg, false);
  w.setPadding(13, 15, 12, 15);
  const isError = state.mode === "error";
  const hasValues = state.hasValues !== false && !isError;

  addHeaderRow(w, state, false);
  w.addSpacer(4);

  const subTitle = w.addText(
    state.sessionTitle
      ? "📺 " + truncateText(state.sessionTitle, isXL ? 72 : 42)
      : "📺 รอบไลฟ์ล่าสุด"
  );
  subTitle.font = Font.mediumSystemFont(11);
  subTitle.textColor = new Color(THEME.textMuted);
  subTitle.lineLimit = 1;

  w.addSpacer(9);

  // แถว KPI หลัก (XL แสดง 4 การ์ด, Large แสดง 3 การ์ด)
  const kpiRow = w.addStack();
  kpiRow.layoutHorizontally();
  kpiRow.centerAlignContent();
  kpiRow.spacing = 8;

  addKpiCard(kpiRow, {
    title: "ยอดขายไลฟ์ล่าสุด",
    value: hasValues ? formatBaht(state.totalSales) : "—",
    color: THEME.lime,
    subtitle: hasValues ? "อัปเดต " + formatTimeHHmm(new Date(state.updatedAt || Date.now())) : "รอเชื่อมต่อ",
    height: 76,
    valSize: isXL ? 22 : 19,
  });
  addKpiCard(kpiRow, {
    title: "ขายแล้ว",
    value: hasValues ? formatNumber(state.soldCount) + " ตัว" : "—",
    color: THEME.amber,
    subtitle: hasValues ? "จากทั้งหมด " + formatNumber(state.stockSize) + " ตัว" : "รอข้อมูล",
    height: 76,
    valSize: isXL ? 22 : 19,
  });
  addKpiCard(kpiRow, {
    title: "รายการที่ว่าง",
    value: hasValues ? formatNumber(state.vacantCount) + " ตัว" : "—",
    color: THEME.sky,
    subtitle: hasValues
      ? (state.queueCount > 0 ? "คิวสำรอง " + formatNumber(state.queueCount) : "พร้อมขายทันที")
      : "รอข้อมูล",
    height: 76,
    valSize: isXL ? 22 : 19,
  });

  if (isXL) {
    addKpiCard(kpiRow, {
      title: "ลูกค้าจัดส่ง",
      value: hasValues ? formatNumber(state.deliveryCustomersCount) + " คน" : "—",
      color: THEME.textPrimary,
      subtitle: hasValues ? "คิวสำรอง " + formatNumber(state.queueCount) + " คิว" : "รอข้อมูล",
      height: 76,
      valSize: 22,
    });
  }

  w.addSpacer(10);

  // หัวข้อตารางรายการว่างพร้อมขาย
  const secRow = w.addStack();
  secRow.layoutHorizontally();
  secRow.centerAlignContent();
  const secTitle = secRow.addText(
    "🟢 รายการที่ว่างพร้อมขาย (" + formatNumber(state.vacantCount) + " ตัว)"
  );
  secTitle.font = Font.boldSystemFont(11.5);
  secTitle.textColor = new Color(THEME.sky);
  secRow.addSpacer();
  const secHint = secRow.addText("แตะเพื่อค้นหา/ดูรูป");
  secHint.font = Font.mediumSystemFont(10);
  secHint.textColor = new Color(THEME.textDim);

  w.addSpacer(6);

  const vacantItems = Array.isArray(state.items)
    ? state.items.filter((it) => it && !it.isSold)
    : [];
  const cols = isXL ? 3 : 2;
  const maxRows = isXL ? 5 : 5;
  const maxCells = cols * maxRows;
  const shownItems = vacantItems.slice(0, maxCells);

  if (isError) {
    const errBox = w.addStack();
    errBox.backgroundColor = new Color(THEME.danger, 0.14);
    errBox.cornerRadius = 10;
    errBox.setPadding(12, 12, 12, 12);
    const errTxt = errBox.addText("⚠️ " + (state.errorMessage || "เชื่อมต่อไม่สำเร็จ"));
    errTxt.font = Font.mediumSystemFont(12);
    errTxt.textColor = new Color(THEME.dangerSoft);
  } else if (shownItems.length === 0) {
    const doneBox = w.addStack();
    doneBox.backgroundColor = new Color(THEME.lime, 0.12);
    doneBox.cornerRadius = 10;
    doneBox.setPadding(12, 12, 12, 12);
    const doneTxt = doneBox.addText("🎉 ขายหมดครบทุกตัวแล้ว!");
    doneTxt.font = Font.boldSystemFont(13);
    doneTxt.textColor = new Color(THEME.lime);
  } else {
    for (let r = 0; r < shownItems.length; r += cols) {
      const gridRow = w.addStack();
      gridRow.layoutHorizontally();
      gridRow.spacing = 6;

      for (let c = 0; c < cols; c++) {
        const it = shownItems[r + c];
        const cell = gridRow.addStack();
        cell.layoutHorizontally();
        cell.centerAlignContent();
        cell.cornerRadius = 8;
        cell.setPadding(5, 8, 5, 8);
        cell.size = new Size(0, 26);

        if (it) {
          cell.backgroundColor = new Color("#ffffff", 0.06);
          cell.borderColor = new Color(THEME.sky, 0.22);
          cell.borderWidth = 1;

          const numTxt = cell.addText("#" + String(it.id));
          numTxt.font = Font.boldRoundedSystemFont(11.5);
          numTxt.textColor = new Color(THEME.textPrimary);
          numTxt.lineLimit = 1;

          if (it.details) {
            cell.addSpacer(5);
            const detTxt = cell.addText(truncateText(it.details, isXL ? 18 : 11));
            detTxt.font = Font.regularSystemFont(10);
            detTxt.textColor = new Color(THEME.textMuted);
            detTxt.lineLimit = 1;
            detTxt.minimumScaleFactor = 0.75;
          }

          cell.addSpacer();

          const priceTxt = cell.addText(it.price > 0 ? "฿" + String(it.price) : "ว่าง");
          priceTxt.font = Font.semiboldSystemFont(10.5);
          priceTxt.textColor = new Color(it.price > 0 ? THEME.lime : THEME.sky);
          priceTxt.lineLimit = 1;
        }
      }

      if (r + cols < shownItems.length) w.addSpacer(5);
    }
  }

  w.addSpacer();

  const remainingMore = Math.max(0, vacantItems.length - shownItems.length);
  const footerCta = remainingMore > 0
    ? "🔍 ดูอีก " + String(remainingMore) + " ตัว ↗"
    : "🔍 ค้นหา / คัดลอก ↗";
  addVacantSearchBar(w, state, isXL ? 14 : 7, footerCta);

  return w;
}

// ── 4) Lock Screen Widgets (accessoryInline / Circular / Rectangular) ──
function buildLockScreenWidget(state, cfg, family) {
  const w = createBaseWidget(cfg, true);
  const hasValues = state.hasValues !== false && state.mode !== "error";

  if (family === "accessoryInline") {
    const txt = hasValues
      ? "🍋 " + formatBaht(state.totalSales) + " • ขาย " + String(state.soldCount) + " • ว่าง " + String(state.vacantCount)
      : "🍋 มะนาวแซ่บ • เชื่อมต่อไม่สำเร็จ";
    w.addText(txt);
    return w;
  }

  if (family === "accessoryCircular") {
    w.setPadding(4, 4, 4, 4);
    const l1 = w.addText("🍋 ว่าง");
    l1.font = Font.semiboldSystemFont(10);
    l1.centerAlignText();
    const l2 = w.addText(hasValues ? String(state.vacantCount) : "—");
    l2.font = Font.boldRoundedSystemFont(20);
    l2.centerAlignText();
    return w;
  }

  // accessoryRectangular
  w.setPadding(2, 2, 2, 2);
  const t1 = w.addText("🍋 มะนาวแซ่บ • " + (state.liveDateLabel || "ล่าสุด"));
  t1.font = Font.boldSystemFont(11);
  t1.lineLimit = 1;

  const t2 = w.addText(
    hasValues
      ? formatBaht(state.totalSales) + " • ขาย " + String(state.soldCount) + "/" + String(state.stockSize) + " ตัว"
      : "⚠️ " + (state.errorMessage || "เชื่อมต่อไม่สำเร็จ")
  );
  t2.font = Font.semiboldSystemFont(11);
  t2.lineLimit = 1;
  t2.minimumScaleFactor = 0.8;

  const t3 = w.addText(hasValues ? formatVacantPreview(state.vacantIds, 5) : "แตะเพื่อลองใหม่");
  t3.font = Font.regularSystemFont(10);
  t3.lineLimit = 1;
  t3.minimumScaleFactor = 0.8;
  return w;
}

function buildWidget(state, cfg, explicitSize) {
  const family = resolveWidgetFamily(explicitSize);
  if (family === "small") return buildSmallWidget(state, cfg);
  if (family === "large") return buildLargeOrXlWidget(state, cfg, false);
  if (family === "extraLarge") return buildLargeOrXlWidget(state, cfg, true);
  if (family === "accessoryInline" || family === "accessoryCircular" || family === "accessoryRectangular") {
    return buildLockScreenWidget(state, cfg, family);
  }
  return buildMediumWidget(state, cfg);
}

async function presentWidgetForSize(widget, family) {
  if (family === "small") return await widget.presentSmall();
  if (family === "large") return await widget.presentLarge();
  if (family === "extraLarge" && typeof widget.presentExtraLarge === "function") {
    return await widget.presentExtraLarge();
  }
  if (family === "accessoryRectangular" && typeof widget.presentAccessoryRectangular === "function") {
    return await widget.presentAccessoryRectangular();
  }
  if (family === "accessoryCircular" && typeof widget.presentAccessoryCircular === "function") {
    return await widget.presentAccessoryCircular();
  }
  if (family === "accessoryInline" && typeof widget.presentAccessoryInline === "function") {
    return await widget.presentAccessoryInline();
  }
  return await widget.presentMedium();
}

// ═══════════════════════════════════════════════════════════════
// 🔍 Interactive Real-Time Search UI (WebView — ปราศจาก template literal 100%)
// ═══════════════════════════════════════════════════════════════

function buildSearchHtml(state, cfg, liveToken) {
  const safePayload = JSON.stringify({
    liveDateLabel: state.liveDateLabel || "รอบล่าสุด",
    sessionTitle: state.sessionTitle || "",
    videoId: state.videoId || "",
    isLiveActive: Boolean(state.isLiveActive),
    totalSales: Number(state.totalSales) || 0,
    soldCount: Number(state.soldCount) || 0,
    vacantCount: Number(state.vacantCount) || 0,
    stockSize: Number(state.stockSize) || FALLBACK_STOCK_SIZE,
    queueCount: Number(state.queueCount) || 0,
    updatedAt: formatTimeHHmm(new Date(state.updatedAt || Date.now())),
    errorMessage: state.errorMessage || "",
    appUrl: cfg?.APP_URL || "",
    dbUrl: cfg?.FIREBASE_DATABASE_URL || "",
    authToken: typeof liveToken === "string" ? liveToken : "",
    rawStock: state.rawStock && typeof state.rawStock === "object" ? state.rawStock : {},
    items: Array.isArray(state.items) ? state.items : [],
  }).replace(/</g, "\\u003c");

  return [
    '<!DOCTYPE html><html lang="th"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
    "<style>",
    "* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }",
    'body { margin: 0; padding: 14px 14px 36px; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Thonburi", sans-serif; background: linear-gradient(155deg, #142619 0%, #0f1c15 48%, #0c1116 100%); background-attachment: fixed; color: #f8fafc; min-height: 100vh; }',
    ".top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }",
    ".brand { font-size: 19px; font-weight: 800; display: flex; align-items: center; gap: 6px; }",
    ".badge { font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 99px; background: rgba(163,230,53,.16); color: #a3e635; border: 1px solid rgba(163,230,53,.28); }",
    ".top-right { display: flex; align-items: center; gap: 6px; }",
    ".date-pill { font-size: 11.5px; font-weight: 600; padding: 4px 9px; border-radius: 99px; background: rgba(255,255,255,.09); color: #e2e8f0; }",
    ".rt-pill { font-size: 11px; font-weight: 700; padding: 4px 9px; border-radius: 99px; border: 1px solid rgba(163,230,53,.32); background: rgba(163,230,53,.14); color: #bef264; cursor: pointer; }",
    ".rt-pill.poll { border-color: rgba(251,191,36,.35); background: rgba(251,191,36,.14); color: #fde68a; }",
    ".rt-pill.paused { border-color: rgba(148,163,184,.3); background: rgba(255,255,255,.07); color: #94a3b8; }",
    ".sub-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }",
    ".sub-title { font-size: 12px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; }",
    ".err { background: rgba(248,113,113,.16); border: 1px solid rgba(248,113,113,.35); color: #fecaca; padding: 10px 12px; border-radius: 12px; font-size: 13px; margin-bottom: 12px; }",
    ".kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }",
    ".kpi { background: rgba(255,255,255,.065); border: 1px solid rgba(255,255,255,.1); border-radius: 14px; padding: 10px 10px 9px; }",
    ".kpi .lbl { font-size: 11px; color: #94a3b8; margin-bottom: 4px; }",
    ".kpi .val { font-size: 20px; font-weight: 800; letter-spacing: -.3px; }",
    ".kpi .sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; }",
    ".c-lime { color: #a3e635; } .c-amber { color: #fbbf24; } .c-sky { color: #38bdf8; }",
    ".preview-bar { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }",
    ".preview-lbl { font-size: 11px; color: #94a3b8; white-space: nowrap; }",
    ".sz-btn { flex: 1; padding: 5px 6px; border-radius: 8px; font-size: 11px; font-weight: 700; border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.06); color: #cbd5e1; text-align: center; }",
    ".search-wrap { position: sticky; top: 0; z-index: 10; padding: 6px 14px 10px; background: rgba(15,28,21,.94); margin: 0 -14px; border-bottom: 1px solid rgba(255,255,255,.06); }",
    ".search-box { display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,.09); border: 1px solid rgba(163,230,53,.3); border-radius: 12px; padding: 9px 12px; }",
    ".search-box input { flex: 1; background: transparent; border: none; outline: none; color: #f8fafc; font-size: 15px; }",
    ".search-box input::placeholder { color: #94a3b8; }",
    ".clear-btn { display: none; background: rgba(255,255,255,.16); color: #fff; border: none; border-radius: 99px; width: 22px; height: 22px; font-size: 12px; font-weight: 700; }",
    ".tabs { display: flex; gap: 6px; margin-top: 9px; overflow-x: auto; padding-bottom: 2px; }",
    ".tab { flex: 0 0 auto; font-size: 12px; font-weight: 700; padding: 6px 11px; border-radius: 99px; border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.06); color: #cbd5e1; }",
    ".tab.active { background: #a3e635; color: #0c1116; border-color: #a3e635; }",
    ".actions { display: flex; gap: 7px; margin: 10px 0 12px; }",
    ".btn { flex: 1; padding: 9px 8px; border-radius: 11px; font-size: 12px; font-weight: 700; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.08); color: #f8fafc; text-align: center; }",
    ".btn.primary { flex: 1.45; background: rgba(163,230,53,.18); border-color: rgba(163,230,53,.4); color: #bef264; }",
    ".count-note { font-size: 12px; color: #94a3b8; margin: 0 0 8px; display: flex; justify-content: space-between; }",
    ".grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; }",
    ".card { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1); border-radius: 13px; overflow: hidden; display: flex; flex-direction: column; transition: border-color .25s, transform .2s; }",
    ".card.vacant { border-color: rgba(56,189,248,.34); }",
    ".card.sold { border-color: rgba(163,230,53,.24); opacity: .9; }",
    ".card.changed { border-color: #a3e635; box-shadow: 0 0 0 1px rgba(163,230,53,.5); }",
    ".thumb { width: 100%; aspect-ratio: 3/4; object-fit: cover; background: rgba(0,0,0,.25); display: block; }",
    ".card-body { padding: 9px 10px; display: flex; flex-direction: column; gap: 4px; }",
    ".card-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }",
    ".num { font-size: 16px; font-weight: 800; color: #fff; }",
    ".price { font-size: 13.5px; font-weight: 800; color: #a3e635; }",
    ".status { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 6px; display: inline-block; width: fit-content; }",
    ".st-vacant { background: rgba(56,189,248,.16); color: #7dd3fc; }",
    ".st-sold { background: rgba(163,230,53,.15); color: #bef264; }",
    ".st-q { background: rgba(251,191,36,.16); color: #fcd34d; margin-left: 4px; }",
    ".meta { font-size: 11.5px; color: #cbd5e1; line-height: 1.35; }",
    ".tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }",
    ".tag { font-size: 10px; padding: 2px 6px; border-radius: 5px; background: rgba(255,255,255,.08); color: #cbd5e1; }",
    ".empty { text-align: center; padding: 34px 16px; color: #94a3b8; font-size: 14px; }",
    ".toast { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); background: #a3e635; color: #0c1116; font-weight: 800; font-size: 13px; padding: 9px 16px; border-radius: 99px; opacity: 0; pointer-events: none; transition: opacity .2s; z-index: 30; }",
    ".toast.show { opacity: 1; }",
    ".modal { position: fixed; inset: 0; background: rgba(0,0,0,.88); display: none; align-items: center; justify-content: center; padding: 18px; z-index: 40; flex-direction: column; gap: 10px; }",
    ".modal.open { display: flex; }",
    ".modal img { max-width: 100%; max-height: 78vh; border-radius: 14px; }",
    ".modal .cap { font-size: 14px; font-weight: 700; color: #f8fafc; text-align: center; }",
    "</style></head><body>",
    '<div class="top"><div class="brand">🍋 มะนาวแซ่บ <span id="liveBadge" class="badge" style="display:none">LIVE</span></div><div class="top-right"><button id="rtPill" class="rt-pill paused" type="button">● กำลังเชื่อม...</button><div class="date-pill" id="datePill">📅 ไลฟ์ล่าสุด</div></div></div>',
    '<div class="sub-row"><div class="sub-title" id="subTitle"></div></div>',
    '<div class="err" id="errBox" style="display:none"></div>',
    '<div class="kpis">',
    '<div class="kpi"><div class="lbl">ยอดขาย</div><div class="val c-lime" id="kSales">฿0</div><div class="sub" id="kTime">อัปเดต --:--</div></div>',
    '<div class="kpi"><div class="lbl">ขายแล้ว</div><div class="val c-amber" id="kSold">0 ตัว</div><div class="sub" id="kTotal">จาก 50 ตัว</div></div>',
    '<div class="kpi"><div class="lbl">รายการว่าง</div><div class="val c-sky" id="kVacant">0 ตัว</div><div class="sub" id="kQueue">คิวสำรอง 0</div></div>',
    "</div>",
    '<div class="preview-bar"><span class="preview-lbl">📱 พรีวิว Widget:</span>',
    '<button class="sz-btn" type="button" onclick="previewSize(\'small\')">เล็ก</button>',
    '<button class="sz-btn" type="button" onclick="previewSize(\'medium\')">กลาง</button>',
    '<button class="sz-btn" type="button" onclick="previewSize(\'large\')">ใหญ่</button>',
    '<button class="sz-btn" type="button" onclick="previewSize(\'extraLarge\')">XL</button></div>',
    '<div class="search-wrap"><div class="search-box"><span>🔍</span><input id="q" type="search" placeholder="ค้นหาเบอร์ เช่น 12, ราคา 60, อก 44, สี, ชื่อลูกค้า..." autocomplete="off"><button id="clearBtn" class="clear-btn" type="button">✕</button></div>',
    '<div class="tabs"><button class="tab active" data-tab="vacant" id="tVacant">🟢 ว่าง</button><button class="tab" data-tab="sold" id="tSold">✅ ขายแล้ว</button><button class="tab" data-tab="queue" id="tQueue">⏳ มีคิว</button><button class="tab" data-tab="all" id="tAll">📋 ทั้งหมด</button></div></div>',
    '<div class="actions"><button class="btn primary" id="copyVacantBtn" type="button">📋 คัดลอกเบอร์ว่าง</button><button class="btn" id="refreshBtn" type="button">🔄 รีเฟรช</button><button class="btn" id="updateBtn" type="button">⬇️ อัปเดต</button><button class="btn" id="openWebBtn" type="button">🌐 เว็บหลัก</button></div>',
    '<div class="count-note"><span id="resCount">แสดง 0 รายการ</span><span>v' + WIDGET_VERSION + " • อัปเดตอัตโนมัติ/ชม.</span></div>",
    '<div class="grid" id="grid"></div><div class="empty" id="emptyBox" style="display:none">ไม่พบรายการที่ตรงกับคำค้นหา</div>',
    '<div class="modal" id="modal"><img id="mImg" src=""><div class="cap" id="mCap"></div></div>',
    '<div class="toast" id="toast">คัดลอกแล้ว</div>',
    "<script>",
    "const D = " + safePayload + ";",
    'let currentTab = "vacant";',
    "let rawStockMap = D.rawStock || {};",
    "let recentlyChanged = {};",
    "let sse = null;",
    "let pollTimer = null;",
    "let isPaused = false;",
    "function byId(id) { return document.getElementById(id); }",
    "function isDigits(s) { return s.length > 0 && !/[^0-9]/.test(s); }",
    "function fmtClock(d) { return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0') + ':' + String(d.getSeconds()).padStart(2,'0'); }",
    'function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }',
    'function showToast(msg) { const t = byId("toast"); t.textContent = msg; t.classList.add("show"); setTimeout(function() { t.classList.remove("show"); }, 1700); }',
    'function copyText(text, label) { window.location.href = "manowzab://copy?text=" + encodeURIComponent(text); showToast(label || "คัดลอกแล้ว"); }',
    'window.previewSize = function(sz) { window.location.href = "manowzab://preview?size=" + encodeURIComponent(sz); };',
    "function setRtStatus(mode, text) {",
    '  const el = byId("rtPill");',
    '  el.className = "rt-pill" + (mode === "poll" ? " poll" : (mode === "paused" ? " paused" : ""));',
    "  el.textContent = text;",
    "}",
    "function normalizeRaw(raw) {",
    "  const out = {};",
    "  if (!raw || typeof raw !== 'object') return out;",
    "  if (Array.isArray(raw)) { for (let i = 0; i < raw.length; i++) { if (raw[i] && typeof raw[i] === 'object') out[String(i)] = raw[i]; } return out; }",
    "  Object.keys(raw).forEach(function(k) { if (raw[k] && typeof raw[k] === 'object') out[k] = raw[k]; });",
    "  return out;",
    "}",
    "function countQ(q) {",
    "  if (Array.isArray(q)) return q.filter(function(x) { return x && typeof x === 'object'; }).length;",
    "  if (q && typeof q === 'object') return Object.values(q).filter(function(x) { return x && typeof x === 'object'; }).length;",
    "  return 0;",
    "}",
    "function rebuildFromRawStock(highlightChanges) {",
    "  const prevSold = {};",
    "  if (highlightChanges && Array.isArray(D.items)) { D.items.forEach(function(x) { prevSold[x.id] = x.isSold; }); }",
    "  let maxKey = 0;",
    "  Object.keys(rawStockMap).forEach(function(k) { const n = parseInt(k, 10); if (isFinite(n) && n >= 1 && n <= 300 && n > maxKey) maxKey = n; });",
    "  const effectiveSize = Math.max(D.stockSize || 50, maxKey);",
    "  let totalSales = 0, soldCount = 0, queueCount = 0;",
    "  const nextItems = [];",
    "  const changedIds = {};",
    "  for (let id = 1; id <= effectiveSize; id++) {",
    "    const raw = rawStockMap[String(id)] || rawStockMap[id] || null;",
    '    const owner = typeof raw?.owner === "string" ? raw.owner.trim() : "";',
    "    const p = parseInt(raw?.price, 10);",
    "    const price = isFinite(p) && p > 0 ? p : 0;",
    '    const details = typeof raw?.details === "string" ? raw.details.trim() : "";',
    "    const qLen = countQ(raw?.queue);",
    '    const tags = Array.isArray(raw?.visualTags) ? raw.visualTags.filter(function(t) { return typeof t === "string" && t.trim(); }).map(function(t) { return t.trim(); }) : [];',
    '    const img = (typeof raw?.imageUrl === "string" && raw.imageUrl.indexOf("https://") === 0) ? raw.imageUrl.trim() : ((typeof raw?.tryonImageUrl === "string" && raw.tryonImageUrl.indexOf("https://") === 0) ? raw.tryonImageUrl.trim() : "");',
    "    const isSold = Boolean(owner);",
    "    if (isSold) { soldCount++; if (price > 0) totalSales += price; }",
    "    queueCount += qLen;",
    "    if (highlightChanges && prevSold[id] !== undefined && prevSold[id] !== isSold) changedIds[id] = true;",
    "    nextItems.push({ id: id, owner: owner, price: price, details: details, visualTags: tags, imageUrl: img, queueCount: qLen, isSold: isSold });",
    "  }",
    "  D.items = nextItems;",
    "  D.stockSize = effectiveSize;",
    "  D.totalSales = totalSales;",
    "  D.soldCount = soldCount;",
    "  D.vacantCount = effectiveSize - soldCount;",
    "  D.queueCount = queueCount;",
    "  D.updatedAt = fmtClock(new Date());",
    "  if (Object.keys(changedIds).length > 0) {",
    "    recentlyChanged = changedIds;",
    "    setTimeout(function() { recentlyChanged = {}; render(); }, 2500);",
    "  }",
    "  updateHeaderAndKpis();",
    "  render();",
    "}",
    "function applyRtdbEvent(isPatch, path, data) {",
    '  const segs = String(path || "/").split("/").filter(Boolean);',
    "  if (segs.length === 0) {",
    "    if (isPatch && data && typeof data === 'object') { Object.keys(data).forEach(function(k) { if (data[k] === null) delete rawStockMap[k]; else rawStockMap[k] = data[k]; }); }",
    "    else { rawStockMap = normalizeRaw(data); }",
    "    return;",
    "  }",
    "  const topKey = segs[0];",
    "  if (segs.length === 1) {",
    "    if (data === null) delete rawStockMap[topKey];",
    "    else if (isPatch && rawStockMap[topKey] && typeof rawStockMap[topKey] === 'object' && typeof data === 'object') { Object.assign(rawStockMap[topKey], data); }",
    "    else rawStockMap[topKey] = data;",
    "    return;",
    "  }",
    "  if (!rawStockMap[topKey] || typeof rawStockMap[topKey] !== 'object') rawStockMap[topKey] = {};",
    "  let cur = rawStockMap[topKey];",
    "  for (let i = 1; i < segs.length - 1; i++) {",
    "    if (!cur[segs[i]] || typeof cur[segs[i]] !== 'object') cur[segs[i]] = {};",
    "    cur = cur[segs[i]];",
    "  }",
    "  const last = segs[segs.length - 1];",
    "  if (data === null) delete cur[last];",
    "  else if (isPatch && cur[last] && typeof cur[last] === 'object' && typeof data === 'object') Object.assign(cur[last], data);",
    "  else cur[last] = data;",
    "}",
    "function updateHeaderAndKpis() {",
    '  byId("datePill").textContent = "📅 ไลฟ์ " + D.liveDateLabel;',
    '  if (D.isLiveActive) byId("liveBadge").style.display = "inline-block";',
    '  byId("subTitle").textContent = D.sessionTitle ? ("📺 " + D.sessionTitle + (D.videoId && D.sessionTitle !== D.videoId ? " (" + D.videoId + ")" : "")) : "";',
    '  if (D.errorMessage) { byId("errBox").style.display = "block"; byId("errBox").textContent = "⚠️ " + D.errorMessage; } else { byId("errBox").style.display = "none"; }',
    '  byId("kSales").textContent = "฿" + Math.round(D.totalSales).toLocaleString("en-US");',
    '  byId("kTime").textContent = "อัปเดต " + D.updatedAt;',
    '  byId("kSold").textContent = D.soldCount + " ตัว";',
    '  byId("kTotal").textContent = "ทั้งหมด " + D.stockSize + " ตัว";',
    '  byId("kVacant").textContent = D.vacantCount + " ตัว";',
    '  byId("kQueue").textContent = D.queueCount > 0 ? ("คิวสำรอง " + D.queueCount) : "ไม่มีคิวรอ";',
    "  const queuedItems = D.items.filter(function(x) { return x.queueCount > 0; }).length;",
    '  byId("tVacant").textContent = "🟢 ว่าง (" + D.vacantCount + ")";',
    '  byId("tSold").textContent = "✅ ขายแล้ว (" + D.soldCount + ")";',
    '  byId("tQueue").textContent = "⏳ มีคิว (" + queuedItems + ")";',
    '  byId("tAll").textContent = "📋 ทั้งหมด (" + D.items.length + ")";',
    "}",
    "function stopRealtime() {",
    "  if (sse) { try { sse.close(); } catch(_) {} sse = null; }",
    "  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }",
    "}",
    "async function fetchStockOnce(showFeedback) {",
    "  if (!D.dbUrl || !D.videoId || !D.authToken) return false;",
    "  try {",
    '    const url = D.dbUrl + "/stock/" + encodeURIComponent(D.videoId) + ".json?auth=" + encodeURIComponent(D.authToken);',
    "    const res = await fetch(url);",
    "    if (res.status === 401) { window.location.href = 'manowzab://reload'; return false; }",
    "    if (!res.ok) return false;",
    "    const data = await res.json();",
    "    rawStockMap = normalizeRaw(data);",
    '    D.errorMessage = "";',
    "    rebuildFromRawStock(true);",
    '    if (showFeedback) showToast("อัปเดตล่าสุดแล้ว");',
    "    return true;",
    "  } catch(_) { return false; }",
    "}",
    "function startPollingFallback() {",
    "  if (pollTimer || isPaused || document.hidden) return;",
    '  setRtStatus("poll", "● อัปเดต 10 วิ");',
    "  pollTimer = setInterval(function() { if (!document.hidden && !isPaused) fetchStockOnce(false); }, 10000);",
    "}",
    "function startRealtime() {",
    "  stopRealtime();",
    '  if (isPaused) { setRtStatus("paused", "⏸ หยุดชั่วคราว"); return; }',
    '  if (!D.dbUrl || !D.videoId || !D.authToken) { setRtStatus("paused", "● ออฟไลน์"); return; }',
    '  if (typeof EventSource === "undefined") { startPollingFallback(); return; }',
    "  try {",
    '    const streamUrl = D.dbUrl + "/stock/" + encodeURIComponent(D.videoId) + ".json?auth=" + encodeURIComponent(D.authToken);',
    "    sse = new EventSource(streamUrl);",
    '    sse.addEventListener("open", function() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } setRtStatus("live", "● สดเรียลไทม์"); });',
    '    sse.addEventListener("put", function(ev) {',
    "      try { const p = JSON.parse(ev.data); applyRtdbEvent(false, p.path, p.data); rebuildFromRawStock(p.path !== '/'); } catch(_) {}",
    "    });",
    '    sse.addEventListener("patch", function(ev) {',
    "      try { const p = JSON.parse(ev.data); applyRtdbEvent(true, p.path, p.data); rebuildFromRawStock(true); } catch(_) {}",
    "    });",
    '    sse.addEventListener("auth_revoked", function() { stopRealtime(); window.location.href = "manowzab://reload"; });',
    '    sse.addEventListener("cancel", function() { stopRealtime(); startPollingFallback(); });',
    "    sse.onerror = function() { if (sse) { try { sse.close(); } catch(_) {} sse = null; } startPollingFallback(); };",
    "  } catch(_) { startPollingFallback(); }",
    "}",
    "function render() {",
    '  const rawQ = (byId("q").value || "").trim().toLowerCase();',
    '  byId("clearBtn").style.display = rawQ ? "inline-block" : "none";',
    '  const isHashNum = rawQ.length > 1 && rawQ.charAt(0) === "#" && isDigits(rawQ.slice(1));',
    '  const numQ = rawQ.charAt(0) === "#" ? rawQ.slice(1) : rawQ;',
    "  const isPureNum = isDigits(numQ);",
    "  const list = D.items.filter(function(it) {",
    '    if (currentTab === "vacant" && it.isSold) return false;',
    '    if (currentTab === "sold" && !it.isSold) return false;',
    '    if (currentTab === "queue" && it.queueCount <= 0) return false;',
    "    if (!rawQ) return true;",
    "    if (isHashNum) return String(it.id) === numQ;",
    "    if (isPureNum) return String(it.id) === numQ || String(it.price) === numQ || (it.details && it.details.toLowerCase().indexOf(numQ) >= 0);",
    '    const hay = ("#" + it.id + " " + it.id + " " + it.owner + " " + it.price + " " + it.details + " " + (it.visualTags || []).join(" ")).toLowerCase();',
    "    return hay.indexOf(rawQ) >= 0;",
    "  });",
    '  byId("resCount").textContent = "แสดง " + list.length + " รายการ";',
    '  if (list.length === 0) { byId("grid").innerHTML = ""; byId("emptyBox").style.display = "block"; return; }',
    '  byId("emptyBox").style.display = "none";',
    '  byId("grid").innerHTML = list.map(function(it) {',
    '    const imgHtml = it.imageUrl ? \'<img class="thumb" loading="lazy" src="\' + esc(it.imageUrl) + \'" onclick="openModal(\' + it.id + \')">\' : "";',
    '    const priceHtml = it.price > 0 ? \'<span class="price">฿\' + it.price + "</span>" : \'<span class="price" style="color:#64748b">-</span>\';',
    '    const stHtml = it.isSold ? \'<span class="status st-sold">✅ \' + esc(it.owner) + "</span>" : \'<span class="status st-vacant">🟢 ว่าง</span>\';',
    '    const qHtml = it.queueCount > 0 ? \'<span class="status st-q">คิว \' + it.queueCount + "</span>" : "";',
    '    const detHtml = it.details ? \'<div class="meta">\' + esc(it.details) + "</div>" : "";',
    '    const tagsHtml = (it.visualTags && it.visualTags.length) ? \'<div class="tags">\' + it.visualTags.slice(0, 3).map(function(t) { return \'<span class="tag">\' + esc(t) + "</span>"; }).join("") + "</div>" : "";',
    '    const chgCls = recentlyChanged[it.id] ? " changed" : "";',
    '    return \'<div class="card \' + (it.isSold ? "sold" : "vacant") + chgCls + \'">\' + imgHtml + \'<div class="card-body"><div class="card-top"><span class="num">#\' + it.id + "</span>" + priceHtml + "</div><div>" + stHtml + qHtml + "</div>" + detHtml + tagsHtml + "</div></div>";',
    '  }).join("");',
    "}",
    "window.openModal = function(id) {",
    "  const it = D.items.find(function(x) { return x.id === id; });",
    "  if (!it || !it.imageUrl) return;",
    '  byId("mImg").src = it.imageUrl;',
    '  byId("mCap").textContent = "#" + it.id + (it.price ? " • ฿" + it.price : "") + (it.details ? " • " + it.details : "") + (it.isSold ? " • " + it.owner : " • ว่าง");',
    '  byId("modal").classList.add("open");',
    "};",
    'byId("modal").addEventListener("click", function() { byId("modal").classList.remove("open"); });',
    'byId("q").addEventListener("input", render);',
    'byId("clearBtn").addEventListener("click", function() { byId("q").value = ""; render(); byId("q").focus(); });',
    'byId("rtPill").addEventListener("click", function() { isPaused = !isPaused; if (isPaused) { stopRealtime(); setRtStatus("paused", "⏸ หยุดชั่วคราว"); showToast("หยุดอัปเดตสดชั่วคราว"); } else { startRealtime(); fetchStockOnce(false); showToast("เปิดอัปเดตสดเรียลไทม์แล้ว"); } });',
    'byId("refreshBtn").addEventListener("click", async function() { const ok = await fetchStockOnce(true); if (!ok) window.location.href = "manowzab://reload"; });',
    'byId("updateBtn").addEventListener("click", function() { showToast("กำลังอัปเดตจาก GitHub..."); window.location.href = "manowzab://self-update"; });',
    'document.querySelectorAll(".tab").forEach(function(btn) {',
    '  btn.addEventListener("click", function() {',
    "    currentTab = btn.dataset.tab;",
    '    document.querySelectorAll(".tab").forEach(function(b) { b.classList.toggle("active", b === btn); });',
    "    render();",
    "  });",
    "});",
    'byId("copyVacantBtn").addEventListener("click", function() {',
    '  const vac = D.items.filter(function(x) { return !x.isSold; }).map(function(x) { return "#" + x.id + (x.price ? "(" + x.price + ")" : ""); });',
    '  if (!vac.length) { showToast("ไม่มีรายการว่างให้คัดลอก"); return; }',
    '  copyText("รายการว่าง ไลฟ์ " + D.liveDateLabel + " (" + vac.length + " ตัว): " + vac.join(", "), "คัดลอกเบอร์ว่าง " + vac.length + " ตัวแล้ว");',
    "});",
    'byId("openWebBtn").addEventListener("click", function() { if (D.appUrl) window.location.href = "manowzab://open-web"; });',
    'document.addEventListener("visibilitychange", function() { if (document.hidden) { stopRealtime(); } else if (!isPaused) { startRealtime(); fetchStockOnce(false); } });',
    'window.addEventListener("pagehide", stopRealtime);',
    "updateHeaderAndKpis();",
    "render();",
    "startRealtime();",
    "</script></body></html>",
  ].join("\n");
}

async function presentSearchApp(state, cfg, liveToken) {
  const wv = new WebView();
  wv.shouldAllowRequest = (req) => {
    const url = String(req?.url || "");
    if (url.startsWith("manowzab://copy?text=")) {
      try {
        const text = decodeURIComponent(url.slice("manowzab://copy?text=".length));
        if (typeof Pasteboard !== "undefined") Pasteboard.copyString(text);
      } catch (_) {}
      return false;
    }
    if (url.startsWith("manowzab://preview?size=")) {
      try {
        const sz = decodeURIComponent(url.slice("manowzab://preview?size=".length));
        if (typeof URLScheme !== "undefined" && typeof URLScheme.forRunningScript === "function" && typeof Safari !== "undefined") {
          Safari.open(URLScheme.forRunningScript() + "?action=preview&size=" + encodeURIComponent(sz));
        }
      } catch (_) {}
      return false;
    }
    if (url === "manowzab://reload") {
      try {
        if (typeof URLScheme !== "undefined" && typeof URLScheme.forRunningScript === "function" && typeof Safari !== "undefined") {
          Safari.open(URLScheme.forRunningScript() + "?action=search");
        }
      } catch (_) {}
      return false;
    }
    if (url === "manowzab://self-update") {
      selfUpdateFromGitHub(cfg)
        .then(function() {
          if (typeof URLScheme !== "undefined" && typeof URLScheme.forRunningScript === "function" && typeof Safari !== "undefined") {
            Safari.open(URLScheme.forRunningScript() + "?action=search");
          }
        })
        .catch(function(err) {
          if (typeof Alert !== "undefined") {
            const a = new Alert();
            a.title = "อัปเดตไม่สำเร็จ";
            a.message = String(err?.message || err);
            a.addCancelAction("ตกลง");
            a.presentAlert();
          }
        });
      return false;
    }
    if (url === "manowzab://open-web") {
      try {
        if (cfg?.APP_URL && typeof Safari !== "undefined") Safari.open(cfg.APP_URL);
      } catch (_) {}
      return false;
    }
    return true;
  };
  // ส่ง baseUrl = FIREBASE_DATABASE_URL เพื่อให้ EventSource / fetch ทำงานแบบ Same-Origin บน iOS WKWebView
  await wv.loadHTML(buildSearchHtml(state, cfg, liveToken), cfg?.FIREBASE_DATABASE_URL || "");
  await wv.present(false);
}

// ═══════════════════════════════════════════════════════════════
// 🚀 Main Entrypoint
// ═══════════════════════════════════════════════════════════════

async function main() {
  const cfg = await loadConfig();
  let state;
  let liveToken = "";

  try {
    const fetched = await fetchWithAutoRetry(cfg);
    state = fetched.state;
    liveToken = fetched.idToken || "";
    // แคชเฉพาะข้อมูลสรุป (ไม่เก็บ idToken ลงไฟล์แคช)
    const cacheCopy = Object.assign({}, state);
    delete cacheCopy.rawStock;
    saveSnapshotCache(cacheCopy);
  } catch (err) {
    const errMsg = formatErrorMessage(err);
    const cached = loadSnapshotCache();
    if (cached && cached.mode === "live") {
      state = Object.assign({}, cached, {
        mode: "stale",
        hasValues: true,
        isHostOnline: false,
        errorMessage: errMsg + " (ข้อมูลล่าสุด)",
      });
    } else {
      state = {
        mode: "error",
        hasValues: false,
        liveDateLabel: "",
        sessionTitle: "",
        videoId: "",
        isLiveActive: false,
        isHostOnline: false,
        totalSales: 0,
        soldCount: 0,
        vacantCount: 0,
        vacantIds: [],
        queueCount: 0,
        stockSize: FALLBACK_STOCK_SIZE,
        deliveryCustomersCount: 0,
        rawStock: {},
        items: [],
        updatedAt: new Date().toISOString(),
        errorMessage: errMsg,
      };
    }
  }

  const inWidget = typeof config !== "undefined" && config.runsInWidget;
  const qp = typeof args !== "undefined" && args?.queryParameters ? args.queryParameters : {};
  const action = qp.action ? String(qp.action).trim().toLowerCase() : "";
  const paramSize = qp.size
    ? String(qp.size).trim()
    : (typeof args !== "undefined" && typeof args.widgetParameter === "string" ? args.widgetParameter.trim() : "");

  if (inWidget) {
    const family = resolveWidgetFamily(paramSize || (typeof config !== "undefined" ? config.widgetFamily : ""));
    Script.setWidget(buildWidget(state, cfg, family));
    // เช็กอัปเดตเงียบๆ หลังวาด Widget เสร็จแล้ว (ครบ 1 ชม.ถึงยิง GitHub 1 ครั้ง)
    await maybeAutoUpdateHourly(cfg);
  } else if (action === "preview") {
    const family = resolveWidgetFamily(paramSize || "medium");
    const widget = buildWidget(state, cfg, family);
    await presentWidgetForSize(widget, family);
    await maybeAutoUpdateHourly(cfg);
  } else if (typeof WebView !== "undefined") {
    // เช็กอัปเดตเบื้องหลังแบบไม่บล็อกการเปิดหน้าค้นหา
    maybeAutoUpdateHourly(cfg);
    await presentSearchApp(state, cfg, liveToken);
  } else {
    const family = resolveWidgetFamily(paramSize || "medium");
    await presentWidgetForSize(buildWidget(state, cfg, family), family);
    await maybeAutoUpdateHourly(cfg);
  }
  Script.complete();
}

if (typeof ListWidget !== "undefined" && typeof Script !== "undefined") {
  main().catch((err) => {
    try {
      const family = resolveWidgetFamily();
      const fb = buildWidget(
        {
          mode: "error",
          hasValues: false,
          vacantIds: [],
          updatedAt: new Date().toISOString(),
          errorMessage: formatErrorMessage(err),
        },
        DEFAULT_CONFIG,
        family
      );
      if (typeof config !== "undefined" && config.runsInWidget) Script.setWidget(fb);
      else presentWidgetForSize(fb, family);
    } finally {
      Script.complete();
    }
  });
}
