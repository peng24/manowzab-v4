import { fileURLToPath, URL } from "node:url";
import { resolve } from "node:path";
import fs from "node:fs";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";
import { spawn } from "node:child_process";
import { changelog } from "./src/data/changelog.js";
import { extractChangelogHeadline } from "./src/utils/pwaUpdateUtils.js";

function buildVersionMetaPayload() {
  const pkg = JSON.parse(
    fs.readFileSync(resolve(__dirname, "package.json"), "utf8"),
  );
  const latest = Array.isArray(changelog) ? changelog[0] : null;
  const summary = extractChangelogHeadline(latest, 110);
  return {
    version: pkg.version,
    date: latest?.date || new Date().toISOString().slice(0, 10),
    summary,
    builtAt: new Date().toISOString(),
  };
}

// Emit lightweight version.json (uncached by Workbox) so clients can show exact target version & release headline
function versionMetaPlugin() {
  return {
    name: "manowzab-version-meta",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || "").split("?")[0];
        if (cleanUrl === "/version.json" || cleanUrl.endsWith("/version.json")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(buildVersionMetaPayload(), null, 2));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify(buildVersionMetaPayload(), null, 2),
      });
    },
  };
}

// Keep active Python transcriber process reference
let pythonProcess = null;

// Custom Vite plugin to launch local transcriber script via Web HTTP API
function transcriberPlugin() {
  return {
    name: "transcriber-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/api/transcriber/start") {
          res.setHeader("Content-Type", "application/json");
          if (pythonProcess) {
            res.end(JSON.stringify({ status: "running", message: "ตัวถอดเสียง Python กำลังทำงานอยู่ก่อนแล้ว" }));
            return;
          }

          // Spawn python script in background
          pythonProcess = spawn("python", ["yt_transcriber.py"], {
            stdio: "inherit",
            shell: true,
          });

          pythonProcess.on("close", (code) => {
            console.log(`[Vite Server] Python transcriber process exited with code ${code}`);
            pythonProcess = null;
          });

          res.end(JSON.stringify({ status: "running", message: "เปิดรันสคริปต์ yt_transcriber.py สำเร็จ" }));
        } else if (req.url === "/api/transcriber/stop") {
          res.setHeader("Content-Type", "application/json");
          if (pythonProcess) {
            if (process.platform === "win32") {
              // Kill process tree on Windows to ensure ffmpeg shuts down cleanly
              spawn("taskkill", ["/pid", pythonProcess.pid, "/f", "/t"]);
            } else {
              pythonProcess.kill("SIGINT");
            }
            pythonProcess = null;
            res.end(JSON.stringify({ status: "idle", message: "ปิดการทำงานของตัวถอดเสียง Python แล้ว" }));
          } else {
            res.end(JSON.stringify({ status: "idle", message: "ตัวถอดเสียงไม่ได้เปิดทำงานอยู่" }));
          }
        } else if (req.url === "/api/transcriber/status") {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({
            status: pythonProcess ? "running" : "idle",
            message: pythonProcess ? "ตัวถอดเสียง Python กำลังทำงาน" : "ตัวถอดเสียง Python ปิดอยู่"
          }));
        } else {
          next();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    vue(),
    transcriberPlugin(),
    versionMetaPlugin(),
    VitePWA({
      registerType: "prompt", // Changed from autoUpdate to prompt to allow user control
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "masked-icon.svg"],
      manifest: {
        name: "Manowzab Command Center",
        short_name: "Manowzab",
        description: "ระบบจัดการหลังบ้าน Manowzab",
        theme_color: "#121212",
        background_color: "#0f172a",
        display: "standalone",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
      workbox: {
        cacheId: "manowzab-v4",
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,ico,png,webp,svg,woff2}"],
        // Multi-Page App (MPA): prevent SPA index.html fallback from hijacking sub-pages
        // and let ?v=<videoId> or ?date=/theme=/preview= match precached HTML directly.
        navigateFallbackDenylist: [/\/(banner|photos|history|shipping|address)(\/|\?|$)/],
        ignoreURLParametersMatching: [/^v$/, /^date$/, /^theme$/, /^preview$/, /^utm_/, /^fbclid$/],
        runtimeCaching: [
          {
            // API Calls to Google (YouTube Data API metadata, etc. — exclude real-time liveChat polling & TTS)
            urlPattern: ({ url }) =>
              url.href.includes("googleapis.com") &&
              !url.pathname.includes("/liveChat/messages") &&
              !url.hostname.includes("texttospeech.googleapis.com"),
            handler: "NetworkFirst",
            options: {
              cacheName: "manowzab-v4-google-api-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 1 day
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
              networkTimeoutSeconds: 10,
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "manowzab-v4-google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "manowzab-v4-gstatic-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "manowzab-v4-cdnjs-assets-cache",
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  server: {
    host: true,
  },

  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        shipping: resolve(__dirname, 'shipping/index.html'),
        history: resolve(__dirname, 'history/index.html'),
        address: resolve(__dirname, 'address/index.html'),
        photos: resolve(__dirname, 'photos/index.html'),
        banner: resolve(__dirname, 'banner/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('vue') || id.includes('pinia')) {
              return 'vendor-vue';
            }
            if (id.includes('sweetalert2')) {
              return 'vendor-sweetalert';
            }
            if (id.includes('canvas-confetti')) {
              return 'vendor-confetti';
            }
          }
        },
      },
    },
  },
});
