# Manowzab Command Center — Agent Operational Rules (`v26.12.1`)

> **Full Canonical Specification (SSOT):** [AI_RULES.md](../AI_RULES.md) | **Verification Checklist:** [verify.md](./workflows/verify.md)
> Keep this file compact (`< 8 KB`) so 100% of rules remain visible without context truncation.

---

## 🚫 Non-Negotiable DO NOTs
1. **Zero Price TTS & Zero Price Chat:** ห้ามโพสต์ราคาจาก AI ลง `chats/{videoId}` และห้ามออกเสียง TTS/SFX รายชิ้นระหว่างไลฟ์ ซิงค์เงียบไปที่ `.stock-price-pill` เท่านั้น
2. **Crash-Isolated Image Capture & R2 Only:** ระบบแคปรูป v2 (`live-product-capture-ai`) เปิดเป็นค่าเริ่มต้นแบบแยกเธรด และ **ห้ามยัด Base64 ลง `stock/`** (เก็บเฉพาะ Cloudflare R2 `imageUrl`)
3. **Additive Enhancements Only:** ห้ามลบฟีเจอร์เดิมโดยพลการ (คง Audio/TTS Queue, 3-layer iOS Unlock, `runTransaction`, Firebase Sync)
4. **Replay Exact Date:** ไลฟ์ย้อนหลังต้องบันทึกลง `stock/{videoId}` และ `history/{videoId}` ตรงตามวันที่ไลฟ์จริง ห้ามลงทับวันปัจจุบัน
5. **Windows Python & Replay Pipe:** ระบุ `encoding='utf-8'` ทุก `subprocess` และใช้ท่อ `yt-dlp -o - | ffmpeg` + `read_exact_bytes` (ห้ามนำ URL ตรง GoogleVideo ใส่ FFmpeg)
6. **Non-Destructive Shipping Removal:** ปุ่มถังขยะในหน้าส่งของห้าม `remove(dbRef(db, 'delivery_customers/...'))` ให้ใช้ `unscheduleDeliveryState` ย้ายไป "ฝากสินค้า"
7. **Unified Audio Queue:** ทุกเสียงต้องผ่าน `queueAudio()` (`useAudio.js`) ห้ามเรียก `ttsService.speak()` ตรงๆ
8. **Blacklist Zero-Leak:** ลูกค้าใน `settings/blacklist` ห้ามจอง/ต่อคิว และห้ามมีเสียงอ่าน TTS/SFX
9. **No `'TH Sarabun New'`:** ห้ามใส่ในใบปะหน้า (`labelHtmlBuilder.js` / `ShippingLabelModal.vue`) ใช้ `'Sarabun', 'Kanit', 'Leelawadee UI', 'Tahoma', sans-serif`
10. **LINE OA Free-Only & Rich Menu OFF:** ใช้ Reply Token ฟรี 100% (ห้าม Push/Broadcast), คง Rich Menu ปิดไว้ตามคำสั่งแม่ค้า, ส่ง Auto-CF เข้าแชท YouTube เฉพาะลูกค้าที่จับคู่ชื่อแล้วเท่านั้น
11. **60fps GPU Guards:** ห้าม `backdrop-filter: blur(...)` บน overlay/modal/header, ห้าม CSS `infinite` animation, ใช้ Lenis `autoRaf: false` และห้าม `watch(stockData, ..., { deep: true })`
12. **Zero Dropped Live Chat:** แชทสดทุกข้อความจาก YouTube (ยกเว้น AI ตั้งราคาและไลฟ์ที่สลับไปแล้ว) ต้องผ่าน `await chatStore.sendMessageToFirebase()` และแสดงบนหน้าจอ 100% ห้าม `return` ข้ามก่อนส่งแชทเด็ดขาด
13. **Single-Project YouTube API:** ใช้ YouTube Data API แค่ **1 โปรเจกต์หลัก (`MyChatApp`)** เท่านั้น ห้ามวนคีย์ข้ามหลายโปรเจกต์ + คงระยะดึงแชทขั้นต่ำ `6s`/`8s` ให้อยู่ในโควตาฟรี 10,000/วัน

---

