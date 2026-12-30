# Manowzab Command Center — Canonical Project Rules (Single Source of Truth)

> **Version:** CalVer `YY.M.PATCH` (current `v26.12.1`) | **Updated:** 2026-12-23
> This file is the **Single Source of Truth** for all engineering invariants across `manowzab-v4`, `live-product-capture-ai`, and `line-oa-worker`.
> Compact executive summaries live in [GEMINI.md](./GEMINI.md) and [.agents/AGENTS.md](./.agents/AGENTS.md); verification gates live in [.agents/workflows/verify.md](./.agents/workflows/verify.md).

---

## 1. Non-Negotiable DO NOTs (ห้ามทำเด็ดขาด)

1. **Zero Price TTS & Zero Price Chat:** ราคาที่ AI ตรวจจับได้ (สดหรือย้อนหลัง) **ห้าม** โพสต์ลง `chats/{videoId}` และ **ห้าม** ออกเสียง TTS/SFX รายชิ้นระหว่างไลฟ์ ให้ซิงค์เงียบๆ ไปที่ `.stock-price-pill` บนการ์ดสต็อกเท่านั้น (`isPriceAnnouncementMessage` กรองออกทุกแท็บแชท)
2. **Crash-Isolated Image Capture & Zero Base64 in `stock/`:** ห้ามให้ระบบแคปรูปสินค้าบล็อก/หน่วงระบบจับราคา และ **ห้ามยัด Base64 รูปเข้า `stock/{videoId}` เด็ดขาด** — อัปโหลดขึ้น **Cloudflare R2** และเก็บเฉพาะ `imageUrl` เบาๆ ใน `stock/{videoId}/{item}`
3. **Additive Modifications Only:** ห้ามลบฟีเจอร์เดิมโดยพลการ (โดยเฉพาะ Audio/TTS Queue, 3-layer iOS Audio Unlock, Stock Transactions, Firebase Sync) ให้พัฒนาแบบเพิ่มต่อยอดหรือปรับให้รองรับ edge cases ได้ดีขึ้นเสมอ
4. **Replay Exact Date Invariant:** เมื่อประมวลผลไลฟ์ย้อนหลัง **ห้ามใช้วันที่ปัจจุบันเป็นค่าเริ่มต้น** ต้องบันทึก `stock/{videoId}` และ `history/{videoId}` ตรงตามวันที่ไลฟ์จริงเท่านั้น
5. **Windows Subprocess UTF-8:** ห้ามเรียก `subprocess` (yt-dlp/ffmpeg) ใน Python โดยไม่ระบุ `encoding='utf-8'`
6. **Replay Pipe Only (No Direct GoogleVideo URL):** ในโหมดไลฟ์ย้อนหลังห้ามนำ URL ตรงจาก `yt-dlp -g` ใส่ FFmpeg (DASH segment ตัดที่ 5 วินาที) ต้องใช้ท่อ Pipe (`yt-dlp -o - | ffmpeg`) พร้อม `read_exact_bytes` และ 2-Pass MP4 + `ensure_seekable_mp4()`
7. **Non-Destructive Shipping Removal:** ปุ่มถังขยะ (`🗑️`) ใน `ShippingManager.vue` / `ShippingPage.vue` **ห้ามเรียก `remove(dbRef(db, 'delivery_customers/...'))` เด็ดขาด** ให้ใช้ `unscheduleDeliveryState` เคลียร์เฉพาะ `deliveryDate`/`labelPrinted` ย้ายกลับไป "ฝากสินค้า" โดยคงออเดอร์และที่อยู่ไว้ 100%
8. **Unified Audio Queue Only:** ห้ามเรียก `ttsService.speak()` โดยตรง ทุกเสียง (SFX + TTS) ต้องผ่าน `queueAudio()` ใน `src/composables/useAudio.js` เท่านั้น
9. **Blacklist Zero-Leak:** ลูกค้าใน `settings/blacklist` ห้ามแย่งสต็อก ห้ามเข้าคิว และห้ามมีเสียงอ่าน TTS/SFX ข้ามอุปกรณ์
10. **No `'TH Sarabun New'` in Thermal Labels:** ห้ามใส่ `'TH Sarabun New'` ใน `font-family` ของใบปะหน้า (ทำให้สระไทยหดเล็กลง 35% บน Windows) ให้ใช้ `'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif`
11. **LINE OA Rich Menu Stays OFF:** ปิด Rich Menu ของ LINE OA ไว้ตามคำสั่งแม่ค้า (ลูกค้าหาช่องพิมพ์ไม่เจอ) — ห้ามเปิดกลับเองโดยไม่สั่ง และห้ามใช้ LINE Push/Broadcast API (ใช้ Reply Token ฟรี 100% เท่านั้น)
12. **Zero GPU Bottlenecks:** ห้ามใช้ `backdrop-filter: blur(...)` บน Modal overlay/SweetAlert2/แถบลอย/sticky header และ **ห้ามใช้แอนิเมชัน CSS `infinite`** ที่วิ่งค้างตลอดเวลา (คุมโดย `gpuCompositingGuards.test.js`)
13. **Zero Dropped Live Chat:** แชทสดทุกข้อความจาก YouTube Live Chat (ยกเว้นเสียง AI ตั้งราคา `isVoiceChat`/`isPriceAnnouncementMessage` และข้อความค้างจากไลฟ์ที่สลับไปแล้ว) **ต้องแสดงบนช่องแชทสด 100%** — ห้าม `return;` ก่อน `await chatStore.sendMessageToFirebase()` และต้อง `await` ทุกจุดใน `useChatProcessor.js` เพื่อให้ระบบ Retry ทำงานครบทุกข้อความ

---

## 2. Core Workflows & Governance (MUST DO)

