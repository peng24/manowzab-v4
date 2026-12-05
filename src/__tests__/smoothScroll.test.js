import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ref } from "vue";
import fs from "fs";
import path from "path";

// Mock minimal DOM for Node test runner
function createMockElement(tag = "div") {
  return {
    tagName: tag.toUpperCase(),
    className: "",
    parentNode: null,
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    scrollTo: vi.fn(),
    scrollIntoView: vi.fn(),
    hasAttribute: vi.fn().mockReturnValue(false),
    getAttribute: vi.fn().mockReturnValue(null),
    setAttribute: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    clientHeight: 600,
    scrollHeight: 1200,
    clientWidth: 800,
    scrollWidth: 800
  };
}

global.window = {
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  matchMedia: vi.fn().mockReturnValue({ matches: false }),
  innerWidth: 1024,
  innerHeight: 768
};

global.document = {
  createElement: vi.fn(createMockElement),
  documentElement: createMockElement("html"),
  body: createMockElement("body")
};

global.HTMLElement = class {};
global.ResizeObserver = class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
};
global.MutationObserver = class {
  observe = vi.fn();
  disconnect = vi.fn();
};

// Mock Lenis class
const eventListeners = new Map();
const mockLenisInstance = {
  resize: vi.fn(),
  scrollTo: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  destroy: vi.fn(),
  raf: vi.fn(),
  on: vi.fn((event, cb) => {
    if (!eventListeners.has(event)) eventListeners.set(event, new Set());
    eventListeners.get(event).add(cb);
    return () => eventListeners.get(event)?.delete(cb);
  }),
  off: vi.fn((event, cb) => {
    eventListeners.get(event)?.delete(cb);
  })
};

vi.mock("lenis", () => {
  return {
    default: vi.fn().mockImplementation(function (options) {
      this.options = options;
      this.time = 0;
      this.isStopped = false;
      this.isScrolling = false;
      this.animate = { isRunning: false };
      this.resize = mockLenisInstance.resize;
      this.scrollTo = mockLenisInstance.scrollTo;
      this.start = mockLenisInstance.start;
      this.stop = mockLenisInstance.stop;
      this.destroy = mockLenisInstance.destroy;
      this.raf = mockLenisInstance.raf;
      this.on = mockLenisInstance.on;
      this.off = mockLenisInstance.off;
    })
  };
});

// Import composable after DOM mocks
import { useSmoothScroll, vSmoothScroll } from "../composables/useSmoothScroll";

