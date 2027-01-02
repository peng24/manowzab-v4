import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SCRIPT_PATH = path.resolve(process.cwd(), "scripts/manowzab-ios-widget.js");
const UPDATER_PATH = path.resolve(process.cwd(), "scripts/manowzab-ios-updater.js");
const SCRIPT_SOURCE = fs.readFileSync(SCRIPT_PATH, "utf8");
const UPDATER_SOURCE = fs.readFileSync(UPDATER_PATH, "utf8");

function createScriptableSandbox({
  httpHandler,
  keychainInit = {},
  runsInWidget = false,
  widgetFamily = "medium",
  queryParameters = {},
  widgetParameter = "",
} = {}) {
  const keychainStore = new Map(Object.entries(keychainInit));
  const files = new Map();
  const presented = [];
  const setWidgets = [];
  const webViews = [];
  const copiedStrings = [];
  const openedUrls = [];
  let completed = false;

  class Color {
    constructor(hex, alpha = 1) {
      this.hex = hex;
      this.alpha = alpha;
    }
  }
  class Point {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
  }
  class Size {
    constructor(width, height) {
      this.width = width;
      this.height = height;
    }
  }
  class LinearGradient {
    constructor() {
      this.colors = [];
      this.locations = [];
    }
  }
  const Font = {
    boldSystemFont: (n) => ({ family: "bold", size: n }),
    semiboldSystemFont: (n) => ({ family: "semibold", size: n }),
    mediumSystemFont: (n) => ({ family: "medium", size: n }),
    regularSystemFont: (n) => ({ family: "regular", size: n }),
    boldRoundedSystemFont: (n) => ({ family: "boldRounded", size: n }),
  };

  function makeContainer(kind) {
    const node = {
      kind,
      children: [],
      layout: "horizontal",
      addStack() {
        const s = makeContainer("stack");
        node.children.push(s);
        return s;
      },
      addText(text) {
        const t = { kind: "text", text: String(text), centerAlignText() {} };
        node.children.push(t);
        return t;
      },
      addSpacer(len) {
        node.children.push({ kind: "spacer", len });
      },
      layoutHorizontally() {
        node.layout = "horizontal";
      },
      layoutVertically() {
        node.layout = "vertical";
      },
      centerAlignContent() {},
      setPadding(t, l, b, r) {
        node.padding = [t, l, b, r];
      },
      async presentSmall() {
        presented.push({ size: "small", node });
      },
      async presentMedium() {
        presented.push({ size: "medium", node });
      },
      async presentLarge() {
        presented.push({ size: "large", node });
      },
      async presentExtraLarge() {
        presented.push({ size: "extraLarge", node });
      },
      async presentAccessoryRectangular() {
        presented.push({ size: "accessoryRectangular", node });
      },
      async presentAccessoryCircular() {
        presented.push({ size: "accessoryCircular", node });
      },
      async presentAccessoryInline() {
        presented.push({ size: "accessoryInline", node });
      },
    };
    return node;
  }

  class ListWidget {
    constructor() {
      return makeContainer("widget");
    }
  }

  class WebView {
    constructor() {
      this.html = "";
      this.baseUrl = "";
      this.presented = false;
      this.shouldAllowRequest = null;
      webViews.push(this);
    }
    async loadHTML(html, baseUrl = "") {
      this.html = html;
      this.baseUrl = baseUrl;
    }
    async present() {
      this.presented = true;
    }
  }

  const requests = [];
  class Request {
    constructor(url) {
      this.url = url;
      this.method = "GET";
      this.headers = {};
      this.body = undefined;
      this.timeoutInterval = 10;
      this.response = { statusCode: 200 };
    }
    async loadString() {
      requests.push({ url: this.url, method: this.method, body: this.body });
      if (!httpHandler) {
        throw new Error(`Unexpected network call: ${this.url}`);
      }
      const res = await httpHandler(this);
      this.response = { statusCode: res.status ?? 200 };
      return JSON.stringify(res.body);
    }
  }

  const Keychain = {
    contains: (k) => keychainStore.has(k),
    get: (k) => keychainStore.get(k),
    set: (k, v) => keychainStore.set(k, String(v)),
    remove: (k) => keychainStore.delete(k),
  };

  const makeFm = () => ({
    documentsDirectory: () => "/docs",
    cacheDirectory: () => "/cache",
    joinPath: (a, b) => `${a}/${b}`,
    fileExists: (p) => files.has(p),
    readString: (p) => files.get(p),
    writeString: (p, v) => files.set(p, String(v)),
    isFileStoredIniCloud: () => false,
    isFileDownloaded: () => true,
  });

  const FileManager = {
    local: makeFm,
    iCloud: makeFm,
  };

  const sandbox = {
    console,
    Date,
    Math,
    Number,
    String,
    Object,
    Array,
    JSON,
    Error,
    Promise,
    encodeURIComponent,
    decodeURIComponent,
    Color,
    Point,
    Size,
    LinearGradient,
    Font,
    ListWidget,
    WebView,
    Request,
    Keychain,
    FileManager,
    URLScheme: { forRunningScript: () => "scriptable:///run/Manowzab" },
    Pasteboard: { copyString: (s) => copiedStrings.push(String(s)) },
    Safari: { open: (u) => openedUrls.push(String(u)) },
    module: { filename: "/docs/Manowzab.js" },
    args: { queryParameters, widgetParameter },
    config: { runsInWidget, widgetFamily },
    Script: {
      setWidget: (w) => setWidgets.push(w),
      complete: () => {
        completed = true;
      },
    },
  };

  const evalSandbox = { ...sandbox, Script: undefined };
  const helperExporter = `
    globalThis.__exported = {
      DEFAULT_CONFIG,
      loadConfig,
      isValidWidgetSource,
      maybeAutoUpdateHourly,
      buildStockInventory,
      resolveWidgetFamily,
      formatThaiLiveDate,
      formatVacantPreview,
      isConfigIncomplete,
      formatErrorMessage,
      fetchLiveDashboardData,
      buildWidget,
      buildSearchHtml,
      main,
    };
  `;
  vm.runInNewContext(`${SCRIPT_SOURCE}\n${helperExporter}`, evalSandbox);
  evalSandbox.Script = sandbox.Script;

  return {
    api: evalSandbox.__exported,
    requests,
    files,
    setWidgets,
    presented,
    webViews,
    copiedStrings,
    openedUrls,
    isCompleted: () => completed,
  };
}

