import { describe, it, expect, beforeEach, vi } from "vitest";
import { createSSRApp, h, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { createPinia } from "pinia";

if (typeof window === "undefined") {
  global.window = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    location: { href: "https://peng24.github.io/manowzab-v4/photos/?v=in0SvwUf_aY", search: "?v=in0SvwUf_aY", hash: "" },
    history: { replaceState: vi.fn() },
  };
}
if (typeof document === "undefined") {
  global.document = { body: { offsetWidth: 1280 } };
}
if (typeof localStorage === "undefined" || !localStorage.getItem) {
  const store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  };
}

vi.mock("firebase/auth", () => ({
  browserLocalPersistence: {},
  onAuthStateChanged: vi.fn((_auth, cb) => {
    cb({ uid: "admin-uid", email: "admin@test.com", isAnonymous: false });
    return vi.fn();
  }),
  setPersistence: vi.fn().mockResolvedValue(true),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn().mockResolvedValue(true),
}));

vi.mock("firebase/database", () => ({
  ref: vi.fn((_db, p) => p),
  onValue: vi.fn((path, cb) => {
    if (String(path).startsWith("admin_users/")) {
      cb({ val: () => true });
    } else if (path === "system/activeVideo") {
      cb({ val: () => "in0SvwUf_aY" });
    } else if (String(path).startsWith("stock/")) {
      const sparse = [];
      sparse[1] = { imageUrl: "https://pub-r2.dev/1.webp", price: 50, details: "อก 48", owner: "พี่กวาง" };
      sparse[2] = { imageUrl: "https://pub-r2.dev/2.webp", price: 80, details: "อก 52" };
      cb({ val: () => sparse });
    } else if (String(path).endsWith("/stockSize")) {
      cb({ val: () => 50 });
    } else {
      cb({ val: () => null });
    }
    return vi.fn();
  }),
  get: vi.fn().mockResolvedValue({ exists: () => false, val: () => null }),
  set: vi.fn().mockResolvedValue(true),
  update: vi.fn().mockResolvedValue(true),
  remove: vi.fn().mockResolvedValue(true),
}));

vi.mock("../composables/useFirebase", () => ({
  db: {},
  auth: { currentUser: { uid: "admin-uid", email: "admin@test.com" } },
}));

vi.mock("sweetalert2", () => ({
  default: {
    fire: vi.fn().mockResolvedValue({ isConfirmed: false }),
    isVisible: vi.fn(() => false),
    close: vi.fn(),
  },
}));

import ProductPhotoGallery from "../components/ProductPhotoGallery.vue";
import PhotoGalleryPage from "../pages/PhotoGalleryPage.vue";

describe("ProductPhotoGallery & PhotoGalleryPage SSR mount regression", () => {
  let pinia;

  beforeEach(() => {
    pinia = createPinia();
  });

  it("renders ProductPhotoGallery cleanly with a Firebase RTDB true sparse array (empty holes)", async () => {
    const trueSparseStock = [];
    trueSparseStock[1] = {
      imageUrl: "https://pub-r2.dev/in0SvwUf_aY/1.webp",
      price: 50,
      details: "อก 52 ยาว 27",
      owner: "มะระ",
    };
    trueSparseStock[3] = {
      imageUrl: "https://pub-r2.dev/in0SvwUf_aY/3.webp",
      price: 60,
      details: "อก 52",
      owner: "คำจันทร์",
    };
    expect(0 in trueSparseStock).toBe(false);
    expect(2 in trueSparseStock).toBe(false);

    // Wrap in Vue reactive ref (exact runtime behavior of stockSnapshot = ref({}); stockSnapshot.value = snap.val())
    const stockSnapshotRef = ref(trueSparseStock);

    const app = createSSRApp({
      render: () =>
        h(ProductPhotoGallery, {
          videoId: "in0SvwUf_aY",
          itemsMap: stockSnapshotRef.value,
          stockSize: 5,
          sessionTitle: "ไลฟ์สด 4 ธันวาคม 69",
          sessionDateLabel: "4 ธ.ค. 69",
        }),
    });
    app.use(pinia);

    let caughtError = null;
    app.config.errorHandler = (err) => {
      caughtError = err;
    };

    const html = await renderToString(app);
    expect(caughtError).toBeNull();
    expect(html).toContain("#1");
    expect(html).toContain("฿50");
    expect(html).toContain("มะระ");
    expect(html).toContain("รูปซ้ำ");
  });

  it("renders PhotoGalleryPage cleanly without authStore.initAuthListener TypeError", async () => {
    const app = createSSRApp(PhotoGalleryPage);
    app.use(pinia);

    let caughtError = null;
    app.config.errorHandler = (err) => {
      caughtError = err;
    };

    const html = await renderToString(app);
    expect(caughtError).toBeNull();
    expect(html).toContain("รวมรูปสินค้า");
    expect(html).toContain("เลือกรอบไลฟ์");
  });
});