## ✅ Canonical MUST DOs (Conflict-Resolved)
- **Proactive Rule & `/verify` Auto-Evolution:** หลังแก้โค้ดทุกครั้ง ให้คิดวิเคราะห์และอัปเดตกฎ (`AI_RULES.md`, `GEMINI.md`, `AGENTS.md`, `SKILL.md`) และ `verify.md` อัตโนมัติ (คง `GEMINI.md`/`AGENTS.md` `< 8 KB`) พร้อมรายงานทุกครั้ง
- **Unified Regex Scope:** เมื่อพูดถึงหรือตรวจ/แก้ **Regex** ต้องตรวจครบทั้ง **แชทสด** (`chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js` vs `Logs\Chat`) และ **AI จับราคา/ไซส์** (`live-product-capture-ai` vs `Logs\sub`)
- **TTS & Quota:** Opt-in Cloud (`VITE_ENABLE_GOOGLE_CLOUD_TTS=true`) ใช้ **Chirp 3: HD (`Achernar`)** หลัก ➔ `Standard-A` ➔ `Native` (`Microsoft Pattara`), deadline `2000ms`, auto-switch 90% (รีเซ็ตวันที่ 1 เวลา Pacific), เว้นวรรคไทยล้วนไร้ `" ... "`/`", "` (กัน `"จุด"`), คำอ่านไทย (`thaiNumberWords.js`), คง 3-layer iOS Unlock; free builds ใช้ `native` ล้วน
- **Stock, History & Chat Architecture:**
  - ใช้ `useCustomerStore` จุดเดียว (ห้าม duplicate listener), `stockTotals.js` + `itemEdit.js` ร่วมกัน, `HistoryModal.vue` แยก `history/*`, `ChatPanel.vue` แยก `chat/ChatMessageRow.vue` + `chatRowUtils.js` (13-key `v-memo`, `.smart-answer-card` direct child ของ `.chat-row`, 2-row header, `#chat-viewport` `data-lenis-prevent`)
  - การ์ดจองใหม่ไฮไลต์ **8s** / ยกเลิก **10s** (GPU finite), `stockSize` คง `settings/defaultStockSize` (fallback `50`) + `{ updateDefault: false }` บน auto-expand (รวมถึง `session_resolver.py`), ซิงค์คนดูผ่าน `viewerStatsUtils.js`
  - 6-Layer Customer/Admin Identity Guard (`customerIdentityGuard.js`), 6-Tier Display-Only `.webp` Badges (`customerTierUtils.js`, `VIP` Lv.4+), Atomic `addressMergeUtils.js`, Flash Special Areas (`flashSpecialAreas.js`, 448 ตำบล, 12 partial zip, ค่าส่งเฉพาะราย, อ่านสรุปเฉพาะส่วนต่างเพิ่ม)
  - PWA (`useAppUpdate.js`, `UpdatePrompt.vue` ใต้ Header): **CalVer `YY.M.PATCH`**, `UPDATE_INSTALLING_FALLBACK_MS = 12000`, `unregisterStaleServiceWorkers()`, `workbox.navigateFallbackDenylist`
  - Free-Tier Quota Hygiene: ล้างแชทดิบ (`chats/`, `voice_chats/`) เกิน 45 วัน (คงประวัติ/ยอดขาย 90 วัน), `SUBSCRIBER_POLL_INTERVAL_MS = 120000`, `line-oa-worker` off-hours Cron 30m + `vitest.config.ts` แยก

---

## 🚀 Standard Release Commands
- **`/verify`:** รัน `npm test`, `npm run build` (และ `line-oa-worker` `npm test` หากแก้ไข) + ตรวจ `verify.md` + อัปเดตกฎอัตโนมัติ
- **`/update`:** Bump CalVer (`YY.M.PATCH`) ใน `package.json`/`package-lock.json` + อัปเดต `src/data/changelog.js` (คง 15–20 เวอร์ชันล่าสุด)
- **`"อัพเลย"`:** รันครบอัตโนมัติ `/verify` ➔ `/update` ➔ `git commit & push` ➔ `npm run deploy` ขึ้น GitHub Pages ทันที
