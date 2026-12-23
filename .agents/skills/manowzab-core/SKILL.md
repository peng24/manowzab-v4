---
name: manowzab-core
description: >-
  Expert engineering and operational guide for Manowzab Command Center (Vue 3, Firebase RTDB, Web Audio, Live Commerce).
  Use this skill whenever developing, modifying, debugging, verifying, or deploying features in the Manowzab Command Center,
  including chat intent processing, stock booking queues, audio/TTS synchronization, shipping labels, and automated releases.
---

# Manowzab Command Center Core Engineering Skill (`v26.12.1` CalVer)

> **Full Canonical Rulebook (SSOT):** [AI_RULES.md](../../../AI_RULES.md) | **Verification Suite:** [verify.md](../../workflows/verify.md) | **Schema Reference:** [architecture.md](./references/architecture.md)

This skill governs development, bug fixing, refactoring, verification, and releases for **Manowzab Command Center** (`manowzab-v4`), its companion Python capture engine (`live-product-capture-ai`), and Cloudflare LINE OA Worker (`line-oa-worker`).

---

## 1. Architecture & Modular Subsystem Map

- **Frontend:** Vue 3 (Composition API `<script setup>`), Vite 7, Pinia 3, Vanilla CSS (no external CSS frameworks).
- **Database & Auth:** Firebase RTDB v12 + Firebase Auth (`admin_users/<UID> = true`).
- **Audio & TTS:** Opt-in Cloud TTS (`Chirp 3: HD Achernar` default → `Aoede` → `Standard-A` → `Native`; free builds `Native` only) + shared singleton Web Audio SFX + 3-layer iOS Unlock.
- **Thermal Printing:** Isolated off-screen iframe (`130x76mm` / `76x130mm`) via `labelHtmlBuilder.js` + Flash Express Special Areas (`flashSpecialAreas.js`).
- **Edge & AI Companions:** Cloudflare Workers + KV (`line-oa-worker/`) and Python Crash-Isolated Image Capture v2 + Cloudflare R2 (`live-product-capture-ai/`).

| Subsystem | Primary Files | Key Responsibility |
| :--- | :--- | :--- |
| **Stock & Totals** | `src/stores/stock.js`, `src/utils/stockTotals.js`, `src/utils/itemEdit.js`, `StockGrid.vue`, `StockItemCard.vue` | Atomic `runTransaction` booking/cancel/queue, auto-expand (`{ updateDefault: false }`), `defaultStockSize` preservation, 8s/10s GPU finite highlights |
| **History** | `HistoryModal.vue`, `history/HistorySessionSidebar.vue`, `HistoryListTab.vue`, `HistoryChatTab.vue`, `useHistory.js` | Multi-live sales/stock review, read-only historical chat replay (zero audio), 1-click "เปิดที่หน้าหลัก" |
| **Chat & Intent** | `ChatPanel.vue`, `chat/ChatMessageRow.vue`, `chatRowUtils.js`, `chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js` | 80ms concurrent micro-batch (`Promise.allSettled`), 13-key `v-memo`, Hybrid 360° color + 4.5px semantic borders, full-width `.smart-answer-card` direct child of `.chat-row`, ReDoS-safe Unified Regex |
| **YouTube & Viewers** | `useYouTube.js`, `YouTubeLiveChat.js`, `src/stores/chat.js`, `viewerStatsUtils.js` | API key rotation, fast stream-end check (`onChatEnded`), `system/viewerStats` + one-shot fallback, 120s subscriber poll |
| **Customers, Safety & Tiers** | `src/stores/customer.js`, `nickname.js`, `blacklist.js`, `customerIdentityGuard.js`, `customerTierUtils.js`, `addressMergeUtils.js` | Centralized `delivery_customers`/`address_book` store, 6-Layer Customer/Admin Identity Guard, `settings/blacklist` zero-leak ban, 6-tier Display-Only `.webp` badges, atomic merge/safe delete |
| **Shipping & Labels** | `ShippingManager.vue`, `ShippingLabelModal.vue`, `CustomerAddressModal.vue`, `labelHtmlBuilder.js`, `deliveryActions.js`, `deliverySync.js`, `flashSpecialAreas.js` | Atomic delivery cycles (`legacyCountConfirmed`), non-destructive `unscheduleDeliveryState`, thermal HTML/CSS (no `'TH Sarabun New'`), Flash 448 special subdistricts + per-customer fees |
| **Audio & TTS** | `useAudio.js`, `TextToSpeech.js`, `GoogleTtsAudio.js`, `thaiNumberWords.js`, `ttsQuota.js`, `iosAudioUnlock.js` | Unified FIFO `queueAudio()`, Chirp 3: HD primary + 90% auto-switch (Pacific reset), pure Thai spacing (zero `"จุด"`), Thai cardinal numbers, 3-layer iOS unlock |
| **PWA & Quotas** | `useAppUpdate.js`, `UpdatePrompt.vue`, `pwaUpdateUtils.js`, `historyCleanup.js`, `useAutoCleanup.js`, `vite.config.js` | CalVer `YY.M.PATCH`, flex-flow banner under Header, `12000ms` fallback + `unregisterStaleServiceWorkers()`, 45-day raw chat / 90-day history cleanup |
| **LINE OA & AI Capture** | `line-oa-worker/src/*`, `line-oa-worker/vitest.config.ts`, `../live-product-capture-ai/src/*` | 100% Free Reply Token, off-hours Cron throttle, matched-only YouTube Auto-CF, Rich Menu OFF; Crash-Isolated Capture v2 + Cloudflare R2 (`imageUrl` only) |