function collectTexts(node, out = []) {
  if (!node) return out;
  if (node.kind === "text") out.push(node.text);
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectTexts(child, out);
  }
  return out;
}

describe("manowzab-ios-widget.js (Multi-Size Real Data Widget + Vacant Search)", () => {
  it("contains zero secrets, zero Demo mode, zero $ signs, and zero backticks across widget & updater", () => {
    const { api } = createScriptableSandbox();
    for (const src of [SCRIPT_SOURCE, UPDATER_SOURCE]) {
      expect(src).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
      expect(src).not.toContain("$");
      expect(src).not.toContain("`");
    }
    expect(SCRIPT_SOURCE).not.toContain("buildDemoData");
    expect(SCRIPT_SOURCE).not.toContain("FORCE_DEMO_MODE");
    expect(api.isConfigIncomplete(api.DEFAULT_CONFIG)).toBe(true);
    expect(api.isValidWidgetSource(SCRIPT_SOURCE)).toBe(true);
    expect(api.isValidWidgetSource("<html>404 Not Found</html>")).toBe(false);
  });

  it("loads secrets from manowzab-widget.config.json cleanly via loadConfig()", async () => {
    const { api, files } = createScriptableSandbox();
    files.set(
      "/docs/manowzab-widget.config.json",
      JSON.stringify({
        FIREBASE_API_KEY: "from-json-key",
        ADMIN_EMAIL: "admin@manowzab.shop",
        ADMIN_PASSWORD: "secret-from-json",
      })
    );
    const loaded = await api.loadConfig();
    expect(loaded.FIREBASE_API_KEY).toBe("from-json-key");
    expect(loaded.ADMIN_EMAIL).toBe("admin@manowzab.shop");
    expect(loaded.ADMIN_PASSWORD).toBe("secret-from-json");
    expect(api.isConfigIncomplete(loaded)).toBe(false);
  });

  it("renders all 7 Scriptable widget families cleanly (Small, Medium, Large, XL, Lock Screen)", () => {
    const { api } = createScriptableSandbox();
    const state = {
      mode: "live",
      hasValues: true,
      videoId: "vidLive",
      sessionTitle: "ไลฟ์แฟชั่นรอบค่ำ",
      liveDateLabel: "2 ม.ค. 70",
      isLiveActive: true,
      isHostOnline: true,
      totalSales: 12450,
      soldCount: 38,
      vacantCount: 3,
      vacantIds: [4, 11, 18],
      queueCount: 5,
      stockSize: 41,
      deliveryCustomersCount: 24,
      items: [
        { id: 4, isSold: false, price: 80, details: "อก 44" },
        { id: 11, isSold: false, price: 60, details: "อก 40" },
        { id: 18, isSold: false, price: 100, details: "อก 48" },
      ],
      updatedAt: new Date(2027, 0, 2, 13, 15).toISOString(),
      errorMessage: "",
    };

    const families = [
      "small",
      "medium",
      "large",
      "extraLarge",
      "accessoryRectangular",
      "accessoryInline",
      "accessoryCircular",
    ];

    for (const fam of families) {
      const w = api.buildWidget(state, api.DEFAULT_CONFIG, fam);
      const texts = collectTexts(w);
      expect(texts.length).toBeGreaterThan(0);
      expect(w.url).toBe("scriptable:///run/Manowzab?action=search");
      if (fam === "large" || fam === "extraLarge") {
        expect(texts).toContain("#4");
        expect(texts).toContain("฿80");
        expect(texts).toContain("อก 44");
      }
      if (fam === "extraLarge") {
        expect(texts).toContain("ลูกค้าจัดส่ง");
        expect(texts).toContain("24 คน");
      }
      if (fam === "accessoryInline") {
        expect(texts[0]).toContain("฿12,450");
        expect(texts[0]).toContain("ว่าง 3");
      }
      if (fam === "accessoryCircular") {
        expect(texts).toContain("3");
      }
    }
  });

  it("supports ?action=preview&size=large in-app and config.widgetFamily on Home Screen", async () => {
    const mockHttp = (req) => {
      if (req.url.includes("accounts:signInWithPassword")) {
        return { status: 200, body: { idToken: "id-1", refreshToken: "ref-1", expiresIn: "3600" } };
      }
      if (req.url.includes("system/activeVideo.json")) return { status: 200, body: "vid1" };
      if (req.url.includes("system/isLiveFinished.json")) return { status: 200, body: false };
      if (req.url.includes("history.json")) {
        return { status: 200, body: { vid1: { title: "ไลฟ์ค่ำ", timestamp: new Date(2027, 0, 2, 19, 0).getTime() } } };
      }
      if (req.url.includes("stock/vid1.json")) {
        return { status: 200, body: { 1: { owner: "พี่แอน", price: 100 }, 2: { price: 80, details: "อก 44" } } };
      }
      if (req.url.includes("settings/vid1/stockSize.json")) return { status: 200, body: 3 };
      return { status: 200, body: null };
    };

    // 1) In-app preview of Large size
    const previewRun = createScriptableSandbox({
      runsInWidget: false,
      queryParameters: { action: "preview", size: "large" },
      httpHandler: mockHttp,
    });
    previewRun.api.DEFAULT_CONFIG.FIREBASE_API_KEY = "test-key";
    previewRun.api.DEFAULT_CONFIG.ADMIN_EMAIL = "admin@manowzab.shop";
    previewRun.api.DEFAULT_CONFIG.ADMIN_PASSWORD = "secret";
    await previewRun.api.main();
    expect(previewRun.presented).toHaveLength(1);
    expect(previewRun.presented[0].size).toBe("large");
    // Ensure history.json does NOT depend on undeployed .indexOn: "timestamp"
    const histReq = previewRun.requests.find((r) => r.url.includes("history.json"));
    expect(histReq).toBeTruthy();
    expect(histReq.url).not.toContain("orderBy=");

    // 2) Home screen Small widget auto-detected via config.widgetFamily
    const smallRun = createScriptableSandbox({
      runsInWidget: true,
      widgetFamily: "small",
      httpHandler: mockHttp,
    });
    smallRun.api.DEFAULT_CONFIG.FIREBASE_API_KEY = "test-key";
    smallRun.api.DEFAULT_CONFIG.ADMIN_EMAIL = "admin@manowzab.shop";
    smallRun.api.DEFAULT_CONFIG.ADMIN_PASSWORD = "secret";
    await smallRun.api.main();
    expect(smallRun.setWidgets).toHaveLength(1);
    const smallTexts = collectTexts(smallRun.setWidgets[0]);
    expect(smallTexts).toContain("฿100");
    expect(smallTexts).toContain("2 ตัว");
  });

  it("opens Search WebView with valid JS, same-origin baseUrl, SSE realtime, clipboard copy, and never caches idToken", async () => {
    const { api, files, webViews, copiedStrings, openedUrls, isCompleted } = createScriptableSandbox({
      runsInWidget: false,
      httpHandler(req) {
        if (req.url.includes("accounts:signInWithPassword")) {
          return { status: 200, body: { idToken: "id-secret-tok-1", refreshToken: "ref-1", expiresIn: "3600" } };
        }
        if (req.url.includes("system/activeVideo.json")) return { status: 200, body: "vid1" };
        if (req.url.includes("system/isLiveFinished.json")) return { status: 200, body: false };
        if (req.url.includes("history.json")) {
          return { status: 200, body: { vid1: { title: "ไลฟ์ค่ำ", timestamp: new Date(2027, 0, 2, 19, 0).getTime() } } };
        }
        if (req.url.includes("stock/vid1.json")) {
          return { status: 200, body: { 1: { owner: "พี่แอน", price: 100 }, 2: { price: 80, details: "อก 44" } } };
        }
        if (req.url.includes("settings/vid1/stockSize.json")) return { status: 200, body: 3 };
        return { status: 200, body: null };
      },
    });

    api.DEFAULT_CONFIG.FIREBASE_API_KEY = "test-key";
    api.DEFAULT_CONFIG.ADMIN_EMAIL = "admin@manowzab.shop";
    api.DEFAULT_CONFIG.ADMIN_PASSWORD = "secret";

    await api.main();
    expect(isCompleted()).toBe(true);
    expect(webViews).toHaveLength(1);
    expect(webViews[0].baseUrl).toBe(api.DEFAULT_CONFIG.FIREBASE_DATABASE_URL);

    // Ensure idToken is NEVER written to local snapshot cache
    const cachedFile = files.get("/cache/manowzab_v4_widget_live_cache_v3.json") || "";
    expect(cachedFile).not.toContain("id-secret-tok-1");

    const scriptMatch = webViews[0].html.match(/<script>([\s\S]*?)<\/script>/);
    expect(scriptMatch).toBeTruthy();
    expect(() => new vm.Script(scriptMatch[1])).not.toThrow();
    expect(scriptMatch[1]).toContain("EventSource");
    expect(scriptMatch[1]).toContain("visibilitychange");

    expect(webViews[0].shouldAllowRequest({ url: "manowzab://copy?text=" + encodeURIComponent("ว่าง #2") })).toBe(false);
    expect(copiedStrings).toEqual(["ว่าง #2"]);

    expect(webViews[0].shouldAllowRequest({ url: "manowzab://preview?size=large" })).toBe(false);
    expect(webViews[0].shouldAllowRequest({ url: "manowzab://reload" })).toBe(false);
    expect(openedUrls).toEqual([
      "scriptable:///run/Manowzab?action=preview&size=large",
      "scriptable:///run/Manowzab?action=search",
    ]);
  });

  it("auto-updates at most once per hour, skips within 1h, and rejects invalid remote payloads safely", async () => {
    const newerScript = SCRIPT_SOURCE.replace('const WIDGET_VERSION = "2.3.0";', 'const WIDGET_VERSION = "2.3.1";');
    let rawCalls = 0;
    const files2 = new Map([["/docs/Manowzab.js", SCRIPT_SOURCE]]);
    let mode = "valid";
    class PlainTextRequest {
      constructor(u) { this.url = u; this.response = { statusCode: 200 }; }
      async loadString() {
        rawCalls++;
        if (mode === "offline") throw new Error("Network offline");
        if (mode === "bad") { this.response = { statusCode: 404 }; return "<html>404</html>"; }
        this.response = { statusCode: 200 };
        return newerScript;
      }
    }
    const fm2 = {
      documentsDirectory: () => "/docs",
      cacheDirectory: () => "/cache",
      joinPath: (a, b) => `${a}/${b}`,
      fileExists: (p) => files2.has(p),
      readString: (p) => files2.get(p),
      writeString: (p, v) => files2.set(p, String(v)),
    };
    const sb2 = {
      console, Date, Math, Number, String, Object, Array, JSON, Error, Promise,
      encodeURIComponent, decodeURIComponent,
      Request: PlainTextRequest,
      FileManager: { local: () => fm2, iCloud: () => fm2 },
      module: { filename: "/docs/Manowzab.js" },
    };
    vm.runInNewContext(`${SCRIPT_SOURCE}\nglobalThis.__u = { maybeAutoUpdateHourly, DEFAULT_CONFIG };`, sb2);

    // 1) First run (> 1h since never checked): downloads and updates to 2.3.1
    const r1 = await sb2.__u.maybeAutoUpdateHourly(sb2.__u.DEFAULT_CONFIG);
    expect(r1).toEqual({ checked: true, updated: true, version: "2.3.1" });
    expect(rawCalls).toBe(1);
    expect(files2.get("/docs/Manowzab.js")).toContain('const WIDGET_VERSION = "2.3.1"');

    // 2) Immediate second run (< 1h): skips network call completely
    const r2 = await sb2.__u.maybeAutoUpdateHourly(sb2.__u.DEFAULT_CONFIG);
    expect(r2).toEqual({ checked: false, updated: false });
    expect(rawCalls).toBe(1);

    // 3) Simulate 61 minutes elapsed + invalid 404 HTML response: must NOT overwrite existing script
    files2.set("/cache/manowzab_v4_widget_update_meta.json", JSON.stringify({ lastCheckedAt: Date.now() - 61 * 60 * 1000 }));
    mode = "bad";
    const r3 = await sb2.__u.maybeAutoUpdateHourly(sb2.__u.DEFAULT_CONFIG);
    expect(r3).toEqual({ checked: true, updated: false });
    expect(files2.get("/docs/Manowzab.js")).toContain('const WIDGET_VERSION = "2.3.1"');

    // 4) Simulate 61 minutes elapsed + offline network error: fails silently
    files2.set("/cache/manowzab_v4_widget_update_meta.json", JSON.stringify({ lastCheckedAt: Date.now() - 61 * 60 * 1000 }));
    mode = "offline";
    const r4 = await sb2.__u.maybeAutoUpdateHourly(sb2.__u.DEFAULT_CONFIG);
    expect(r4).toEqual({ checked: true, updated: false });
  });
});