describe("useSmoothScroll Composable", () => {
  let mockEl;

  beforeEach(() => {
    vi.clearAllMocks();
    eventListeners.clear();
    mockEl = createMockElement("div");
    mockEl.className = "test-scroll-container";
  });

  afterEach(() => {
    delete global.requestAnimationFrame;
    delete global.cancelAnimationFrame;
  });

  it("initializes Lenis with wrapper, content, and autoRaf disabled by default (on-demand rAF)", () => {
    const elRef = ref(mockEl);
    const { lenis } = useSmoothScroll(elRef, { duration: 0.8 });

    expect(lenis.value).toBeDefined();
    expect(lenis.value.options.wrapper).toStrictEqual(mockEl);
    expect(lenis.value.options.content).toStrictEqual(mockEl);
    expect(lenis.value.options.duration).toBe(0.8);
    expect(lenis.value.options.autoRaf).toBe(false);
    expect(lenis.value.options.smoothWheel).toBe(true);
  });

  it("runs rAF strictly on-demand, resets stale time on wake, and stops cleanly when idle", () => {
    let nextId = 1;
    const queued = new Map();
    global.requestAnimationFrame = vi.fn((cb) => {
      const id = nextId++;
      queued.set(id, cb);
      return id;
    });
    global.cancelAnimationFrame = vi.fn((id) => {
      queued.delete(id);
    });

    const elRef = ref(mockEl);
    const scroll = useSmoothScroll(elRef);

    // Idle after mount: zero rAF frames scheduled
    expect(global.requestAnimationFrame).not.toHaveBeenCalled();

    // Simulate stale timestamp from an earlier scroll before waking via virtual-scroll
    scroll.lenis.value.time = 50000;
    scroll.lenis.value.animate.isRunning = true;
    scroll.lenis.value.isScrolling = "smooth";
    for (const cb of eventListeners.get("virtual-scroll") || []) cb();
    expect(global.requestAnimationFrame).toHaveBeenCalledTimes(1);

    // Frame 1: resets stale time to 0 before calling lenis.raf(now), continues while active
    const [firstId, firstTick] = queued.entries().next().value;
    queued.delete(firstId);
    mockLenisInstance.raf.mockImplementationOnce(function (now) {
      expect(this.time).toBe(0);
      this.time = now;
    });
    firstTick(60000);
    expect(mockLenisInstance.raf).toHaveBeenCalledWith(60000);
    expect(global.requestAnimationFrame).toHaveBeenCalledTimes(2);

    // Frame 2: scroll finishes -> does NOT schedule another rAF
    const [secondId, secondTick] = queued.entries().next().value;
    queued.delete(secondId);
    mockLenisInstance.raf.mockImplementationOnce(function () {
      this.animate.isRunning = false;
      this.isScrolling = false;
    });
    secondTick(60006);
    expect(global.requestAnimationFrame).toHaveBeenCalledTimes(2);
    expect(queued.size).toBe(0);

    // stop() cancels any pending rAF immediately
    scroll.scrollTo(200);
    expect(queued.size).toBe(1);
    scroll.stop();
    expect(global.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(queued.size).toBe(0);

    scroll.destroy();
    expect((eventListeners.get("virtual-scroll") || new Set()).size).toBe(0);
  });

  it("delegates scrollTo to Lenis instance", () => {
    const elRef = ref(mockEl);
    const { scrollTo } = useSmoothScroll(elRef);

    const targetEl = createMockElement("div");
    scrollTo(targetEl, { offset: -50, duration: 1 });

    expect(mockLenisInstance.scrollTo).toHaveBeenCalledWith(targetEl, { offset: -50, duration: 1 });
  });

  it("delegates resize, start, stop, and destroy methods", () => {
    const elRef = ref(mockEl);
    const scroll = useSmoothScroll(elRef);

    scroll.resize();
    expect(mockLenisInstance.resize).toHaveBeenCalled();

    scroll.start();
    expect(mockLenisInstance.start).toHaveBeenCalled();

    scroll.stop();
    expect(mockLenisInstance.stop).toHaveBeenCalled();

    scroll.destroy();
    expect(mockLenisInstance.destroy).toHaveBeenCalled();
    expect(scroll.lenis.value).toBeNull();
  });

  it("falls back gracefully when Lenis is not available", () => {
    const elRef = ref(null);
    const { scrollTo } = useSmoothScroll(elRef);

    const fallbackEl = createMockElement("div");
    expect(() => scrollTo(fallbackEl)).not.toThrow();
  });
});

describe("vSmoothScroll Directive", () => {
  let el;

  beforeEach(() => {
    vi.clearAllMocks();
    el = createMockElement("div");
  });

  it("attaches Lenis on mounted and cleans up on unmounted", () => {
    vSmoothScroll.mounted(el, { value: { duration: 1.2 } });
    expect(el.__lenis__).toBeDefined();

    vSmoothScroll.unmounted(el);
    expect(mockLenisInstance.destroy).toHaveBeenCalled();
    expect(el.__lenis__).toBeUndefined();
  });
});

describe("Lenis Integration & Guard Invariants", () => {
  it("ensures ChatPanel.vue protects #chat-viewport with data-lenis-prevent", () => {
    const chatPanelPath = path.resolve(__dirname, "../components/ChatPanel.vue");
    const content = fs.readFileSync(chatPanelPath, "utf-8");

    expect(content).toContain('id="chat-viewport"');
    expect(content).toContain("data-lenis-prevent");
  });

  it("ensures ShippingManager.vue protects .sm-table-wrap with data-lenis-prevent", () => {
    const smPath = path.resolve(__dirname, "../components/ShippingManager.vue");
    const content = fs.readFileSync(smPath, "utf-8");

    expect(content).toContain('class="sm-table-wrap" data-lenis-prevent');
  });

  it("ensures src/assets/style.css protects 100dvh layout against html.lenis height:auto", () => {
    const stylePath = path.resolve(__dirname, "../assets/style.css");
    const content = fs.readFileSync(stylePath, "utf-8");

    expect(content).toContain("html.lenis");
    expect(content).toContain("html.lenis body");
    expect(content).toContain("height: 100dvh;");
  });

  it("ensures StockGrid.vue connects useSmoothScroll to gridContainer", () => {
    const stockGridPath = path.resolve(__dirname, "../components/StockGrid.vue");
    const content = fs.readFileSync(stockGridPath, "utf-8");

    expect(content).toContain("useSmoothScroll");
    expect(content).toContain("useSmoothScroll(gridContainer)");
  });
});