---

## 2. Mandatory Engineering Invariants

### A. Zero Price Chat/TTS & Crash-Isolated R2 Capture
- AI-detected prices NEVER post to `chats/{videoId}` and NEVER play per-item TTS/SFX during a live stream (`isPriceAnnouncementMessage` filters all tabs).
- Image Capture v2 runs default-ON in an isolated thread; NEVER store Base64 in `stock/` (Cloudflare R2 `imageUrl` only).
- Replay processing ALWAYS writes to the exact live date, uses `encoding='utf-8'` on Windows `subprocess`, and pipes `yt-dlp -o - | ffmpeg` + `read_exact_bytes` (never raw GoogleVideo URLs).
- `ProductPhotoToast.vue` uses race-free `createPhotoToastCountdown()` + `hydratedVideoId`; `/photos/` uses `Object.entries()` (sparse-array safe) without calling `authStore.initAuthListener()`; `/banner/` has zero Auth/Firebase/blur/infinite animations.

### B. Audio, TTS & iOS Reliability
- ALL audio (SFX + TTS) routes through `queueAudio()` in `useAudio.js`; cross-device chat audio triggers from `chat.js` with `timestamp >= syncStartTime - 5000 && isNew === true` and Zero-Mute fallback to `messageData.text`.
- **Keep 3-layer iOS Audio Unlock** (`iosAudioUnlock.js`, `unlockAudio()`, `ensureAudioContextReady()`) and shared singleton `AudioContext`.
- **Opt-In Cloud TTS (`VITE_ENABLE_GOOGLE_CLOUD_TTS=true`):** `Chirp 3: HD Achernar` → `Standard-A` → `Native` (`Microsoft Pattara`), 2000ms total deadline, omit `pitch`/`speakingRate` on Chirp 3: HD, pure Thai spacing (strip `...`/non-decimal dots so Chirp 3 never speaks `"จุด"`), Thai cardinal numbers (`thaiNumberWords.js`), 90% monthly auto-switch (`settings/ttsUsage/{YYYY-MM}`, Pacific 1st-of-month reset). Free builds remain strictly `native`.