1. **Proactive Rule & `/verify` Auto-Evolution:** หลังแก้ไขโค้ดทุกครั้ง ต้องประเมินและอัปเดตกฎ (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`) และ `.agents/workflows/verify.md` โดยอัตโนมัติ (รักษาขนาด `GEMINI.md` และ `AGENTS.md` ให้กระชับ `< 8 KB` เพื่อไม่ให้ถูกตัดตอนโหลด) พร้อมรายงานให้ผู้ใช้ทราบทุกครั้ง
2. **Unified Regex Audit Scope:** ทุกครั้งที่ผู้ใช้พูดถึงหรือสั่งตรวจสอบ/จูน **Regex** ต้องตรวจควบคู่ทั้งสองฝั่งเสมอ:
   - **ฝั่งแชทสด:** `chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js` เทียบกับ CSV ล่าสุดใน `Logs\Chat`
   - **ฝั่ง AI จับราคา/ไซส์:** `live-product-capture-ai/src/engines/*` เทียบกับ Log สดและซับใน `Logs\sub`
3. **Version Bump (`/update`) — CalVer `YY.M.PATCH`:**
   - ใช้ปี ค.ศ. 2 หลัก `.` เดือนไม่มีเลขศูนย์นำหน้า `.` เลข patch เริ่มที่ `0` ทุกเดือน (เช่น `26.12.1` → `27.1.0`, ห้าม `27.01.0`) ใน `package.json` และ `package-lock.json`
   - อัปเดต `src/data/changelog.js` และคงไว้เฉพาะ **15–20 เวอร์ชันล่าสุด** เพื่อควบคุมขนาด Bundle
4. **Automated Deploy Trigger (`"อัพเลย"`):** รันไปป์ไลน์ครบจนจบโดยไม่หยุดถาม:
   `/verify` (`npm test` + `npm run build` + อัปเดตกฎ/`/verify`) ➔ `/update` (bump CalVer & changelog) ➔ `git commit & push` ➔ `npm run deploy` ขึ้น GitHub Pages

---

## 3. Audio, TTS & Quota Safety

- **Primary Engine & Opt-In Cloud Boundary (`TextToSpeech.js`, `GoogleTtsAudio.js`, `system.js`):**
  - **Approved Cloud builds** (`VITE_ENABLE_GOOGLE_CLOUD_TTS=true`) รองรับ 4 โหมด (`manowzab_tts_cloud_policy=cloud-achernar-2026-11-16`):
    `achernar` (`A#`, `th-TH-Chirp3-HD-Achernar` ค่าเริ่มต้น) ➔ `chirp3` (`C#`, `th-TH-Chirp3-HD-Aoede`) ➔ `standard` (`S#`, `th-TH-Standard-A`) ➔ `native` (`🤖`, prefer `Microsoft Pattara` / installed Thai voices)
  - **Free builds** ต้อง migrate กลับ `native` เสมอ ซ่อน Cloud keys (`googleApiKey === ""`) ไม่ยิง HTTP ไป Google TTS และไม่เขียน `settings/ttsUsage`
  - **Chirp 3: HD API Guard:** ต้องละเว้น `pitch` และ `speakingRate` ใน `audioConfig` (ส่ง `{ audioEncoding: 'MP3' }` เท่านั้น) เมื่อชื่อเสียงมี `Chirp3-HD` และแยก per-voice cooldown (`voiceRetryAfter`) ให้ fallback ไป `th-TH-Standard-A` ทันที
  - **Natural Thai Spacing (Zero `"จุด"` Verbalization):** ห้ามเชื่อมชื่อกับข้อความด้วย `" ... "` หรือ `", "` (Chirp 3: HD อ่านจุดเป็น `"จุด"`) ใช้เว้นวรรคไทยล้วน (`${cleanAuthor} ${messageBody}`), ลบ ellipsis/จุดนอกทศนิยม (`ELLIPSIS_REGEX`, `NON_DECIMAL_DOT_REGEX`) และแปลงทศนิยมจริง (`38.5` ➔ `สามสิบแปดจุดห้า`)
- **Quota Auto-Switch (`ttsQuota.js`, `TtsQuotaModal.vue`):**
  - นับเฉพาะ HTTP synthesis ที่สำเร็จจริง (ข้าม cache hit), ซิงค์รวมขึ้น Firebase `settings/ttsUsage/{YYYY-MM}` แบบ `runTransaction`, รีเซ็ตทุกวันที่ 1 เวลา `00:00 America/Los_Angeles` (14:00/15:00 น. ไทย) พร้อมคืนเสียงหลักอัตโนมัติ
  - Auto-switch ที่ 90%: `900,000` ตัวอักษร Chirp 3: HD ➔ `standard`; `3,600,000` ตัวอักษร Standard-A ➔ `native`
- **Unified Queue, Deadlines & iOS Unlock:**
  - ทุกเสียงต้องผ่าน `queueAudio()` (`useAudio.js`) พร้อม Shared Singleton `AudioContext` (`ttsService.getAudioContext()`), 35s watchdog, และ **3-layer iOS Audio Unlock** (`iosAudioUnlock.js`, `unlockAudio()`, `ensureAudioContextReady()`) — **ห้ามลบเด็ดขาด**
  - Cloud fetch + body deadline รวมทุกคีย์ไม่เกิน `2000ms` (`1500ms/key`), `BILLING_DISABLED`/HTTP 429 เข้า cooldown (`60s`/`10s`) โดยไม่หมุนคีย์เพื่อเลี่ยงลิมิตบัญชี
  - Cross-device audio ทำงานผ่าน Firebase listener ใน `chat.js` พร้อม time-guard (`timestamp >= syncStartTime - 5000 && isNew === true`), fallback `messageData.text` เมื่อ `ttsText` ว่าง (Zero-Mute), และแปลงสติกเกอร์ล้วนเป็น `"ส่งสติกเกอร์"`
- **Thai Cardinal Numbers (`thaiNumberWords.js`):**
  - แปลงเบอร์สินค้า/ราคาเป็นคำอ่านไทย (`15` ➔ `"สิบห้า"`, `120` ➔ `"หนึ่งร้อยยี่สิบ"`), จองหลายตัวเติม `"รายการที่ "` หน้าทุกเบอร์, ปกป้องเบอร์โทร (`08x` รวมถึงที่มี `555`), เลขนำหน้าศูนย์ (`01`), และเวลา (`13:11`)

---

## 4. Live Chat, Intent Regex & Smart Seller Answer

- **Modular Chat UI (`ChatPanel.vue`, `ChatMessageRow.vue`, `chatRowUtils.js`, `chatDisplayUtils.js`):**
  - คง `v-memo` ครบ 13 keys บน `ChatMessageRow.vue`, `#chat-viewport` ต้องมี `data-lenis-prevent` และ `scroll-behavior: auto`, ใช้ `evaluateChatScrollState()`, Double-`rAF` `scrollToBottom()`, และ `ResizeObserver` บน `#chat-list`/`#chat-viewport` (ห้าม `contain-intrinsic-size: 55px`)
  - **2-Row Clean Header & Hybrid Single-Surface Cards:** `.chat-bubble` โปร่งใสไร้กรอบซ้อน, แถวบน `[เหรียญระดับ] ชื่อเต็ม` + `.chat-meta-right` (ไร้ `.chat-name-dot`), แถวล่าง `.cust-meta-cluster` แสดงเมื่อมีป้าย, พื้นหลังไล่สีประจำตัว 360° (`getCustomerRowColor`) คู่แถบซ้าย `4.5px` (`#10b981` จอง, `#a855f7` ส่ง, `#f43f5e` ยกเลิก, `#e5b869` แอดมิน)
- **Full-Width Smart Seller Answer (`smartAnswerUtils.js`, `ChatMessageRow.vue`):**
  - Render `.smart-answer-card` เป็น **direct child ของ `.chat-row`** (นอก `.chat-bubble`) กว้างเต็มแถวรวมคอลัมน์รูปโปรไฟล์ พร้อม 25s Pinned HUD Banner และแท็บ `💡 คำถาม`
  - คำนวณจากข้อมูลในหน่วยความจำล้วน (0 Firebase reads เพิ่ม, 0 TTS/SFX) รองรับคำถามหลายรหัส, `manowzab:jump-to-item` และ `manowzab:show-owner-items`
- **Concurrent Micro-Batch & Session Locking (`YouTubeLiveChat.js`, `useChatProcessor.js`):**
  - Dispatch แชทใหม่ต่อรอบ poll แบบ concurrent (`Promise.allSettled`) เข้า `incomingBatchQueue` (80ms micro-batch) เรียงตาม `publishedAt`, ผูก `sessionVideoId` และ `pollGeneration` เพื่อหยุด/ข้ามงานค้างเมื่อเปลี่ยนไลฟ์, ห้ามหมุน API Key เมื่อเจอ `offlineAt`/`liveChatEnded`/`liveChatNotFound` แต่เรียก `onChatEnded` ➔ `triggerFastStreamEndCheck`
- **Live Chat Regex Invariants (Waves 1–5 & A–D, `chatParserUtils.js`, `useChatProcessor.js`):**
  - Normalize ผ่าน `normalizeChatText()` (เลขไทย `$O(1)$` + zero-width strip) โดยคงข้อความดิบไว้แสดงผล, Pre-compile module-scoped regex แบบ ReDoS-safe
  - **Cancel Safety:** แชร์ `isCancellationRequest()` รองรับ `#`/`รายการที่`/`ตัวที่`/`เบอร์`, ตัวคั่น `และ`/`กับ`/`กะ`/`+`/`-`/`/`, คำพิมพ์ผิด (`ยกเริก`/`ยอเลิก`/`ยกเลิ(?=\d|\s|$)` เช่น `ยกเลิ17`), `ไม่รับ`/`ไม่เอา` + เลข (`61พี่ไม่รับนะ`), Proxy cancel (`12 พี่กวาง ยกเลิก`), บล็อก `auto-cancel-latest` เมื่อมีตัวเลข/บริบท (`เน็ตหลุด`/`โอนผ่านธนาคาร`/`ไม่ยกเลิก`/`ผ่าน`/เคสขัดกัน `จอง 15 ไม่เอา 12`/เงื่อนไข `ผ้าเปื้อนก็ยังไม่เอา`/คำถาม/ยกให้พี่สาว) และ **ห้าม fallback เป็น wildcard `null`** เมื่อแอดมินระบุชื่อที่ไม่ตรงเจ้าของ
  - **Buy / Multi-Buy / Size / Question Disambiguation:** แชร์ `isSizeRangeText()` แยกช่วงรอบอก (`32–65` ห่าง `<= 6` เช่น `52-54`, `42/44`, `44-46 พี่ได้คะนาว`) ออกจาก Multi-Buy (`11-14`, `6/7`, `7+15+19`), กันวันที่ (`BARE_SLASH_DATE_REGEX`), เบอร์โทรนำหน้า `0`, ปฏิเสธ (`52พี่ไม่ได้เอฟนะ`/`ไม่ใช่ค่ะ 12`), หน่วยจำนวน/ราคา (`ตัว 100`), คำถาม (`19 ยืดไม่ คะ`/`19 ว่างไม่ คะ`/`เหมือนกันไม่ คะ`/`มีกระเป๋าเปล่า`/`คอวีหรือคอกลม`/`ที่ไหน`), กันคำมี `"อก"` (`บอก`/`ดอก`/`คอกลม`/`ออก`/`นอก`) จาก `questionRegex`, กัน `"แอบดู"`/`"เอ็นดู"`/`"รอดู"` จาก `tryRegex` (คง `"รอง...ไห้ดู"`/`"ดู"`), คง `isAdminSizeSelectionNote()` + `ADMIN_SHORT_NOTE_REGEX` (รองรับคำลงท้ายสุภาพ เช่น `วาสนา แก้วใหญ่ รับค่ะ`) + `ADMIN_TRY_DESC_SUFFIX_NAME_REGEX` + `sanitizeAdminCustomerName()`, และคง `SELF_NAME_STRUCTURAL_BLOCK_REGEX` (กันคำลงท้าย `แล้ว`, คำคุณศัพท์+`ไป`, ลากเสียงซ้ำ `>= 3` ตัว, และคำติดตาม/ชม/บอกลาไม่ให้ auto-learn เข้า `nicknames/`)
  - **Shipping & Hold Safety:** `shippingRegex` ใช้จับหัวข้อเท่านั้น ต้องผ่าน `isShippingRequest()`/`isShippingInquiry()` (รองรับคำถามลงท้าย `ยังคะ/ยังค่ะ` เช่น `น้องนาวส่งเสื้อให้พี่ยังคะ`)/`isHoldOnlyRequest()`/`HOLD_RELEASE_SHIP_REGEX`/`isReadyToShipSignal()`/`parseShippingDateFromMessage()`/`extractCombinedBuyAndShip()` — คำฝากของ (`ฝาก`/`หลังปีใหม่`/`ปีหน้า`/`เดือนหน้า`/`อาทิตย์หน้า`/`หลังสงกรานต์`/`รอดูไลฟ์พรุ่งนี้ก่อน`) และ `"ส่งรูป"` ห้ามตั้งวันส่งอัตโนมัติ และคง `labelPrinted`; ใน `useChatProcessor.js` `nameToUidMap` ต้องรวมคีย์ `UC...` + `@handle` ของลูกค้ารายเดียวกันไม่ให้ตีเป็นชื่อซ้ำ (`null`) และหากพบชื่อซ้ำจริงให้ข้ามเฉพาะ auto-ship **ห้าม `return` ก่อน `chatStore.sendMessageToFirebase()`** เพื่อไม่ให้ข้อความแชทสดแอดมิน (เช่น `"สมฤทธิ์ ส่งเลย"`) หายจากช่องแชท
  - **Backdated Orders ("เมื่อวาน"):** รองรับทั้งชื่อนำและเลขนำ (`มะระ 39 เมื่อวาน` / `39 เมื่อวาน มะระ`) ไม่ตัดสต็อกวันนี้แต่ซิงค์ Firebase + ออกเสียงครบ
  - **Regression Standard:** การแก้ Regex ต้องรันเทสผ่าน corpus 307 แถว + boundary tests + side-effect tests ใน `useChatProcessor`

---

## 5. Stock Grid, Pricing, Viewer Stats & Modular UI

- **Atomic Transactions & Stock Size Preservation (`stock.js`, `StockGrid.vue`, `useChatProcessor.js`, `session_resolver.py`):**
  - ทุกการจอง (`processOrder`), ยกเลิก (`processCancel`), แก้คิว (`showOwnerItems`), และ `itemEdit.js` ต้องใช้ `runTransaction` โดย capture `videoId` ก่อน `await` และห้ามเขียนเมื่อ `videoId` ว่าง
  - `processCancel` ต้องคง `price` และ `details` (ไซส์/สเปกจาก AI) เมื่อคิวว่าง และส่ง `previousUid`/`nextUid` + snapshot หลัง transaction ให้ `syncDeliveryCustomerForOwner`
  - **Stock Size Default Preservation:** ช่องแก้จำนวนรายการใช้ `v-model` + `@keydown.enter.prevent` + `@change` + `@blur` ซิงค์ `settings/{videoId}/stockSize` + `settings/defaultStockSize` พร้อม `initDefaultStockSizeListener()`; **Auto-Expand ต้องส่ง `{ updateDefault: false }`** เพื่อไม่ให้ทับค่าเริ่มต้น, เปิดไลฟ์เก่าห้ามทับ `localStorage.lastStockSize`, และทั้งเว็บ + `live-product-capture-ai/src/services/session_resolver.py` ต้องอ่าน `settings/defaultStockSize` (fallback `50`) ห้ามฝังค่า `70`
  - ใช้ `normalizeStockSnapshot()` แปลง Firebase sparse array `[null, ...]` เป็น object ก่อนประมวลผลเสมอ
- **Shared Modules & Split Components (Phases 1–4):**
  - `stockTotals.js` + `itemEdit.js` ใช้ร่วมกันระหว่าง `StockGrid.vue` และ `HistoryModal.vue`
  - `HistoryModal.vue` แยกย่อยเป็น `history/HistorySessionSidebar.vue`, `history/HistoryListTab.vue`, `history/HistoryChatTab.vue` (คง read-only chat replay, `isPriceAnnouncementMessage` filter, 0 audio, แสดงชื่อไลฟ์เต็ม และปุ่ม "เปิดที่หน้าหลัก")
- **Card Styling & Finite GPU Animations (`StockItemCard.vue`, `StockGrid.vue`, `stockSizeUtils.js`):**
  - การ์ดจองแล้ว: Deep Crimson (`rgba(185, 28, 28, 0.42)` ➔ `rgba(69, 10, 10, 0.88)` ขอบทึบ); การ์ดว่าง: พื้นมืดขอบเส้นประ `1.5px dashed`; `.stock-num`, `.stock-price-pill`, และ `.stock-size-meta` **ไร้พื้นหลัง/ไร้กรอบ** (`background: transparent; border: none;`), `user-select: none` บนกระดาน (คง `text` ใน input/textarea)
  - ห้ามซ้ำกฎ `.stock-item` / `aspect-ratio` ใน `StockGrid.vue` scoped CSS; คง `hasCustomerAddress`, `item.details`/`item.size`, `tierId`/`tierTooltip` ใน `v-memo`
  - แอนิเมชันจองใหม่ (`.new-order`, **8 วินาที**) และยกเลิก (**10 วินาที**) ใช้เฉพาะ `transform`/`opacity` แบบ finite, ตั้ง `content-visibility: visible` ขณะ `.new-order`, ตั้ง `hydratedVideoId` แม้ไลฟ์ว่าง
- **Live Sales Badge, Post-Live Summary & Live Viewer Stats (`viewerStatsUtils.js`, `deliverySync.js`, `Header.vue`, `LiveSummaryModal.vue`):**
  - `.total-sales-badge` สีทองไร้กรอบบน `StockGrid.vue`/`HistoryModal.vue` นับเฉพาะรายการที่มีเจ้าของและ `price > 0`
  - สรุปท้ายไลฟ์ (`announceShippingCustomers`) ทริกเกอร์จุดเดียวจาก `Header.vue` (dedup ด้วย `_announcedVideoIds` + `localStorage` + `_isAnnouncingShipping` lock) อ่านรายชื่อจัดส่ง ➔ สรุปพื้นที่พิเศษ (ค่าส่งเพิ่มเท่านั้น) ➔ ยอดขายรวมเป็นคำอ่านไทย
  - **Live Viewer Stats:** ซิงค์คนดูสด + `peakViewers` + `viewCount` ผ่าน `system/viewerStats` และ `history/{videoId}` พร้อม one-shot YouTube API fallback สำหรับไลฟ์ล่าสุดที่จบแล้ว แสดงเป็นป้าย pill 60fps บน `Header.vue`

---

## 6. Customer Identity (6-Layer Guard), Blacklist, Tiers & Address Merge

- **Centralized Customer Store (`useCustomerStore`):** ห้ามสร้าง duplicate `onValue` listener ของ `delivery_customers` หรือ `address_book` ใน component อื่น ให้ใช้ `useCustomerStore` จุดเดียวพร้อม $O(1)$ lookup (`deliveryByNormKey`, `getCustomerMetaByName`)
- **6-Layer Customer & Admin Identity Safety (`customerIdentityGuard.js`, `nickname.js`, `CustomerQuickEditModal.vue`, `Dashboard.vue`, `PhoneticManager.vue`):**
  1. คีย์ที่เขียนลง `nicknames/` ได้มีเฉพาะ YouTube Channel ID (`UC...`) และ `@handle` เท่านั้น — ห้ามเขียนชื่อธรรมดาหรือคีย์ proxy/manual/synthetic (`isProxyEdit: true`)
  2. `detectCrossCustomerCollision()` ป้องกันทับ `address_book`/`delivery_customers` ข้ามคน และจำกัด proxy stock edit เฉพาะ `item.uid === originalUid`
  3. `findDuplicateNicknameOwner()` + `suggestUniqueNickname()` บล็อกชื่อเล่นซ้ำข้ามบัญชีจริงทั้งใน UI และ auto-learn ใน `useChatProcessor.js`
  4. Read-side strict isolation ใน `nickname.js`: คีย์ proxy/manual/synthetic/`null` (ที่ไม่ใช่ `@handle`) คืน `realName` ตรงๆ ไม่ fallback ไป `nicknames[realName]` และห้ามใช้คีย์กลาง `"manual"`
  5. `CustomerQuickEditModal.vue` เปิด `CustomerAddressModal.vue` (z-index `100050`) ร่วมกับหน้าส่งของ และรองรับการ **ลบชื่อเล่นที่ตั้งผิด** (ปุ่ม `ลบชื่อเล่น` หรือเว้นว่างช่องชื่อเล่นแล้วบันทึก ➔ ลบ `nicknames/{uid}`/`nicknames/{@handle}` เป็น `null`, อัปเดต `chats/{videoId}/{_firebaseKey}/displayName` + สต็อก/รอบส่งกลับเป็นชื่อจริง YouTube โดยไม่สร้าง `address_book` ว่าง)
  6. **Admin Identity Guard:** ตรวจ `isAccountAdmin` ก่อนดึง `nicknames/` เสมอ (ห้ามใช้ชื่อเป็นสิทธิ์แอดมิน), ไม่แสดงป้ายที่อยู่/OA บนแชทแอดมินปกติ, และบล็อกเปิด/บันทึก QuickEdit บนบัญชีแอดมิน
- **Blacklist (`src/stores/blacklist.js`):** ซิงค์ที่ `settings/blacklist`, เทียบชื่อภาษาไทยแบบ space-agnostic, 0 audio leak, 0 stock stealing, แสดงแชทจาง 45% + `🚫` บนรูปโปรไฟล์, และไม่ปล่อยสต็อกเก่าอัตโนมัติ
- **6-Tier Customer Rank Badges (`customerTierUtils.js`, `CustomerTierBadge.vue`, `src/assets/tiers/tier-*.webp`):**
  - Display-Only (ห้ามบันทึกลงชื่อ/`owner`/`nicknames`/`<input>`/ใบปะหน้า/TTS; แชทแอดมินแสดงเฉพาะกรณี `proxyName`) คำนวณจาก `address_book/{key}/salesStats.totalSpent`:
    `Lv.1 🌱` (`฿0`) · `Lv.2 🥉` (`฿1–999`) · `Lv.3 🥈` (`฿1,000–2,999`) · `Lv.4 🥇 VIP` (`฿3,000–9,999`) · `Lv.5 👑 VIP` (`฿10,000–19,999`) · `Lv.6 💎 VIP` (`฿20,000+`) — Lv.4+ แสดงป้าย `VIP` อัตโนมัติเมื่อ `size !== "sm"` (โปสเตอร์ A6: `docs/manowzab-tier-poster-a6.png`)
- **Address Merge & Safe Delete (`addressMergeUtils.js`, `AddressMergeModal.vue`, `AddressPage.vue`):**
  - รวมลูกค้าซ้ำด้วย Atomic Multi-Path Update (`buildCustomerMergePlan`): เลือก `UC...` เป็นหลัก, คงทุกที่อยู่ไม่ซ้ำใน `addresses[]`, รวมยอด/sessions ผ่าน `recalculateDelivery()`, และซิงค์ชื่อบน `stock/{activeVideo}`
  - ลบลูกค้า (`inspectCustomerDeleteState`): ลบทั้ง `address_book` + `delivery_customers` ได้เมื่อ `hasPendingOrders === false`; หากยังมีของค้างส่ง/นัดส่งต้องบล็อกการลบถาวร

---

## 7. Shipping, Delivery Cycles, Thermal Labels & Flash Special Areas

- **Delivery Cycles & Reconciliation (`deliveryActions.js`, `deliverySync.js`, `useDeliveryReconciliation.js`):**
  - ทั้ง `ShippingManager.vue` และ `ShippingPage.vue` เรียก `deliveryActions.js` (`executeMarkDone`, `executeUndoDone`) แบบ `runTransaction` โดยไม่ใช้ `structuredClone` (รองรับ iPad เก่า)
  - ออเดอร์ระบุตัวตนด้วย `videoId + itemNumber + bookingTime` — การแก้ราคา/ชื่อ/UID ห้ามทำให้ของที่ส่งแล้วกลับมา pending; `useDeliveryReconciliation.js` ต้องรอ `stockStore.loadedVideoId === currentVideoId` ก่อน reconcile และข้าม queue-only edits
  - Legacy count-only mismatch ใช้ `lastDoneSnapshot.legacyCountConfirmed` ให้ผู้ดูแลยืนยันจำนวนชิ้นจริงก่อนปิดรอบ
  - Non-destructive removal (`unscheduleDeliveryState`) + `restoreDeletedAddressBookCustomers()` self-healing
- **Thermal Shipping Labels (`src/utils/labelHtmlBuilder.js`, `ShippingLabelModal.vue`):**
  - แยกตัวสร้าง HTML/CSS อยู่ที่ `labelHtmlBuilder.js`, ทุกฟิลด์ผ่าน `escapeHtml()`, ใช้ `'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif` (**ห้าม `'TH Sarabun New'`**), ใช้ `@page { size: <w> <h>; margin: 0mm; }` (ห้ามใส่ `landscape` ต่อท้ายตัวเลข 2 ค่า), off-screen iframe ขนาดจริงรอ `document.fonts.ready` (timeout 800ms), รองรับ font scale (`preview`/`compact`/`large`), คงช่องเขียนจำนวนชิ้นมือเปล่ามุมขวาบน, และทำความสะอาดที่อยู่ด้วย `cleanShippingLabelAddress`
- **Flash Express Special Areas (`flashSpecialAreas.js`, `flashSpecialAreasSync.js`, `specialShippingFeePrompt.js`):**
  - ตรวจทั้งตาราง `getUpcountryAddress` (357) + `getTourism` (91) = 448 ตำบลใน 85 รหัสไปรษณีย์ ด้วย token ตำบล/อำเภอ/จังหวัด (ห้าม `.includes()` ดิบกับชื่อสั้น), เตือน `needsReview` สำหรับ 12 รหัสไปรษณีย์บางส่วน (`20150, 20260, 21160, 23000, 81120, 81130, 82000, 84220, 85000, 91000, 92110, 92120`)
  - รองรับค่าส่งเฉพาะราย (`specialShippingFee` `1–9999`฿, ค่าเริ่มต้น `90`฿) บันทึกเฉพาะที่อยู่ที่ active อยู่, แสดงป้ายมุมซ้ายล่างใต้ `โอน`/`COD` (`พื้นที่พิเศษ(ค่าส่งXXบาท)`) + CSV + ฟิลเตอร์บน `/address/`, อัปเดตอัตโนมัติ 3 ชั้น (`settings/flash_special_areas` + `localStorage` + CORS 24h + weekly GitHub Action), และอ่านสรุปท้ายไลฟ์เฉพาะส่วนต่างค่าส่งเพิ่ม (`+50`/`+30`/`+60`) ด้วยเว้นวรรคไทยล้วน

---

## 8. Live Product Capture AI & Cloudflare R2 (`live-product-capture-ai`)

- **Crash-Isolated Image Capture v2 (Default ON) & Hybrid FashionSigLIP Re-ID:**
  - เปิดเป็นค่าเริ่มต้น (`capture_images_enabled = True`, ปิดชั่วคราวด้วย `c` หรือ `--no-capture-images`) รันแยกเธรดไม่หน่วงระบบจับราคา (ดึงสตรีม **1080p แนวตั้ง `1080×1920`** ทั้งไลฟ์สดและ Replay พร้อม fallback 720p + ย่อ `720px` เฉพาะตอนวิเคราะห์ใน `SmartFrameSelector._normalize_for_analysis()` เพื่อคงเกณฑ์ Sobel/Laplacian/YOLO แม่นเท่าเดิม, Ring Buffer `2.0 fps × 180s` `-q:v 4` guard `8 MB`, Early-Item Anchor Snapshot, 2-Pass MP4 + `ensure_seekable_mp4()`, ครอปการ์ด 3:4 `600×800` จากต้นฉบับ 1080p แปะป้ายด้วย Kanit DirectWrite + `clean_3x4/` รีเจนเมื่อราคา/ไซส์เปลี่ยน, `compare_revisit_candidate(is_booked=...)` ล็อกรูปดีของตัวที่จองแล้วแต่ยังกู้คืนรูปเสีย + เก็บ `alternatives/`, เสริม **Marqo-FashionSigLIP INT8 ONNX** `garment_reid.py` แบบ Hybrid `0.55*scaled_FashionSigLIP + 0.25*HSV + 0.20*Lab` `floor=0.58` รัน 1 ครั้ง/รายการพร้อม fallback DINOv2/HSV อัตโนมัติ, อัปโหลด R2 เก็บเฉพาะ `imageUrl`)
  - **Recap Reconciliation & Cross-Modal Gate (`live_stream_detector.py`, `video_frame_buffer.py`):** ดึง `booked_items` จาก Firebase `stock/{videoId}` แบบ background async ทุก 18 วิ (และ seed ตอนต่อกลางไลฟ์) เพื่อล็อกราคา/สเปก/รูปของตัวที่ลูกค้าจองแล้ว + รู้ `next_unbooked_after()` ข้ามตัวจองแล้ว; เทียบ Pass 1 vs Pass 2 ด้วย `AttributeEvidence` scoring + voting (แยกลดราคาจริงออกจากซับเพี้ยน และซ่อมสเปก Pass 1 ที่ความมั่นใจต่ำด้วย Pass 2 ที่ชัดกว่า); และตรวจ **Cross-Modal Visual Gate** (`verify_revisit_visual_identity`) กันซับเพี้ยนเลขรหัสไปทับราคา/ไซส์ของเสื้อคนละตัว
  - บันทึก `.log`, `.jsonl`, `_summary.json`, telemetry, `contact_sheets/`, `hard_cases/` ทุกเซสชัน และแสดงกล่องสรุปพร้อมคงหน้าต่าง Terminal (`pause`) เมื่อจบไลฟ์
  - **Vertical 9:16 Studio Hardening (`live-product-capture-ai v1.7.2`, `smart_frame_selector.py`, `video_frame_buffer.py`):**
    1. `is_empty_rack` เพิ่มสาขา `vertical_empty_wood_stand` จับเสาไม้กลางราวแนวตั้ง (`wood_center >= 0.44` + ราวหลังรก 2 ข้าง `min(left_gx, right_gx) >= 40`, `gx >= 50`, `strip_color_spread >= 9.0`, `wall_grey >= 0.50`) — ยืนยัน 4/4 TP, 0/116 FP
    2. `YoloPoseAnalyzer` ตัดสติกเกอร์แบนเนอร์บนสุด (`y2n <= 0.30 & bh_norm < 0.22`), แยก `real_front_face` (`nose/leye/reye`) จาก `lear/rear` (กันเสาไม้แขวนเสื้อ FP 0/102), และเพิ่ม `vertical_clothed_seller` (`is_vertical_frame & det_conf >= 0.88 & y1n < 0.34 & bh_norm >= 0.48 & bw_norm >= 0.28 & box_skin >= 0.025 & (max_face >= 0.70 or shoulders >= 0.70)`) จับแม่ค้าใส่เสื้อยืดบังราว 5/5 TP
    3. Stage-B Occlusion Starvation Rescue Sweep (กวาดเพิ่มสูงสุด 10 เฟรมห่าง `>= 1.8s` จากกลุ่ม `occ >= 0.40`) + ผ่อนคลาย `is_steady_closeup` สำหรับเสื้อตัวใหญ่นิ่ง (`stab >= 0.75 & garment_presence < 0.90`)
    4. Catalog-Aware Semantic Duplicate Suppression + Duplicate-Starvation Rescue: ส่ง `recent_catalog_fps` (`#N-1..#N-5`) + `reid_encoder` เข้า `select_best_frames()` ลดคะแนนเฟรมซ้ำ (`hybrid >= 0.80` หรือ `FashionSigLIP_cos >= 0.84`) `* 0.30` (`catalog_item_dup`) โดยใช้ `has_distinct_clean` ไร้ dead-zone (`m_hyb < 0.76 & m_sem < 0.84`) และเทียบ Stage-A กับ `catalog_refs` ตรงๆ เพื่อกันซ้ำข้าม 2–5 ตัว (เช่น `#32` ซ้ำ `#30`)
- **Web Photo UX, Visual Attribute Search & Capture Feedback (`ProductPhotoToast.vue`, `ProductPhotoViewer.vue`, `PhotoGalleryPage.vue`, `ProductPhotoGallery.vue`, `visualTagSearchUtils.js`, `smartAnswerUtils.js`, `captureFeedbackSync.js`, `banner/index.html`):**
  - Toast มุมล่างซ้าย (`392px`, ซ้อนสูงสุด 2, ปิดใน 12s) ต้องมี Hydration Guard (`hydratedVideoId`) และใช้ `createPhotoToastCountdown()` ไร้ Race (ห้าม `setInterval` ล้าง `setTimeout` จนค้าง `1วิ`) พร้อมล้าง `isHovered` และ `syncActive()`
  - หน้ารวมรูป `/photos/` ต้องใช้ `Object.entries()` (ห้าม `.map()` กับ Firebase sparse array) และห้ามเรียก `authStore.initAuthListener()`; รองรับฟิลเตอร์ **`✨ ว่าง`**, ชิปแท็กสี/ลายอัตโนมัติ (`visualTags` จาก `Marqo-FashionSigLIP` pre-computed `fashion_tag_bank.npz`, คงไว้ใน `extractPreservedProductFields()` ตอนยกเลิก), ค้นหาหลายคำภาษาไทย (`matchesGalleryVisualSearch`), และส่ง feedback รูปเพี้ยน/รูปซ้ำ (`duplicateOf`) ลง `settings/capture_feedback/{videoId}/{itemId}`
  - **Smart Answer Visual Search (Category 6):** เมื่อลูกค้า/แอดมินบรรยายลักษณะเสื้อแทนเลขรหัส (เช่น `"ตัวฉลุดำอก44ยังอยู่ไหมค่ะ"`, `"มะระ เอาสีแดง 20บาท"`) ให้ `searchStockByVisualQuery()` จับคู่กับ `visualTags`/`details`/`price`/`owner` และแสดงการ์ดคำตอบพร้อมปุ่มกดไปที่รหัสนั้นทันที (**Display-Only ห้ามตัดสต็อกอัตโนมัติ**)
  - หน้าแบนเนอร์ `/banner/` (`banner/index.html`, `src/assets/banner.css`, `src/banner-main.js`) ห้ามมี AuthGate/Firebase/พื้นหลังทึบ/blur/infinite animation (ใช้ใน CameraFi/PRISM Live WebView), ต้องคง `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />` + CSS กัน `a[href^="tel"]`/`a[x-apple-data-detectors]` + แยก `<span>` ภายใน `#banner-phone` ไม่ให้ iOS แปลงเบอร์โทรเป็นลิงก์สีน้ำเงินมีเส้นใต้, และคงป้าย QR Code สติกเกอร์ขนาดใหญ่คมชัด (`210×210` / QR `196×196` สีเขียวมรกตเข้ม `#0A381B` บนพื้นขาวบริสุทธิ์) เพื่อสแกนผ่านสตรีม YouTube Live ได้จริง
- **AI Price/Spec Detection Integrity:**
  - Chrome Live Caption เป็นเมนู `[1]`, รอ `require_start_item_1=True` (ปลดล็อกเมื่อมีสต็อกเดิมหรือขายติดกัน 2 รายการ), รองรับ 6 permutations (`extract_code_price_permutations`), กรองหน่วย/ค่าส่ง/เปอร์เซ็นต์/คำผสมไทย (`ลายดอก`/`บอก`/`ส่งออก`/`แขนยาว`/`กระสอบ`), กัน ASR compound inflation (`17 180` ➔ `80`, `รายการที่ 58 580` ➔ `#5 80`), กันรายการผีช่วงวนรีแคป (`_merge_cued_spaced_code` แปลง `5 6 4 8 5 10 ยาว` ➔ `#5 อก 48-50`, `_merge_stuttered_spaced_code_price` แปลง `4 6 6 60` ➔ `46 60` + กันหางเลขหลักเดี่ยว, ห้ามเชื่อม `<cue> <digit>` + `0 บาท` ข้ามท่อน + เช็ก guard `รายการที่ <ราคา> บาท` ทั้ง `norm_text`/`norm_combined`, `is_in_recap_phase` บล็อกกระโดด `> max_item_seen + 3` เมื่อวนรีแคปห่าง `>= 10`, แปลง `รอบ + 54` ➔ `รอบอก 54`, และปฏิเสธเลขลอยตามด้วย `บาท`), คงรหัส 3 หลัก (`#100–300`), ล้าง `trailing_text`, ใช้ `protect_existing=True` กันทับสเปกเดิม, ข้าม `update_history_totals` เมื่อ snapshot เป็น `None`, ห้ามทับ `title`/`timestamp`/`totalSales` เดิม, SQLite WAL + `ON CONFLICT` คง `updated_by_user=1`, กัน CSV injection และ `redact_secrets()`

---

## 9. LINE OA Worker (`line-oa-worker/`, Cloudflare Workers + KV)

- **100% Free Reply Token:** ตอบกลับลูกค้าผ่าน LINE Messaging API Reply Token เท่านั้น (ห้ามใช้ Push/Broadcast)
- **Quota-Optimized Cron & KV:** ตรวจไลฟ์สดด้วย YouTube OAuth `liveBroadcasts?broadcastStatus=active`, ข้าม KV write เมื่อสถานะไม่เปลี่ยน (`hasYouTubeStateChanged`), และจำกัด Cron นอกเวลาไลฟ์ (`01:00–16:59 น.` ไทย ทุก 30 นาที; `17:00–01:00 น.` หรือกำลังไลฟ์ ทุก 3 นาที)
- **YouTube Auto-CF Safety:** ส่งข้อความจองเข้าแชทสด YouTube เฉพาะลูกค้าที่จับคู่ชื่อเล่นแล้วเท่านั้น (ห้าม auto-post ลูกค้าที่ยังไม่จับคู่, per-item 60s dedup)
- **Rich Menu & CI Isolation:** คง Rich Menu ปิดไว้ตามคำสั่งแม่ค้า, คง `line-oa-worker/vitest.config.ts` แยกจาก root `../vite.config.js` เพื่อไม่ให้ GitHub Actions `verify-line-oa-worker` พัง

---

## 10. Firebase Security, Auth & Free-Tier Quotas

- **Auth & Rules (`database.rules.json`, `AuthSplash.vue`, `AuthGate.vue`):**
  - สิทธิ์เข้าถึงข้อมูลธุรกิจต้องเป็น non-anonymous Firebase user ที่มี `admin_users/<UID> = true`; ห้ามเก็บ password ใน `VITE_*`; Python ใช้ `FIREBASE_TRANSCRIBER_EMAIL`/`PASSWORD`
  - ทุกหน้าหลัก/ย่อยแสดง `<AuthSplash v-if="!authStore.authReady" />` ก่อน `<AuthGate v-else-if="!authStore.isAuthenticated" />` โดยไม่มี artificial login delay
  - ใช้ `sanitizeDbKey()` ก่อนเขียนทุก path Firebase, กัน root-write/delete, คง `".indexOn": ["timestamp"]` บน `/history`, และใช้ `configureSwal(Swal)` + `thaiDateUtils.js` (Local Time, พ.ศ. 2 หลัก `69 ➔ 2026`)
- **Free-Tier Quota Hygiene (`constants.js`, `historyCleanup.js`, `useAutoCleanup.js`, `vite.config.js`):**
  - ล้างเฉพาะแชทดิบเก่า (`chats/`, `voice_chats/`) เกิน **45 วัน** ขณะคงยอดขาย/สต็อก/ประวัติ **90 วัน** และข้ามไลฟ์ที่เปิดอยู่หรือรายการที่ยังมีของค้างส่งเสมอ
  - **Single-Project YouTube API Compliance, Unified Quota Monitor & Manual Board + Chrome Bridge Fallback (`YouTubeLiveChat.js`, `useYouTube.js`, `constants.js`, `youtubeQuota.js`, `manualLiveMode.js`, `chatBridgeUtils.js`, `quickCommandAutocomplete.js`, `chrome-extension-chat-bridge/*`, `TtsQuotaModal.vue`, `Header.vue`, `ChatPanel.vue`, `App.vue`, `nickname.js`):** ห้ามใส่คีย์ YouTube Data API ข้ามหลายโปรเจกต์ Google Cloud หรือหลายบัญชีเพื่อเลี่ยงโควตา/การระงับ (ผิดกฎ YouTube API Services ToS & Google Cloud AUP — ใช้ 1 โปรเจกต์หลัก `MyChatApp` เท่านั้น); บังคับระยะดึงแชทสดขั้นต่ำ `CHAT_MIN_POLL_INTERVAL_MS = 6000` (ผ่อนเป็น `CHAT_IDLE_POLL_INTERVAL_MS = 8000` หลังว่างติดกัน `2` รอบ, กลับ 6 วิทันทีที่มีแชท), Viewer polling `>= 60s`, `SUBSCRIBER_POLL_INTERVAL_MS = 120000` (2 นาที) เพื่อให้ไลฟ์ 2 ชม. อยู่ในโควตาฟรี `10,000 units/วัน` ของโปรเจกต์เดียว; แสดงป้ายบทบาทเครื่อง (`.role-indicator`: `👑 Host` / `👁️ จอรอง` / `🖥️ จอรอง` ผ่าน `systemStore.activeHostId`, `claimHost`, `releaseHost` + `onDisconnect` + ถามยืนยันก่อนย้าย Host และ Auto-Stop polling บนเครื่องเก่าทันทีเมื่อถูก Take Over), รวมโควตา YouTube API รายวัน (`settings/youtubeUsage/{YYYY-MM-DD}`, รีเซ็ต 00:00 PT) และโควตา TTS รายเดือนไว้ในหน้าต่าง `TtsQuotaModal.vue` และแคปซูลโควตาบน Header ร่วมกัน (พร้อมซิงค์แบบ debounced atomic `runTransaction` ทุก 5 วิ); หาก YouTube API ถูกระงับ/ขัดข้อง ให้ใช้ **Manual Board Mode (`เปิดกระดานสำรอง`)** ใน `Header.vue` (สร้าง/ซิงค์ `system/activeVideo` + non-destructive `history/{videoId}` ผ่าน `buildManualHistoryPatch` โดยไม่เรียก YouTube API) คู่กับ **แถบคีย์ด่วนแอดมิน (`.chat-quick-cmd-bar` + Autocomplete รายชื่อ/`@handle` ใน `ChatPanel.vue`)** และ/หรือ **Chrome Extension MV3 `chrome-extension-chat-bridge/`** (โหมด Auto + คลิกส่งทีละข้อความ อ่าน DOM แชท YouTube ในเครื่องแอดมินโดยไม่ใช้ API, ข้าม Auto อัตโนมัติเมื่อ YouTube API หลักทำงานอยู่, และ `nicknameStore` รองรับ `@handle` reverse-lookup แบบ case-insensitive โดยคง Strict Read-Side Isolation สำหรับชื่อธรรมดา 100%)
  - Workbox Service Worker ต้องยกเว้น `/liveChat/messages` และ `texttospeech.googleapis.com`

---

## 11. 60fps GPU Performance Guards (`gpuCompositingGuards.test.js`)

- ห้ามใช้ `backdrop-filter: blur(...)` บน Modal overlay, SweetAlert2, แถบลอย, หรือ sticky header (ใช้พื้นมืดโปร่งแสง `rgba(4–6, 7–10, 15–18, 0.8–0.88)` แทน)
- ห้ามใช้แอนิเมชัน CSS `infinite` บน UI ที่เปิดค้างตลอดไลฟ์
- แอนิเมชันทั้งหมดใช้เฉพาะ GPU compositor (`transform`/`opacity`) แบบ finite (transition แถวแชท `<= 0.25s`, ห้าม wildcard `* { animation-duration: 0.01ms !important }` ใน `prefers-reduced-motion`)
- Lenis Smooth Scroll (`useSmoothScroll.js`): ใช้ `autoRaf: false` (on-demand rAF, reset `instance.time = 0` ตอน wake, 0 FPS เมื่อนิ่ง), คง `html.lenis, html.lenis body { height: 100dvh; overflow: hidden; }`, และใส่ `data-lenis-prevent` บน `#chat-viewport` กับตารางส่งของ
- หลีกเลี่ยง `box-shadow` รัศมี `>= 80px`, ใช้ `willClose`/`didDestroy` ของ SweetAlert2 แทน `MutationObserver(document.body, { subtree: true })`, และห้ามใส่ `{ deep: true }` บน `watch(stockData)` ใน `StockGrid.vue`

---

## 12. PWA Update & Service Worker (`UpdatePrompt.vue`, `useAppUpdate.js`, `vite.config.js`)

- แสดงแถบอัปเดตแบบบางใน **flex flow ใต้ Header** (ห้าม `position: fixed` ทับช่องค้นหา) ครอบคลุมหน้าหลักและหน้าย่อย (`/shipping/`, `/history/`, `/address/`, `/photos/`), ย่อเป็น `.header-update-pill` ได้, ตรวจทุก 15 นาที + `visibilitychange`/`online`
- อ่าน `version.json` (`versionMetaPlugin`, ไม่ precache `.json`), คง `workbox.navigateFallbackDenylist: [/\/(banner|photos|history|shipping|address)(\/|\?|$)/]` และ `ignoreURLParametersMatching: [/^v$/, /^date$/, /^theme$/, /^preview$/, /^utm_/, /^fbclid$/]`
- ขณะเชื่อมต่อไลฟ์สด (`systemStore.isConnected`) ต้องเตือนและขอการยืนยันก่อนรีโหลด; ใช้ **`UPDATE_INSTALLING_FALLBACK_MS = 12000`** + **`unregisterStaleServiceWorkers()`** กันเด้งซ้ำ 2 รอบ และคง `forceClearAndReload()` จำกัดขอบเขตเฉพาะ cache/scope ของแอป

---

## 13. Key Modular File Map

| Domain | Core Files |
| :--- | :--- |
| **Stock & Totals** | `src/stores/stock.js`, `src/utils/stockTotals.js`, `src/utils/itemEdit.js`, `src/components/StockGrid.vue`, `src/components/StockItemCard.vue` |
| **Chat & Smart Answer** | `src/components/ChatPanel.vue`, `src/components/chat/ChatMessageRow.vue`, `src/utils/chatRowUtils.js`, `src/utils/chatParserUtils.js`, `src/utils/smartAnswerUtils.js`, `src/composables/useChatProcessor.js`, `src/services/YouTubeLiveChat.js` |
| **History** | `src/components/HistoryModal.vue`, `src/components/history/HistorySessionSidebar.vue`, `HistoryListTab.vue`, `HistoryChatTab.vue`, `src/composables/useHistory.js` |
| **Customers & Tiers** | `src/stores/customer.js`, `src/stores/nickname.js`, `src/stores/blacklist.js`, `src/utils/customerIdentityGuard.js`, `src/utils/customerTierUtils.js`, `src/utils/addressMergeUtils.js` |
| **Shipping & Labels** | `src/components/ShippingManager.vue`, `src/components/ShippingLabelModal.vue`, `src/utils/labelHtmlBuilder.js`, `src/utils/deliveryActions.js`, `src/utils/deliverySync.js`, `src/utils/flashSpecialAreas.js` |
| **Audio & TTS** | `src/composables/useAudio.js`, `src/services/TextToSpeech.js`, `src/services/GoogleTtsAudio.js`, `src/utils/thaiNumberWords.js`, `src/utils/ttsQuota.js`, `src/utils/iosAudioUnlock.js` |
| **System, Viewer & PWA** | `src/stores/system.js`, `src/composables/useYouTube.js`, `src/utils/youtubeQuota.js`, `src/utils/manualLiveMode.js`, `src/utils/chatBridgeUtils.js`, `src/utils/quickCommandAutocomplete.js`, `chrome-extension-chat-bridge/*`, `src/utils/viewerStatsUtils.js`, `src/composables/useAppUpdate.js`, `src/utils/historyCleanup.js` |
| **LINE OA & AI Capture** | `line-oa-worker/src/*`, `line-oa-worker/vitest.config.ts`, `../live-product-capture-ai/src/*` |

---

## 14. Mandatory Verification Gates (สรุปก่อนปิดงาน)

ก่อนรายงานเสร็จงานทุกครั้ง ต้องรัน `npm test`, `npm run build` (และ `npm test` ใน `line-oa-worker/` เมื่อแก้ Worker) และตรวจเกตสำคัญตาม [.agents/workflows/verify.md](./.agents/workflows/verify.md):
1. แชทสดเรียงตามเวลาจริงใน 80ms micro-batch (ไม่หาย/ไม่สลับ/ไม่ข้ามไลฟ์)
2. TTS อ่านครบผ่าน `queueAudio()` ด้วยคำอ่านไทย, 0 `"จุด"`, 0 overlap, 3-layer iOS unlock ครบ
3. API Key rotation แยก YouTube/TTS ทำงานถูกต้อง + quota guards ครบ
4. จอง/ต่อคิว/ยกเลิก/ขยายรายการอัตโนมัติปลอดภัยด้วย `runTransaction` และคง `defaultStockSize`
5. รองรับเลขไทย + Multi-Buy/Multi-Cancel + Unified Regex ปลอดภัยทั้งแชทสดและ AI
6. Centralized `useCustomerStore` + 6-Layer Identity Guard + 60fps GPU Guards ผ่านครบ
7. Blacklist (`settings/blacklist`) กันเสียงและสต็อก 100%
8. ป้ายราคาทอง `.stock-price-pill` + Zero Price Chat/TTS 100%
9. ไลฟ์ย้อนหลังลงราคา/ยอดขายตรงวันที่จริง + แคปรูป R2 Crash-Isolated
10. ใบปะหน้าไร้ `'TH Sarabun New'`, `escapeHtml()`, Flash Special Areas + Non-destructive shipping removal
11. PWA CalVer + `12000ms` fallback + `unregisterStaleServiceWorkers()` + LINE OA Reply-Token-only (Rich Menu OFF)
12. แยกผลรัน automated tests ออกจากผลทดสอบเครื่องจริง (audio/iOS/printer/live API) อย่างชัดเจนทุกครั้ง
