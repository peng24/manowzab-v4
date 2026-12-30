# Gemini Integration Instructions — Manowzab v4 (`v26.12.1` CalVer)

> **Full Canonical Rulebook (SSOT):** Read [AI_RULES.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/AI_RULES.md) and [.agents/workflows/verify.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/workflows/verify.md) before deep subsystem edits.
> Keep this file compact (`< 8 KB`) so 100% of rules load into context without truncation.

---

## 1. Non-Negotiable DO NOTs
1. **Zero Price TTS & Zero Chat:** Never post AI-detected prices to `chats/{videoId}` or speak per-item prices during a live stream; silent-sync to `.stock-price-pill` only.
2. **Crash-Isolated Image Capture & R2 Only:** Keep `live-product-capture-ai` Capture v2 default-ON in an isolated thread; NEVER store Base64 images in Firebase `stock/` (Cloudflare R2 `imageUrl` only).
3. **Additive Enhancements Only:** Never delete working production features (especially Audio/TTS Queue, 3-layer iOS Audio Unlock `iosAudioUnlock.js`, Stock `runTransaction`, Firebase Sync).
4. **Replay Exact Date:** Replay price sync must always write to the actual live broadcast date — never today's date.
5. **Windows Python Safety:** Always pass `encoding='utf-8'` in `subprocess`; replay streams must use `yt-dlp -o - | ffmpeg` pipe + `read_exact_bytes` (never direct GoogleVideo URLs).
6. **Non-Destructive Shipping Removal:** Never `remove(dbRef(db, 'delivery_customers/...'))` on trash click — use `unscheduleDeliveryState` to move back to "ฝากสินค้า".
7. **Unified Audio Queue:** Never call `ttsService.speak()` directly — all SFX + TTS must go through `queueAudio()` in `useAudio.js`.
8. **Blacklist Zero-Leak:** Users in `settings/blacklist` must never claim stock, join queues, or trigger TTS/SFX.
9. **No `'TH Sarabun New'`:** Never include `'TH Sarabun New'` in thermal label CSS (`labelHtmlBuilder.js` / `ShippingLabelModal.vue`); use `'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif`.
10. **LINE OA Free-Only & Rich Menu OFF:** Reply Token only (zero Push/Broadcast); keep Rich Menu **disabled** per shop owner request; never auto-post unmatched LINE users to YouTube live chat.
11. **60fps GPU Guardrails:** Zero `backdrop-filter: blur(...)` on overlays/modals/headers, zero `infinite` CSS animations, Lenis `autoRaf: false` on-demand rAF, no `watch(stockData, ..., { deep: true })`.
12. **Zero Dropped Live Chat:** Every real YouTube live chat message (except silent AI price updates and switched-session stale items) MUST reach `await chatStore.sendMessageToFirebase()` and display in Live Chat — NEVER `return` early before dispatching chat.
13. **Single-Project YouTube API:** Never rotate YouTube Data API keys across multiple Google Cloud projects (`MyChatApp` single project only; `6s`/`8s` adaptive chat polling floor stays within 10,000 daily quota).

---

## 2. Canonical Active Standards (Conflict-Resolved)
- **TTS Policy:** Opt-in Cloud (`VITE_ENABLE_GOOGLE_CLOUD_TTS=true`) defaults to **Chirp 3: HD (`Achernar`)** → `Standard-A` → `Native` (`Microsoft Pattara`), 2s total deadline, 90% monthly auto-switch (Pacific reset), pure Thai spaces (strip `...`/non-decimal dots so Chirp 3 never speaks `"จุด"`), Thai cardinal numbers (`thaiNumberWords.js`). Free builds stay 100% `native`.
- **Unified Regex Scope:** Any "Regex" review/fix MUST audit BOTH **live chat** (`chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js` vs `Logs\Chat`) AND **AI voice/caption** (`live-product-capture-ai/src/engines/*` vs `Logs\sub`).
- **Modular Frontend (`v26.12.1`):**
  - Stock & History share `stockTotals.js`, `itemEdit.js`, and `useCustomerStore` (single centralized `delivery_customers`/`address_book` listener).
  - `HistoryModal.vue` splits into `history/HistorySessionSidebar.vue`, `HistoryListTab.vue`, `HistoryChatTab.vue`.
  - `ChatPanel.vue` splits row rendering into `chat/ChatMessageRow.vue` + `chatRowUtils.js` (13-key `v-memo`, `#chat-viewport` `data-lenis-prevent`, full-width `.smart-answer-card` direct child of `.chat-row`, 2-row clean header).
  - `ShippingLabelModal.vue` uses `labelHtmlBuilder.js` + `flashSpecialAreas.js` (448 subdistricts, 12 partial zips, per-customer `specialShippingFee`, surcharge-only post-live speech).
  - `CustomerQuickEditModal.vue` reuses `CustomerAddressModal.vue` (z-index `100050`) + 6-Layer Identity Safety (`customerIdentityGuard.js`: `UC...`/`@handle` only in `nicknames/`, Admin Identity Guard).
  - Stock animations: **8s** new-order / **10s** cancel finite GPU-only; `stockSize` preserves `settings/defaultStockSize` (fallback `50`) with `{ updateDefault: false }` on auto-expand (synced in `session_resolver.py` too).
  - Viewer stats (`viewerStatsUtils.js`), 6-tier Nano Banana `.webp` badges (`customerTierUtils.js`, Display-Only, `VIP` tag Lv.4+), 45-day raw chat prune / 90-day history / 120s subscriber poll.
  - PWA (`useAppUpdate.js`, `UpdatePrompt.vue` flex flow under Header): CalVer `YY.M.PATCH`, `UPDATE_INSTALLING_FALLBACK_MS = 12000`, `unregisterStaleServiceWorkers()`, `workbox.navigateFallbackDenylist`.

---

## 3. Integrated Agent Skills (`9arm-skills`)
Proactively apply these skills in `.agents/skills/` when triggered:
1. **`/debug-mantra`** (bug/crash/diagnosis): Read [debug-mantra/SKILL.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/skills/engineering/debug-mantra/SKILL.md) and open with the 4-step mantra verbatim before proposing fixes.
2. **`/post-mortem`** (RCA / incident record): Read [post-mortem/SKILL.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/skills/engineering/post-mortem/SKILL.md).
3. **`/scrutinize`** (review/audit/second opinion): Read [scrutinize/SKILL.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/skills/engineering/scrutinize/SKILL.md).
4. **`/management-talk`** (non-technical summary/report): Read [management-talk/SKILL.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/skills/productivity/management-talk/SKILL.md).

---

## 4. Development Workflows
- **Verification (`/verify`):** Run `npm test` + `npm run build` (and `line-oa-worker` `npm test` when touched) against [.agents/workflows/verify.md](file:///c:/Users/PR-Notebook-new/Desktop/manowzab-v4/.agents/workflows/verify.md).
- **Proactive Rule Auto-Evolution:** After every code change, evaluate and update `AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `SKILL.md`, and `verify.md` automatically (keeping `GEMINI.md` & `AGENTS.md` `< 8 KB`) and report updates to the user.
- **Version Bump (`/update`):** Use **CalVer `YY.M.PATCH`** (`26.12.1` → `27.1.0`) in `package.json`/`package-lock.json` and keep the latest 15–20 entries in `src/data/changelog.js`.
- **Automated Release (`"อัพเลย"`):** Execute full pipeline without stopping: `/verify` (with rule/verify sync) → `/update` → `git commit & push` → `npm run deploy` to GitHub Pages.