### C. Transactions, Customer Identity & Delivery Safety
- Use `runTransaction` for all stock bookings/cancellations/queue edits and `deliveryActions.js` (`executeMarkDone`/`executeUndoDone`, no `structuredClone`); capture `videoId` before `await`, guard empty `videoId`, normalize Firebase sparse arrays (`normalizeStockSnapshot`), preserve `price` & `details` on empty-queue cancel, and pass `{ updateDefault: false }` on auto-expand (keeping `settings/defaultStockSize`, fallback `50`, synced with `session_resolver.py`).
- **6-Layer Identity Guard (`customerIdentityGuard.js`):** Only `UC...`/`@handle` keys may write to `nicknames/`; block proxy/manual writes, cross-customer collisions, duplicate nicknames, and admin identity pollution.
- **Non-Destructive Shipping Removal:** Trash button clears schedule via `unscheduleDeliveryState` (moving to "ฝากสินค้า") — NEVER `remove(dbRef(db, 'delivery_customers/...'))`.
- **Blacklist (`settings/blacklist`):** Space-agnostic Thai matching, 0 audio leak, 0 stock stealing, 45% dimmed row + `🚫` avatar overlay, never auto-releases prior bookings.
- **Thermal Labels & Flash Special Areas:** Use `labelHtmlBuilder.js` with `escapeHtml()`, `'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif` (NEVER `'TH Sarabun New'`), valid `@page { size: <w> <h>; margin: 0mm; }`, 448 special subdistricts + 12 partial zips `needsReview`, per-customer `specialShippingFee`, and surcharge-only post-live speech.

### D. Unified Regex, 60fps Performance & Security
- **Unified Regex Scope:** Every Regex task audits BOTH live chat (`chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js` vs `Logs\Chat`) AND AI capture (`live-product-capture-ai` vs `Logs\sub`). Keep ReDoS-safe pre-compiled patterns and test against the 307-row corpus + boundary/side-effect tests.
- **60fps GPU Guards (`gpuCompositingGuards.test.js`):** Zero `backdrop-filter: blur(...)` on overlays/modals/headers, zero `infinite` CSS animations, GPU-only finite transitions (`transform`/`opacity`), Lenis `autoRaf: false` on-demand rAF, `data-lenis-prevent` on `#chat-viewport` and shipping table, no `watch(stockData, ..., { deep: true })`.
- **Firebase Auth & Quota Hygiene:** Require `admin_users/<UID> = true`, show `AuthSplash` before `AuthGate`, `sanitizeDbKey()` on all writes, 45-day raw chat pruning / 90-day history retention, `SUBSCRIBER_POLL_INTERVAL_MS = 120000`, Workbox exclusions for `/liveChat/messages` and `texttospeech.googleapis.com`.
- **LINE OA Worker:** 100% Free Reply Token, off-hours Cron throttle (30m off-peak / 3m live or `17:00–01:00`), matched-only Auto-CF, Rich Menu **OFF**, isolated `line-oa-worker/vitest.config.ts`.

---

## 3. Standard Workflows

### 1. Verification & Proactive Rule Evolution (`/verify`)
```powershell
npm test
npm run build
```
- Run `npm test` inside `line-oa-worker/` whenever worker code changes.
- Verify all relevant gates in [.agents/workflows/verify.md](../../workflows/verify.md).
- Proactively update `AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `SKILL.md`, and `verify.md` after code changes (keeping `GEMINI.md` and `AGENTS.md` `< 8 KB` so they never truncate) and report the updates.

### 2. Version Bump (`/update`)
- Bump **CalVer (`YY.M.PATCH`)** in `package.json` and `package-lock.json` (e.g. `26.12.1` → `27.1.0`, no leading zeros on month).
- Add entry to `src/data/changelog.js` and prune to the latest 15–20 versions.

### 3. Automated Release (`"อัพเลย"`)
1. Run `/verify` (`npm test` + `npm run build` + rule/`/verify` sync).
2. Run `/update` (bump CalVer + changelog).
3. `git add .` → `git commit` → `git push origin main`.
4. `npm run deploy` to GitHub Pages.
