---
description: Mandatory verification checklist after every code change
---

# ✅ Post-Edit Verification Checklist

> **ต้องตรวจสอบทุกครั้งหลังแก้ไขโค้ด** — หากข้อใดเสียหาย ต้องแก้ไขก่อน commit
> รายการด้านล่างเป็นเกณฑ์ที่ต้องตรวจ ไม่ใช่หลักฐานว่าผ่านทุกฟังก์ชันแล้ว ต้องระบุวิธีตรวจและขอบเขตผลจริงเสมอ
> ผลอ้างอิงล่าสุด: **v26.12.19 — ปรับการ์ดรายการที่จองแล้วเป็นสีเขียวมรกตจัด (Vivid Emerald) ในธีม Manowzab Lime Dark Command System — 2026-12-30 (Web 63 Files / 1,283 Tests + Production Build ผ่านครบ)** ดูผลตรวจด้านล่าง; ผลอ้างอิงย้อนหลังดู [release report v5.4.20](../../docs/release-5.4.20.md) และ [v5.4.17](../../docs/release-5.4.17.md)

---

## 🔌 1. การเชื่อมต่อ YouTube Live

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 1.1 | `connectVideo(videoId)` | `src/composables/useYouTube.js` | เชื่อมต่อ YouTube Video + เริ่ม polling แชท + นับผู้ชม |
| 1.2 | `disconnect()` | `src/composables/useYouTube.js` | ตัดการเชื่อมต่อ หยุด polling ทั้งหมด |
| 1.3 | `smartFetch(url)` | `src/composables/useYouTube.js` | Round-Robin API Key — key หมดโควตาต้องหมุนไป key ถัดไปอัตโนมัติ |
| 1.4 | `updateViewerCount(videoId)`, Viewer Stats Sync & Fast Stream-End Detection | `src/composables/useYouTube.js`, `src/utils/viewerStatsUtils.js`, `src/services/YouTubeLiveChat.js` | อัปเดตและซิงค์ยอดคนดูสด/สูงสุด (`peakViewers`)/ยอดดูรวม (`viewCount`) ไปที่ `system/viewerStats` และ `history/{videoId}` ทุกเครื่อง (พร้อม one-shot fallback สำหรับไลฟ์ที่จบแล้วใน `App.vue` + ป้าย pill 60fps ใน `Header.vue`); เมื่อ `YouTubeLiveChat` พบ `data.offlineAt` หรือ `liveChatEnded`/`liveChatNotFound` ต้องเรียก `onChatEnded` กระตุ้น `triggerFastStreamEndCheck` ทันที (สูงสุด 3 รอบห่าง 5 วินาที) |

---

## 💬 2. ระบบประมวลผลแชท

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 2.1 | `processMessage(item)` | `src/composables/useChatProcessor.js` | วิเคราะห์แชทแล้วจัดประเภท: ซื้อ/ยกเลิก/ถามคำถาม/แจ้งส่ง/แชททั่วไป |
| 2.2 | Regex Patterns (ทั้ง 9 แบบ) | `src/composables/useChatProcessor.js` | รองรับ: Multi-Buy, Pure Number, Explicit, Polite, Dash, Customer Name, Admin Proxy, Cancel, Implicit |
| 2.3 | `thaiToArabic(text)` | `src/composables/useChatProcessor.js` | แปลงเลขไทย → อารบิก (เช่น "๕๖" → "56") |
| 2.4 | Admin Proxy | `src/composables/useChatProcessor.js` | แอดมินจองให้ลูกค้าได้ ทั้ง "26 พี่อ้อย" และ "พี่อ้อย 26" |
| 2.5 | Admin Proxy Cancel, Multi-Cancel & Safety Guard | `src/composables/useChatProcessor.js`, `src/utils/chatParserUtils.js` | รองรับยกเลิกเดี่ยวและหลายรหัสพร้อมกัน ("ยกเลิก 12 15", "12 มะระ ยกเลิก", "12 15 มะระ ยกเลิก", "มะระ ยกเลิก 12", "ยกเลิก 12 มะระ"), ห้าม Fallback เป็น `null` (Wildcard) เมื่อแอดมินระบุชื่อลูกค้าไม่ตรงกับเจ้าของรหัส, บล็อกเงื่อนไขหลอก (`conditionalCancelGuardRegex`) และใช้ `!isMultiBuyBlocked()` ป้องกัน `multiBuyRegex` แย่งจับประโยคยกเลิก/ขอดู/ถามไซส์ที่มีเลขหลายตัว |
| 2.6 | Buy vs Question/Try/Price Disambiguation | `src/composables/useChatProcessor.js`, `src/utils/chatParserUtils.js` | อนุญาตจองเมื่อระบุสีหรือคำชม ("สีขาว34ค่ะพี่นัน", "ไม่ต้องลองก็ได้12"), บล็อกคำบ่นไซส์ (`negationGuardRegex` เช่น "40 ใส่ไม่ได้"), บล็อกตัวระบุราคา/ลักษณนาม ("ตัว 100"), และบล็อกคำบอกจำนวน (`quantityUnitRegex` เช่น "4ชิ้น", "3สี") |
| 2.7 | Admin Notes Parity, Date Mismatch Sync & Clean Shipping Name | `src/composables/useChatProcessor.js`, `src/utils/chatParserUtils.js` | สกัดชื่อลูกค้าสะอาดจากคำสั่งแจ้งส่ง ("วิระวัลย์ รวมยอด" ➡️ "วิระวัลย์"), ใช้ `isAdminSizeSelectionNote()` ร่วมกันทั้ง 2 ไฟล์สำหรับ Admin Notes ("อำไพ เอาตัวอก56", "3xl อำไพ", "เสื้อเชิ้ต อก56 สมฤทธิ์"), และส่งข้อความขึ้น Firebase เสมอเมื่อพบ `isDateMismatch` เพื่อไม่ให้แชทหายจากหน้าจอ |
| 2.8 | Strict Self-Name Auto-Learn Hardening (`extractCustomerSelfName`) | `src/utils/chatParserUtils.js` | บล็อกคำสนทนา/คำบ่น/คำทักทาย ("สวัดดีค่ะ", "ใข่ค่ะ", "เก่าค่ะ", "สบายดีค่ะ", "ลายดอก", "ตัวเล็กๆ", "เมื่อคืน", "บ่") ไม่ให้จำเข้าเป็นชื่อลูกค้า แต่ยังคงจำชื่อแนะนำตัวจริง ("บุญญาภาค่ะ", "40 บุญญาภา", "ต่าย") ผ่านตัวอย่างที่ระบุ โดยไม่รับประกันชื่อทุกรูปแบบ |
| 2.9 | Backdated Orders / Yesterday Debt Notes Audio & Extraction Invariant | `src/composables/useChatProcessor.js`, `src/utils/chatParserUtils.js`, `src/services/TextToSpeech.js` | รองรับการจองย้อนหลัง/โน้ตยอดเมื่อวานทั้งแบบชื่อนำหน้าและรหัสนำหน้า ("มะระ 39 เมื่อวาน", "39 เมื่อวาน มะระ", "ของมะระ 39 เมื่อวาน", "หนิง เมื่อวาน 41 43"): ต้องไม่งัดตัดสต็อกของไลฟ์สดปัจจุบัน, ต้องส่งขึ้น Firebase พร้อมเล่นเสียงครบทั้ง SFX chime และ TTS อ่านออกเสียง (`sfxType: isNewCustomerChat ? 'bell' : 'success'`, `ttsText: isVoiceChat ? '' : ttsMessage`), และ `ttsService.speak()` ต้องตัดชื่อลูกค้าที่ซ้ำกันตรงต้นข้อความเพื่อไม่ให้อ่านชื่อเบิ้ล 2 ครั้ง |
| 2.10 | October 20–24, 2569 CSV Log Regex Hardening (`ยกเริก`/`ยอเลิก`, `ไม่รับ+เลข`, `บอก`/`ดอก`/`คอกลม`, `ส่งรูป`, Garment/Question Admin Notes) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js` | รองรับคำพิมพ์ผิดยกเลิก ("64ยกเริก", "ม้นบางยอเลิกก่อน") และ "ไม่รับ25นะคะ"/"นาวพี่ไม่เอา38" เป็น `CANCEL_ITEM`, บล็อกเงื่อนไขรอยเปื้อน ("ผ้าเปื้อนก็ยังไม่เอา..."), รองรับการจอง ("พี่เอาใบที่120", "ใช่คะ25", "70นาว"), ป้องกันคำที่มี "อก" ("บอก", "ดอก", "คอกลม", "ออก", "นอก") ไปติด `questionRegex`, ป้องกัน "ส่งรูป"/"พรุ่งนี้ส่งรูป" ไปสร้างรอบส่งพัสดุ, และรองรับโน้ตแอดมินที่ลงท้ายด้วยชื่อลูกค้า ("กางเกงยีนส์ กุญสิญา", "ลายเขียวๆ กุญสิญา", "21 อกเท่าไหร่ สมฤทธิ์", "66 อกเท่าไหร่ วรรณี เบญ") |

| 2.11 | Shared request guards | chatParserUtils.js, useChatProcessor.js | คำถามฝาก/ส่ง/ปลายทางไม่เขียน readiness/history/date; คำถามยกเลิกและโน้ตที่หลุดจองไม่ยกเลิกรายการ ใช้ helpers ร่วมกันทั้ง parser/processor |
| 2.12 | Hold and explicit cancel IDs | chatProcessorLogRegression.test.js | ยังไม่ส่งวันเสาร์/ฝากไว้ก่อนแต่ส่งพรุ่งนี้ไม่ตั้ง deliveryDate; คืน15/ถอน15/สละสิทธิ์15 ต้องยกเลิก 15 ไม่ใช้รายการล่าสุด; คง owner/blacklist/transaction guards |
| 2.13 | Number and name boundaries | chatLogRegression.test.js | พุง54/เอา54นิ้ว/รับ31ตัวไม่ตัดเลขบางหลักมาจอง; ได้คะ43/เอาๆ6 จองได้; คำขอลอง/เงื่อนไขจริงไม่จอง; ตัดขอบ/แอดใด้แล้วไม่เรียนเป็นชื่อ; เลขไทยและ zero-width ให้ intent เดียวกัน |
| 2.14 | First batch and video switch | chatProcessorLogRegression.test.js | enqueue หลายข้อความก่อน reset ครั้งแรกแล้วทำครบตาม timestamp; ทุก Promise ต้องจบ; queued old-video ไม่เขียนใน new-video; ห้ามล้าง active batch ใน processSingleMessage |
| 2.15 | Reviewed corpus and Smart Answer | reviewedChatCorpus.test.js, smartAnswerLogRegression.test.js | replay ครบ 307 แถวด้วยวันที่คงที่และ expected labels ที่ตรวจทาน แยกจาก actual processor side effects; รองรับไซด์/พุง/กี่ตัวแลว/COD และไม่ใช้สัดส่วนเป็น item ID; ไม่เก็บ raw IDs/contact ใน Git ไม่ตีความผลผ่านว่า accuracy 100% |
| 2.16 | Oct 31 – Nov 7 CSV Log Regex Hardening (`คนส่ง`/`พิมพ์ส่ง`, `ยังไม่ต้องแพ็ค`, `:emote:` stripping, `ADMIN_NAME_FIRST_QUESTION_NOTE_REGEX`) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/utils/smartAnswerUtils.js` | ป้องกัน `คนส่ง`/`พิมพ์ส่ง` ไปติด `SHIPPING`, รองรับ `ยังไม่ต้องแพ็ค` เป็น `holdRegex`, แยก `พร้อมโอน โอนทางไหนค่ะ` เป็น `QUESTION`, รองรับคำถามภาษาถิ่น/คำถามฝากถาม (`ขายให่แม่มัย`, `52ยายใส่ดัยบ่อนาง`, `65 นะคะคุณอ้อยถามว่า 65`), รองรับการจองที่มีสีคั่น/อีโมจิ YouTube ยาว (`77สีขาวค่ะ 60`, `สนใจรายการที่9`, `ปุยฝ้ายอยากได้เสื้อตัวเบอร์ 5 นะคะ:emote:...`), รองรับโน้ตแอดมินชื่อนำหน้าถามอก (`วาสนา แก้วใหญ่ 31 อกเท่าไหร่`) และพิมพ์ผิดขอลอง (`ลอฃ`), และบล็อกวลีสนทนา (`รอก่อนคะ`, `จอบเบิ่งอยู่เด้อ`, `สไปรท๋ออกมาเลย`, `รับจร้า`) ไม่ให้จำผิดเป็นชื่อลูกค้า |
| 2.17 | Zero Price Announcement Chat & Mute Price TTS Invariant | `src/stores/chat.js`, `src/components/ChatPanel.vue`, `src/composables/useChatProcessor.js` | ข้อความตรวจจับราคา/AI ตั้งราคา (`isPriceAnnouncementMessage`, `isVoiceChat`) ต้องอัปเดตราคาเข้าสต็อกอย่างเงียบเชียบ (Silent Update), ต้องไม่ส่งเสียง TTS หรือ SFX เด็ดขาด, และต้องถูกซ่อนจากหน้าต่างแชตทุกแท็บ 100% |
| 2.18 | Archived & Nov 8–21 Chat CSV (23 files), YouTube SBV/SRT (14 files) & AI Price Detector Regex Hardening (`v1.4.3`) | `src/utils/chatParserUtils.js`, `src/utils/smartAnswerUtils.js`, `live-product-capture-ai/src/engines/*`, `tests/test_nov15_logs_regression.py` | แชท: ป้องกัน `เอ็นดู`/`ดูซี`/`ดูเหมือน`/`รอดู`/`ให้ดู`/`ดูนาน`/`ดูทุกวัน`/`ดูใหม่`/`ดูวันนี้`, กัน `"จะยกให้พี่สาว"` และคำถามลงท้าย `เหรอ`/`หรอ` (`"นาวไม่เอาตัวหลุดมาขายเลยเหรอ"`) จาก `CANCEL_LATEST`, กัน `price-guard` ไม่ให้บังคำถาม (`"ที่ตัวละ20อกเท่าไรค่ะ"`), กัน `"ดู"`/`"โอ"`/`"อ่าน"`/`"รับทราบค่าา"`/`"พี่รับค่ะ ที่"`/`"ใส่ด้วย"`/`"ไม่ใช้แม่"`/`"หราาาา"`/`"น้ำตกที่ไหน"`/`"จะคอยตาม"`/`"ใบ่หายไป"`/`"ใช่ค่ะ"`/`"อ่านด้วย"`/`"จะเอฟต่อ"` ออกจากชื่อลูกค้า, รองรับ `"พี่รับค่ะ ที่2"` เป็น `explicit-keyword` และ `"มะระ สั่งเสื้อสีขาว 2 ตัว"` เป็น `ADMIN_NOTE`, แยก `"รอดูไลฟ์พรุ่งนี้ก่อน...ส่งทีเดียว"` เป็น `hold-keyword`, กัน `"ใหม่"` (`ใหม(?![่้๊๋])`) ออกจาก `QUESTION`, รองรับ `สีอาไร`/`ขายไม่ค่ะ`/`อีกไม่ค่ะ`/`ซักยังนาว`; และ AI จับราคา `v1.4.3`: กันเลขซ้ำล็อกตัวเอง (`20 20`/`40 40`), กันไซส์ US (`18 20 คือไซส์ 2 XL`), กันช่วงอกทั้งขาขึ้นและขาลง (`38 40 ยาว 23`, `42 40`, `40 38`, `5 3 6 40 ค่ะ`, `วัดตึง นาผ้า ได้ 54`), กันจำนวนผู้ชม (`10 20 11 ท่าน`), กันค่าส่งแบบตัดคำเว้นวรรค (`ค่า ส่ง กรณี โอน เงิน 40 บาท`), แปลง `อ 6 40`/`อ 640` เป็น `อก 40`, กันรหัส ASR หลอมรวมกระโดด `> 120` (`#196`/`#246`), กันข้าม `สุดท้ายแล้วนะ`, กัน sold recap (`เอ็ป แล้ว ตัวละ 20 บาท`), แปลง CJK/Whisper (`四 สิบ 六 สิบ`, `แบ่สิบ`, `80 7 80`, `CARDINAL_WORDS_REGEX` `(?!\s*สิบ)`), กรอง `100%`/`รหัส 60`/`ที่ 31 ค่ะ อก 56`, และห้าม rejected Jump-Guard ปิดรายการค้าง |
| 2.19 | Nov 22–23 Chat CSV (`6w97OPxsank`), YouTube SBV & Chrome Live Caption Hardening (`v1.5.1`) | `src/utils/chatParserUtils.js`, `src/__tests__/chatLogRegression.test.js`, `live-product-capture-ai` (`product_parser.py`, `price_resolution.py`, `live_stream_detector.py`, `test_chrome_caption_reader.py`) | แชท: รองรับคำเชื่อมจองหลายรายการ `และ`/`เเละ`/`กับ`/`กะ` (`"รับ12เเละ13"` ➔ `[12, 13]`), กัน `"สีเำหลัง64พี่ใส่ได้ไหคะ"` เป็น `QUESTION`, กัน `"พี่ขอดูไปเรื่อยๆก่อนค่ะ"` และ `"พรุ่งนี้ส่งรูปให้พี่ดูด้วย"` ออกจาก `TRY_ITEM`/`QUESTION`, กรอง `"พึ่งเข้ามา"`/`"นี่ค่ะ"`/`"ของพี่จ่ายวันนี้หมดเลยแต่ฝากไว้ก่อนค่ะ"` ออกจากชื่อลูกค้า; AI จับราคา `v1.5.1`: รวมหลักสิบแยก Chrome (`16 8 10` ➔ `16 80`, `5 7 6 10` ➔ `57 60`), แปลง `อบ 54` ➔ `อก 54` และ `4 7 6 40` ➔ `47 อก 40`, กัน `ประมาณ 38 40`, กันกระโดด `+25` (`รายการที่ 98`), จับ `780` ต่อจาก `#6`, และจำกัดช่วง `record_measurements` (อก 30–70 / ยาว 15–55) |
| 2.20 | Nov 25 Chrome Live Caption (`3xuQJPl0Wt8`), 4 YouTube SRT (`11/13/18/21-11-69.srt`) & Start-at-Item-1 Gate (`v1.5.5`) | `live-product-capture-ai` (`live_stream_detector.py`, `product_parser.py`, `price_resolution.py`, `test_chrome_caption_reader.py`) | **Start-at-Item-1 Gate** (`require_start_item_1=True` ค่าเริ่มต้น): รอ `"รายการที่ 1"` ก่อนเริ่มเปิดรายการ/ล็อกราคา (กัน `"20 100 บาท"`, `"20 ถึง 100 บาท"`, `"20 ไปจนถึง 100 บาท"`, `"รายการที่ 19"` ตอนเกริ่นเปิดร้าน + ปลดล็อกกลางไลฟ์อัตโนมัติเมื่อพบสต็อกเดิมใน Firebase หรือขายเรียงติดกัน 2 รายการชัดเจน); กัน `trailing_text` เก่าและ ASR compound inflation (`"รายการที่ 10 80 บาท"` + `"180 บาท"` คง `#10 = ฿80`); ย้าย `record_measurements()` หลังสลับรายการ + รองรับ `"31  31"` และลำดับถัดไป (`#29`, `#31`, `#52`, `#54`); กันรายการเลขเรียงช่วง 3 ตัว/เช็กว่าง (`"พิมพ์ให้หน่อย 15 20 25"`) และคง `pending_revision_for_item` สำหรับคำลดราคาแบบเปิด |
| 2.21 | Chrome Live Caption First-Class Menu `[1]` & Real-Log Price/Size Hardening (`v1.5.7`) | `live-product-capture-ai` (`run_live_launcher.py`, `chrome_caption_reader.py`, `measurement_resolution.py`, `product_parser.py`, `price_resolution.py`, `live_stream_detector.py`, `firebase_sync.py`, `live_status_monitor.py`, `test_chrome_caption_reader.py`) | เมนู `[1]` เป็น Chrome Live Caption (ค่าเริ่มต้นกด Enter) + auto-detect `system/activeVideo` + pre-flight check; แคช UIA primary node + หน่วงตัดเลขค้าง `1.35s` + ต่อเลขขาดครึ่งข้าม chunk (`396`+`0` ➔ `#39 = ฿60`); กัน `"ผ้าไม่ยืด <N>"` ติด `ยืดสุด`; กันคำแนะนำ `"อก 50 อัพ/บวก"` ทับอกจริง (`อก 56`/`อก 60`); รองรับ `65456`/`48648`/`3 5 6 4 8`/`อก 552`/`อก 5 สียาว 32`/`46 อก 46`; กันค่าส่งท้ายไลฟ์ (`พื้นที่พิเศษ/พื้นที่ห่างไกล/คิดยอดตามจริง` + `"50 บาท"` ทับ `#50`); และกัน `LiveEndMonitor` หยุด VOD-idle ขณะ `upcoming` |
| 2.22 | Nov 27 Chrome Live Caption & 7-Subtitle Regex Hardening (`v1.5.8`) | `live-product-capture-ai` (`thai_number_normalizer.py`, `measurement_resolution.py`, `price_resolution.py`, `product_parser.py`, `live_stream_detector.py`, `test_chrome_caption_reader.py`) | แยกคำเลขไทยติดกัน (`ยี่สิบเก้าหกสิบบาท`, `สี่สิบสองสี่สิบสี่`, `อกสามแปด40`), ใช้ `is_false_ok_compound()` จับ `"อก"` ติดคำไทย (`แบบนี้เลยอก 52`/`ไม่ยืดอก 48`/`คอตตอนอก 48`/`อกสักประมาณ 38`) โดยยังกัน `ลายดอก`/`บอก`/`ส่งออก`, ตัดช่วงอกเว้นวรรค (`48 อก 38 40`) กันหลุดเป็นราคา `฿40` โดยห้ามเติม `"อก อก"` ซ้ำ, รองรับ `_merge_cued_spaced_code` (`รายการที่ 1 4`/`1 7 80`/`1 3 6 5 4`), `ลายกันที่`, `14,80`, `4964850`, `อก 464 8`, `6 4 6 4 8`, `4 2 6 5 12`, `3 6 6 4 8`, `48 นะคะรอบอก 48`, `26 นะรอบอก 50`, `36 48 ยาว 32`, `49 รอบ 54 ยาว 294980`, รีเซ็ต non-standard `detected_price` (`3860 บาท`) ก่อนแยก compound, เพิ่ม `protect_existing=True` กันสเปกเดิมโดนทับหลังล็อกราคา (อนุญาตทวนรายการชัดเจนแก้ `อก <= 32`) + กู้รอบอกข้าม chunk (`อก`+`56`/`3840`) + `leading_bust_cont` หลัง `"ตึงหน้าผ้า"` |
| 2.23 | Nov 27 Live Chat CSV (`FI0KkbQ-DZE`) & 25-CSV Dash/Slash Multi-Buy + Self-Name Hardening (2026-11-28) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/__tests__/chatLogRegression.test.js`, `src/__tests__/chatProcessorLogRegression.test.js` | ใช้ `isSizeRangeText()` ร่วมกันทั้ง parser และ processor แยกช่วงอก (`32–65` ห่าง `<= 6` เช่น `52-54`/`42/44`/`อก 42-44`) ออกจากรหัสจองหลายตัว, รองรับ Multi-Buy และ Multi-Cancel แบบขีด/ทับ (`11-14`, `6/7`, `รับ 11-14`, `ยกเลิก 11-14`) พร้อมกันวันที่ล้วน (`27/11/69`) และเบอร์โทรขึ้นต้น `0` (`081-...`), รองรับ `เทาไร่`/`เทาไร`/`เท่าไร่` (`ห่นเทาไร่` ➔ `QUESTION`) และ `นาวใส่41` (`TRY_ITEM`), และบล็อกคำสนทนา/ปัญหาเน็ต/คำสั้น (`ห่นเทาไร่`, `ให้หลานสาวคะ`, `เน็ตเสีย`, `ทา`) ไม่ให้จำเข้า `nicknames/` |
| 2.24 | Nov 29 Live Chat CSV (`_rRO4IY6D5Q`) & Nov 28–29 AI Live Caption Regex Hardening (2026-11-30) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/utils/smartAnswerUtils.js`, `live-product-capture-ai` (`measurement_resolution.py`, `product_parser.py`, `price_resolution.py`, `test_chrome_caption_reader.py`) | แชทสด: รองรับคำพิมพ์ผิดแจ้งส่ง `ส(?:่ง|ง่)เ+ลย` (`สง่เเลยคะ`/`ส่งคะ`/`ส่งนะคะ` ในทั้ง `shippingRegex` และ `SHIP_NOW_REGEX` เพื่อ auto-schedule), รองรับ `39ด้วยนะ`/`39ด้วย`/`12นะ` ใน `numberWithPoliteRegex`, รองรับคำถามพิมพ์ผิด `อะไหร`/`ไฃร้` (`สีม่วงเบอร์อะไหรค่ะเอาค่ะ`, `ตัวข้างหลังเมื่อกี้ไฃร้อะไร`), รองรับ `50นาวพุงได้ไหมคะ` ใน `smartAnswerUtils.js`, และบล็อก `ใด้จ้า`/`สง่เเลยคะ` ไม่ให้จำเข้า `nicknames/`; ฝั่ง AI: จำกัดความกว้างช่วงอกไม่เกิน `+6` นิ้ว (กัน `อก 56-65`), เพิ่ม `ซับ`/`บ่` ใน `_OK_ALLOWED_PRECEDING_WORDS`, รองรับ `อบ 5 6`/`4 8 6 3 8 40 ยาว 25`+`4850`/`6 4 4 6 ยาว 28`/`6442 ความยาว 28`, และเลือก `promo_give_regex` ตัวสุดท้ายสำหรับแก้ราคาในประโยคเดียว (`ราคา 30 ราคา 80 บาท` ➔ `80`) |
| 2.25 | Dec 1–2 Live Chat CSV (`ebZYqhvcMr8`, `yOTK2YtXrPg`) & AI Live Caption/SRT Regex Hardening (2026-12-03) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/__tests__/chatLogRegression.test.js`, `src/__tests__/chatProcessorLogRegression.test.js`, `live-product-capture-ai` (`measurement_resolution.py`, `product_parser.py`, `live_stream_detector.py`, `test_chrome_caption_reader.py`) | แชทสด: รองรับ multi-buy/multi-cancel แบบจุดเว้นวรรค `\.\s+` (`18. 39 รับ 2 ตัวจ๊ะ` ➔ `MULTI_BUY [18, 39]`, `ยกเลิก 18. 39`) โดยยังกันทศนิยม `38.5`, ตัดคำลงท้าย `จ๊ะ`, รองรับชื่อลูกค้าท้ายคำสั่งแอดมินขอดู (`ขอดู 16 มะลิ` ➔ `ADMIN_TRY_NUM_SUFFIX_NAME_REGEX`), คง parity ทักทาย+แจ้งโอน (`สวัสดีค่ะน้องนาว พี่โอนยอดให้เรียบร้อยนะคะ...` ➔ `SHIPPING`), และบล็อก `โอเคค่ะน้อง`/`จัดไปพี่`/`มีปก` ออกจากชื่อลูกค้า; ฝั่ง AI: กันช่วงอกเว้นวรรคห่าง 1 นิ้ว (`อก 36 37` ➔ `อก 36`), แก้ `6446` ➔ `อก 44 46` (ไม่เป็น `40-46`), กัน fake `#56`/`#66` จาก `รายการที่ 5 6 5 6 ความยาว 31`/`รายการที่ 6 6 48 50 ยาว 31` และ fake `#80` จาก `รายการที่ 80 บาท`, รองรับ `360` (`#36=฿60`), `3-4656 ยาว 35`, `รอบ 654`, `648 50 ยาว 30`, `642 44 ยาว 24`, `660+`, `อก 60 บวก`, `รอบอก 5 56`, `หกสี่สิบสี่สองยาว`, แยก `ต่อไป <N>` ใน pre/post slice (`48 ราคา 60 บาทต่อไป 49`), ล้าง `pending_revision_for_item` ตอนเปลี่ยนรายการพร้อมกัน `เหลือ`/`ไม่ใช่` แบบไม่มีตัวเลข, บังคับ `has_price_word` ก่อนทับราคาที่ล็อกแล้ว, และกันสเปกข้ามรายการ (`18 อก 42` ขณะอยู่ `#20`) |
| 2.26 | Smart Product Image Capture v2 — Phase 0–1 (Studio ROI, YOLOv8n-pose ONNX, 3:4 Stamped Cards & Auto-Regen, 2026-12-04) | `live-product-capture-ai` (`smart_frame_selector.py`, `product_card_renderer.py`, `video_frame_buffer.py`, `live_stream_detector.py`, `run_live_launcher.py`, `test_smart_image_capture_v2.py`) | คัดเฟรมด้วย Studio ROI (ตัดแบนเนอร์บน `y < 0.305`) + Empty-Rack Rejection + YOLOv8n-pose ONNX (กันคน/แขนบัง/หันหลัง) + Stage A skin/time-spread shortlist + Cross-Item Visual Change & Primary-Plateau Anchor (กันภาพซ้ำและกันแย่งภาพตัวถัดไป) + Blur Gate; เรนเดอร์การ์ดครอป 3:4 (`600×800` WebP) แปะป้าย `วันที่`, `#เบอร์`, `ไซส์/อก/ยาว`, `฿ราคา` ด้วย `PySide6 QPainter` DirectWrite (ฟอนต์ Kanit ไร้สระลอย + ใช้ `QApplication` แบบ lazy ไม่ชน `QWidget`) พร้อมเก็บ `clean_3x4/` รีเจนทับอัตโนมัติเมื่อราคา/ไซส์เปลี่ยน, รองรับ 120s JPEG Ring Buffer (Live) และ 2-Pass Fast-Seek (Replay), Crash-Isolated 100% จากการจับราคา, และสลับเปิด/ปิดได้ด้วยปุ่ม `[C]` ใน Launcher |
| 2.27 | Capture Accuracy Flywheel — Phase 1 Telemetry, Contact Sheets, Hard-Case Freezer, Anti-Duplicate & Dec 4 Studio Vision Calibration (`v1.6.1`, 2026-12-05) | `live-product-capture-ai` (`capture_telemetry.py`, `smart_frame_selector.py`, `video_frame_buffer.py`, `product_card_renderer.py`, `live_stream_detector.py`, `scripts/backfill_session_images.py`, `scripts/analyze_capture_logs.py`, `tests/test_capture_telemetry.py`) | บันทึก Stage A/B Decision Trace (`trace_out` + `penalties`) ลง `capture_telemetry.jsonl`, สุขภาพสตรีมและ `caption_vs_video_drift_s` ลง `stream_health.jsonl`, สรุป KPI + ตรวจรูปซ้ำทุกคู่ (`detect_visual_duplicates`: `TS_COLLISION`, `ADJACENT_VISUAL_DUP`, `CROSS_VISUAL_DUP`) ลง `capture_summary.json`, สร้างภาพฟิล์มสตริป `contact_sheets/` และแช่แข็งเฟรมดิบเฉพาะตัวติดธงลง `hard_cases/` (cap 15 ตัว/ไลฟ์ พร้อม `prev_winner.jpg`); ป้องกันรูปซ้ำและการคัดเฟรมเพี้ยนจากการจูนไลฟ์ 2 & 4 ธ.ค. 69: เรียงลำดับตาม `start_ts` + หน้าต่างไม่ทับซ้อน + `extra_prev_fps` + `min_pts` floor, เกณฑ์ `box_skin >= 0.072 & box_smooth_skin >= 0.045` กัน YOLO หลอนเสื้อบนไม้แขวนเป็นคน, `compute_smooth_skin_ratio()` กันผ้าสีเบจ/ลายเสือ/ลายดอกติด `skin_pen`/`closeup_seller`, เกณฑ์ `wall_gx < 12.5 & strip_color_spread >= 6.0` กันเสื้อสีเทา/ลายจุดติด `is_empty_rack`, Gaussian blur `(9,9)` ใน `_calc_stability()` กันลายดอกแกว่งลมเบาๆ ติด `st=0.00`, เกณฑ์ `closeup_holdup_tail` + `plateau_anchor` (`win_span >= 14s`), ตัดเฟรมซ้ำ Stage B shortlist (`<= 12` เฟรม, เร็วขึ้น ~2 เท่า) + เขียน checkpoint ระหว่างไลฟ์สดแบบ atomic ทุก 5 ตัวกันปิด `[X]`, บังคับ Replay Pass 2 โหลด MP4 (`-N 8`) + `ensure_seekable_mp4()` (`ffmpeg -c copy -movflags +faststart` กัน `WebM DASH` seek พัง), อัปเกรด `gallery.html` เป็นหน้า Audit 1 คลิก, และ `analyze_capture_logs.py` รองรับ `--pull-firebase` / `--replay` / `--apply-labels` (`151/151` tests ผ่าน) |
| 2.28 | Dec 4–7 Live Chat CSVs (`in0SvwUf_aY`, `yx--YlVcMGg`, `O9bn2RIHE_A`) & AI Live Caption/SRT Regex Hardening (2026-12-08) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/__tests__/chatLogRegression.test.js`, `src/__tests__/chatProcessorLogRegression.test.js`, `live-product-capture-ai` (`measurement_resolution.py`, `product_parser.py`, `live_stream_detector.py`, `test_chrome_caption_reader.py`) | แชทสด: ล้างสระ/วรรณยุกต์ไทยหลงติดหลังเลข (`13ิ พี่กวาง` ➔ `SINGLE_BUY #13` `พี่กวาง`), รองรับ `เอาแค่ 22`/`รับเฉพาะ 22` พร้อมกรอง `cleanName` ใน fallback แอดมินผ่าน `sanitizeAdminCustomerName` (ไม่สร้างลูกค้าปลอม `แค่`), ตัดคำท้าย `เอาอยู่`/`รับอยู่`/`ยังเอา`/`ยังรับ` (`9 อิ๋ว เอาอยู่` ➔ `adm="อิ๋ว"`), รองรับ `มะลิ ใส่38ให้ดูหน่อย` (`TRY_ITEM #38`, `adm="มะลิ"`), `สายเดี่ยวสีดำ มะระ` (`ADMIN_NOTE`, `adm="มะระ"`), และ `ADMIN_NAME_FIRST_QUERY_NOTE_REGEX` (`มะลิ ทั้งหมดกี่บาท`, `มะลิ มีเดรสสายเดี่ยวอีกไหมสักตัว`, `มะลิ ขอดูที่มะลิเอฟไว้หน่อย 3ตัว`), และกันคำสนทนาปลอม (`น่าจะเล็ก`, `แค่`, `เฉพาะ`, `หน้าจอ`, `หมุนจอ`, `ตัวเท่าไร`, `แบบเดียวกัน`) ออกจากชื่อลูกค้า; ฝั่ง AI: กันเกริ่น `"ไปเลข 1-50"` จาก `INTRO_SHIPPING_GUARD_REGEX`, กัน `combined_text` (`prev_trailing`) ขโมยราคาตัวเก่ามาทับตัวใหม่ (`is_new_item_only_in_raw`), บังคับช่วงอกเว้นวรรคห่างเลขคู่ `(b_max - b_min) % 2 == 0` (กัน `อก 40 45`), รองรับ `อก 55 2` ➔ `อก 50 52`, `50 + 5 2`/`10 + 54`, `ยาว 3 4` ➔ `ยาว 34`, ปรับ `is_natural_next` ให้ตรวจ `current_item < detected_item <= current_item + 2`, และแยก `ต่อไป[^\d]{0,15}?<N>` + `<N> นะอก` (ขณะ `awaiting_price`) พร้อมเช็ก `pre_belongs_to_detected` และ `outgoing not in locked_prices` |
| 2.29 | Dec 8–13 Live Chat Safety & Regex Hardening Waves 1–5 (Cancel Isolation, Shipping Dates/Questions/Negations, Live-Switch Race Guard, `อก`/Try/Admin Guards, Multi-Item Smart Answer, 2026-12-14) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/stores/stock.js`, `src/utils/smartAnswerUtils.js`, `src/__tests__/chatSafetyWaves.test.js`, `src/__tests__/bugAuditRegression.test.js` | **Wave 1:** รองรับ `#`/`รายการที่`/`ตัวที่`/`เบอร์` และ `และ`/`กับ`/`กะ` ในคำสั่งยกเลิก + ตัดรหัสซ้ำ (`[ADM] ยกเลิก 12 12` ไม่ลบคิวถัดไป), จำกัด `canAutoCancelLatest()` เฉพาะคำยกเลิกไร้ตัวเลข (`ยกเลิก 999`/`0` ไม่ลบ `#99`), กัน `ไม่ยกเลิก`/`เน็ตหลุด`/`โอนผ่านธนาคาร`/`ถ้าหลุดรับ 15`/`ไม่รับปลายทาง`/standalone `ผ่าน` และพัก `จอง 15 ไม่เอา 12`; **Wave 2:** กันคำถาม/ปฏิเสธตั้งวันส่ง (`ส่งวันนี้ไหม`/`ไม่ส่งวันนี้`/`ยังไม่พร้อมส่ง`/`ยังไม่ได้ส่งเลย`/`ยังไม่ได้โอน`), แยก `isHoldOnlyRequest()` + `HOLD_RELEASE_SHIP_REGEX` (`รวมที่ฝากไว้แล้วจัดส่งได้เลย`) + `isReadyToShipSignal()` (กัน `ยอดเยี่ยม`/`พร้อมดูแล้ว`/`ค่าส่ง 50 บาท`/`ส่งในไลท์ให้พี่ดู`/`ที่อยู่ราวด้านหลัง`/`ได้รับสินค้าแล้ว`), พาร์สวันส่ง `parseShippingDateFromMessage()` (`dd/mm`, `dd/mm/yyyy`, ปฏิเสธ `31 ก.พ.`, กัน `12 ชุด`/`ส่งแค่14ตัวก่อน`), คง `labelPrinted` เมื่อวันส่งไม่เปลี่ยน + แจ้ง error เมื่อเขียนพัง, และ `extractCombinedBuyAndShip()` จองก่อนส่ง (`รับ 15 ส่งเลยค่ะ`); **Wave 3:** ส่ง `sessionVideoId` ถึง `stockStore.processOrder`/`processCancel`/`updateStockSize` และหยุดทันทีเมื่อสลับไลฟ์กลางลูป; **Wave 4–5:** แปลง `(?<!กระ)เเ(?!(?:ลย|ป๋า))` ➔ `แ`, ขยาย `tryRegex` (`ใส่...ให้พี่ดู`) + แยก `isTryRequest()` (`รายการที่ 12 ใส่ให้พี่ดูหน่อย`) + ขึ้นแท็บ `คำถาม`, แก้ `อก` ชน `เมื่อกี้`/`เสื้อกล้าม`/`พระเอก`/`คอกว้าง` และ `โล` ชน `โลด`, กัน `15 นาที`/`15 วัน`/`ยาว-28`/`ขอคิวต่อ`/`เอาเสื้อกล้าม` สร้างชื่อปลอม, รองรับ `รับ 12,15ค่ะ`/`12 15ค่ะ` + รายงานผลจริงตามสถานะ store, บังคับ `sanitizeAdminCustomerName` ทุก fallback แอดมิน, รองรับ `[ADM] อิ๋ว แถม`/`พี่กวาง ... ยังอยู่ไหม`/`18 ขอดูหน่อย มะระ`, กัน `สวัสดืค่ะ`, รองรับ Smart Answer หลายรหัส (`17,18 อกเท่าไรคะ`), และตรึงเวลาใน `bugAuditRegression.test.js` (`47` ไฟล์ / `1,132` tests ผ่าน) |
| 2.30 | Dec 8–13 AI Image Capture & Price/Size Audit Upgrades Waves 1–3 (`v1.6.3`, 2026-12-14) | `live-product-capture-ai` (`product_parser.py`, `measurement_resolution.py`, `price_resolution.py`, `live_stream_detector.py`, `smart_frame_selector.py`, `video_frame_buffer.py`, `capture_telemetry.py`, `r2_uploader.py`, `tests/test_dec8_13_audit_upgrades.py`) | **Wave 1 (Price/Size):** แปลง `ตัวที่ <price> บาท` ➔ `ตัวนี้ <price> บาท` (กัน fake `#60`), แปลง `(?<!คอ)ปก` หน้าเลขอก ➔ `อก` (กัน `#44=฿50` โดยคง `คอปก`), รวมช่วงอก 4 หลัก `"อบ 5 4 5 6"`, จำกัด `customer_fit_prefix_regex` เป็น `คุณแม่(?:เรา|ที่)`, กัน `is_stepped_item_list`/`CUSTOMER_ROLLCALL_REGEX` ทิ้งบรรทัดมีสเปก, กัน ASR compound inflation (`17 180` ➔ `80`, `5 300 1` ➔ `100`) + `is_correcting_inflated_price`, รองรับเลขโดดลำดับถัดไป (`23`/`35`/`3560`), รีเซ็ต `trailing_text = post_slice[-35:]` ตอนแยก mid-chunk cue, และเพิ่ม `last_orphan_details` pre-item measurement carryover (4 ไลฟ์จริง `0 Gaps` ทั้งหมด, 13 ธ.ค. อกครบ 100%); **Wave 2 (Selector/Telemetry):** เพิ่ม `PoseAnalysis.person_reason`/`yolo_reason` ไม่นับ `back_turned*` เป็น `YOLO_SUSPECT_FP`, เพิ่มสาขา `is_empty_rack` รองด้วย Sobel anisotropy `gx >= 68 & gx_gy_ratio >= 1.55` จับราวว่างเสาไม้บัง `4/4` โดย `0/216 FP`, จูนน้ำหนักเน้น sharpness/stability + โทษเบลอหนัก + soft `sim_prev` 0.82–0.86 + Stage-A shortlist `4+4+4 <= 12`; **Wave 3 (Buffer/Stream/R2):** อัปเกรด Ring Buffer เป็น `2.0 fps × 180s` + paired-neighbor sampling + Early-Item Anchor Snapshot, แยก `waiting_for_stream` ออกจาก `stream_reconnect`, และบันทึก `last_upload_ms` จริงของ R2 (`178/178` tests ผ่าน, 13 ธ.ค. Hard-Case Replay `Improved=7`) |
| 2.31 | Dec 14–17 Live Chat CSVs (`rfaEjZxohHw`, `o5oJh22fxYM`, `Knkgi0NRFMk`) & AI Price/Size Regex Hardening Waves A–C (2026-12-18) | `src/utils/chatParserUtils.js`, `src/composables/useChatProcessor.js`, `src/__tests__/chatLogRegression.test.js`, `src/__tests__/chatProcessorLogRegression.test.js`, `live-product-capture-ai` (`product_parser.py`, `price_resolution.py`, `measurement_resolution.py`, `live_stream_detector.py`, `tests/test_dec8_13_audit_upgrades.py`) | **Wave A–B (แชทสด):** กันปฏิเสธ `"52พี่ไม่ได้เอฟนะ"`/`"พี่ไม่ได้เอฟ 52"` (`negationGuardRegex`), ขยาย `...ไม่(?:คะ|ค่ะ)` (`"17 กับ 35 แบบเหมือนกันไม่ค่ะ"` เป็น `QUESTION` ไม่ตัด Multi-Buy), ขยาย `isSizeRangeText()` กันช่วงอกมีคำต่อท้าย (`"44-46 พี่ได้คะนาว"`), รองรับคำถามพิมพ์ผิด `"19 ยืดใหม่คะ"`/`"ผ้ายืดใหม่คะ"` ไม่จองและไม่จำชื่อปลอม `"ยืดใหม่"`, รวมคำเลื่อนส่งเทศกาล/อนาคต (`หลังปีใหม่`/`ปีหน้า`/`เดือนหน้า`/`อาทิตย์หน้า`/`สัปดาห์หน้า`/`หลังสงกรานต์`) เป็น `holdRegex` (`"ขอส่งหลังปีใหม่นะค่ะ"` = HOLD ห้าม auto-ship!), รองรับตัวคั่น `+` ใน Multi-Buy (`"38 และ42และ 48_7+15+19+27+32"` ➔ จองครบ 8 รายการ), รองรับ `"รับค่ะ///26ดูชัดๆๆ"` (`EXPLICIT_BUY_VERB_ANCHOR_REGEX` + `explicitBuyRegex`), กัน `แอบดู` จาก `tryRegex` + รองรับ `รอง...ไห้ดู`, บล็อกคำขึ้นต้น `^(?:ไม่|และ|แต่|หรือ|กับ|กะ|ส่วน|รวม)` และ `ไม่เท`/`เสือคลุม`/`ตัวไหน` จากชื่อเล่น, รองรับ `"ตัวไหนคะ"`/`"ใช่ 13 ป่ะ"` เป็น `QUESTION`, และ `ADMIN_TRY_DESC_SUFFIX_NAME_REGEX` (`"ขอดูฟรีไซส์ที่คู่กับสีเขียว ประนอม เปรมปรีดา"`); **Wave C (ฝั่ง AI):** แยก ASR หลอม `"รายการที่ 58 580"` ➔ `"รายการที่ 5 80"` (ลบ fake `#58` 14 ธ.ค.), รองรับราคาซ้ำหลอม `"760 60"` ➔ `฿60` (กู้ `#37` 16 ธ.ค.), และเพิ่ม `bust_fit_fallback_regex` (`"อกประมาณ 48 ใส่ได้ค่ะ"` กู้ `#52` 16 ธ.ค. โดยห้ามทับอกเดิม) — ผ่านครบ Web **48/48 ไฟล์ / 1,150/1,150 tests** + AI **179/179 tests** |
| 2.32 | Dec 22–23 Live Chat CSVs (`wic-JB5U2o4`, `JHVBoY_9xRU`) Structural Self-Name Guard & Cancel Typo Hardening (2026-12-24) | `src/utils/chatParserUtils.js`, `src/__tests__/chatLogRegression.test.js`, `src/__tests__/chatProcessorLogRegression.test.js` | เพิ่ม `SELF_NAME_STRUCTURAL_BLOCK_REGEX` (กันคำลงท้าย `แล้ว`, คำคุณศัพท์ไซส์+`ไป` เช่น `ใหญ่ไป`/`ยาวไป`, และคำลากเสียงซ้ำ `>= 3` ตัว เช่น `เลอออ`) + กลุ่มคำติดตาม/ชม/บอกลา (`ติดตาม`, `กดติดตาม`, `งาม`, `คนงาม`, `เลอเริ่ด`, `เริ่ด`, `ปัง`, `ฝันดี`) ป้องกัน auto-learn ชื่อปลอม (เช่น `"ติดตามแล้วค่ะ"` ➔ 0 writes ลง `nicknames/`) โดยยังรักษาชื่อจริง 10/10 จากทั้ง 39 CSV (`กำไล`, `จรีพร`, `บัวใข`, `ตาล`, `บุญทรัพย์`); รองรับคำพิมพ์ผิดยกเลิก `ยกเลิ(?=\d|\s|$)` (`"ยกเลิ17"` ➔ `CANCEL_ITEM #17` ไม่จองซ้ำ), รองรับคำลงท้ายสุภาพใน `ADMIN_SHORT_NOTE_REGEX` (`"วาสนา แก้วใหญ่ รับค่ะ"` ➔ `ADMIN_NOTE`), และรองรับคำถามส่งของลงท้าย `ยังคะ/ยังค่ะ` (`"น้องนาวส่งเสื้อให้พี่ยังคะ"` ➔ `QUESTION` `shipping-inquiry`) |
| 2.33 | Admin Proxy Shipping Chat Preservation & `nameToUidMap` Dual-Key Alias Collapse (2026-12-27) | `src/composables/useChatProcessor.js`, `src/__tests__/chatProcessorLogRegression.test.js` | รวมคีย์ `UC...` + `@handle` ของลูกค้ารายเดียวกันใน `nameToUidMap` ไม่ให้ตีเป็นชื่อซ้ำ (`null`) ทำให้คำสั่งแอดมิน `"สมฤทธิ์ ส่งเลย"` ตั้งรอบส่งได้จริง และหากพบชื่อซ้ำ 2 บัญชีจริงให้ข้ามเฉพาะ auto-ship โดย **ห้าม `return` ก่อน `chatStore.sendMessageToFirebase()`** เพื่อไม่ให้ข้อความแชทสดหายจากหน้าจอ |
| 2.33 | Dec 18/23/24 AI Phantom-Item Domino Chain (`#56 ➔ #70 ➔ #66`) & Recap Forward-Jump Guard Hardening (2026-12-25) | `live-product-capture-ai` (`product_parser.py`, `live_stream_detector.py`, `tests/test_dec24_phantom_guard_regression.py`) | อุดช่องโหว่ 4 จุดหลัก + 2 โบนัส: (1) ขยาย `_merge_cued_spaced_code` + post-cued bust merge ให้ `"รายการที่ 5 6 4 8 5 10 ยาว 28"` แปลงเป็น `#5 อก 48-50 ยาว 28` แทน `#56`, (2) ห้ามเชื่อมข้ามท่อน `<cue> <digit>` + `0 บาท` (`"รายการที่ 7"` + `"0 บาท"` ไม่เป็น `"รายการที่ 70 บาท"`) และขยาย guard `รายการที่ <ราคา> บาท` ให้ตรวจทั้ง `norm_text` และ `norm_combined`, (3) เพิ่ม `_merge_stuttered_spaced_code_price` (`"4 6 6 60"` ➔ `"46 60"`) + กันหางเลขหลักเดี่ยวใน `_merge_spaced_code_price` (ไม่รวบเป็น `#66`), (4) เพิ่ม `is_in_recap_phase` บล็อกการกระโดด `> max_item_seen + 3` เมื่อกำลังวนรีแคปห่างจาก `max_item_seen >= 10` (ยังเปิด `#51` ต่อท้ายได้), และโบนัสแปลง `"รอบ + 54 ค่ะ"` ➔ `"รอบอก 54 ค่ะ"` (18 ธ.ค.) + ปฏิเสธเลขลอยตามด้วย `บาท` เช่น `"55 บาท f"` (23 ธ.ค.) — รีเพลย์จริง 18/23/24 ธ.ค. ครบ `50/50` ทุกรอบ (`0` รายการผี) และผ่าน `167/167` AI unit tests |
| 2.34 | Recap Reconciliation (Phase 1 Booked-Item Lock + Multi-Pass Evidence Voting + Cross-Modal Visual Gate), Phase 2 Hybrid Marqo-FashionSigLIP INT8 ONNX Garment Re-ID & 1080p Vertical Capture (`1080×1920`, 2026-12-25) | `live-product-capture-ai` (`garment_reid.py`, `smart_frame_selector.py`, `video_frame_buffer.py`, `live_stream_detector.py`, `tests/test_recap_reconciliation_and_reid.py`) | **Phase 1:** ซิงค์ `booked_items` (`owner` จาก Firebase `stock/{videoId}`) แบบ non-blocking ทุก 18 วิ + seed ตอนต่อกลางไลฟ์ ล็อกราคา/สเปก/รูปดีของตัวที่จองแล้ว (เว้นลดราคาชัดหรือกู้รูปเสีย) + เพิ่ม `next_unbooked_after()` ข้ามตัวจองแล้ว; เทียบราคาและไซส์ Pass 1 vs Pass 2 ด้วย `AttributeEvidence` scoring + voting; และเชื่อม **Cross-Modal Visual Gate** (`verify_revisit_visual_identity`); **Phase 2:** ใช้ `GarmentReIDEncoder` (**Marqo-FashionSigLIP INT8 ONNX** `94 MB`, 768-d, CPU `~129ms`/ตัว, crash-isolated fallback DINOv2/HSV) รวมเป็น Hybrid `0.55*scaled + 0.25*HSV + 0.20*Lab` (`floor=0.58`, Top-1 `50/50`, AUC `0.9999`, GAP `0.600`); **1080p Vertical:** ปลดล็อกดึงสตรีม/Replay `1080×1920` (`max_height=1080`, `-q:v 4`, buffer guard `8 MB`) + `_normalize_for_analysis()` ย่อ `720px` เฉพาะตอนวิเคราะห์แล้วครอปการ์ด `600×800` จากต้นฉบับ 1080p — ผ่านครบ **176/176 AI unit tests** + ทดสอบรีเพลย์ E2E ไลฟ์ 24 ธ.ค. จริงครบ **`50/50`** (0 รายการผี, 1080p แท้, กู้คืนรูปเสีย 3 ตัว, ล็อกตัวจอง 9 ตัว) |
| 2.35 | Zero-Shot Visual Attribute Auto-Tagging (`Marqo-FashionSigLIP` Tag Bank) & Smart Answer / Photo Gallery Search (2026-12-25) | `live-product-capture-ai` (`src/data/fashion_tag_bank.npz`, `scripts/build_fashion_tag_bank.py`, `garment_reid.py`, `video_frame_buffer.py`, `firebase_sync.py`, `live_stream_detector.py`) & `manowzab-v4` (`visualTagSearchUtils.js`, `smartAnswerUtils.js`, `productImageUtils.js`, `ProductPhotoGallery.vue`, `src/__tests__/visualTagSearch.test.js`) | สร้างคลังเวกเตอร์ 42 แท็กแฟชั่นภาษาไทย `fashion_tag_bank.npz` (`59.5 KB`) รัน dot-product `0.05 ms/ตัว` บน `FashionSigLIP` embedding เพื่อเดาสี/ลาย/ทรง/เนื้อผ้าอัตโนมัติ (ทดสอบจริง 9 ตัวไลฟ์ 24 ธ.ค. แม่น 9/9) ซิงค์เงียบไปที่ `stock/{videoId}/{item}/visualTags` และคงไว้ใน `extractPreservedProductFields()` ตอนยกเลิก; ฝั่งเว็บเพิ่ม **Smart Answer Category 6 (`visual-search`)** ตอบคำถามที่บรรยายลักษณะเสื้อแทนเลขรหัส (เช่น `"ตัวฉลุดำอก44ยังอยู่ไหมค่ะ"` ➔ `#8`, `"มะระ เอาสีแดง 20บาท"` ➔ `#15`) พร้อมปุ่มกดไปที่รหัสทันที และเพิ่มฟิลเตอร์ `✨ ว่าง` + ชิปกรองสี/ลาย + ค้นหาหลายคำบน `/photos/` |

---

## 🛒 3. ระบบจัดการสต็อก

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 3.1 | `processOrder(num, owner, uid, source, price, method)` | `src/stores/stock.js` | ตัดสต็อก + Firebase Transaction ป้องกันชน + จองซ้ำ=เข้าคิว |
| 3.2 | `processCancel(num, uid, ownerName)` | `src/stores/stock.js`, `src/components/StockGrid.vue` | ยกเลิก + เลื่อนคนถัดไปในคิวขึ้นมาเป็นเจ้าของ + เก็บ `previousUid` และ `nextUid` ส่งเข้า `syncDeliveryCustomerForOwner` + เปรียบเทียบชื่อแบบตัดคำนำหน้า (`isMatchingCancelOwner`) + หากไม่มีคิวต่อท้ายและมี `price > 0` ต้องคงค่า `{ price }` ไว้ไม่ให้ราคาหาย (รวมถึงการลบรายการในป๊อปอัป `👗 showOwnerItems`) |
| 3.3 | `connectToStock(videoId)` | `src/stores/stock.js` | sync สต็อก real-time + คำนวณยอดขาย + trigger เฉลิมฉลอง 50%/80%/100% |
| 3.4 | `clearAllStock()` | `src/stores/stock.js`, `src/utils/deliverySync.js` | `await remove()` ล้างสต็อกทั้งหมด + reset milestones + กรองชื่อลูกค้าไม่ให้ซ้ำและส่ง `{}` เข้า `syncDeliveryCustomerForOwner` โดยไม่ยิง `get()` ซ้ำ |
| 3.5 | `updateStockSize(newSize)` | `src/stores/stock.js` | ขยาย/ย่อ grid + auto-expand เมื่อจองเกินจำนวน |
| 3.6 | `updateItemData(num, newData)` | `src/stores/stock.js` | อัปเดตราคา/ไซส์ + sync Overlay |
| 3.7 | `saveQueueChanges()` | `src/components/StockGrid.vue` | เวลายกเลิกจอง (ลบรายชื่อทิ้งทั้งหมด) หากมีการตั้งราคาไว้ ต้องเคลียร์ข้อมูลเจ้าของ/คิวเป็น null แต่ยังคงราคาไว้ (แก้บั๊กชื่อค้าง) |
| 3.8 | Throttled History Sync | `src/stores/stock.js` | การบันทึกสถิติลง `history/${videoId}` ต้องใช้ Throttle (5s debounce) ป้องกันการยิง Firebase ถี่เกินไป |
| 3.9 | Live Session Sales Revenue Badge (`totalSales`) | `src/stores/stock.js`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue` | แสดงป้ายยอดขายรวม `.total-sales-badge` (`ยอด: ฿...`) สีทองเรืองแสง แทนที่ข้อความไฟเริ่มติดแล้วเดิม คำนวณเฉพาะสินค้าที่มีเจ้าของและราคา (`item.owner && item.price > 0`) รองรับแอนิเมชันตัวเลข (`animateValue`), Pulse Effect เมื่อยอดขยับ, Tooltip สรุปจำนวนชิ้น, และ Responsive ซ่อน `ยอด:` บนจอมือถือ (`<= 768px`) |
| 3.9 | Stock Price Pill Badge | src/components/StockItemCard.vue | แสดงป้ายราคาสีเหลืองทอง .stock-price-pill เมื่อ item.price > 0 (ทั้งสินค้าที่จองแล้วและยังว่างอยู่) และซ่อนสนิทเมื่อไม่มีราคา คลิกเพื่อเปิด Queue Modal แก้ไขราคา |
| 3.10 | Queue Modal Price Editor & Quick Pills | src/components/StockGrid.vue | สามารถกรอกแก้ไขราคา editingPrice พร้อมปุ่มลัดราคา 50.-, 60.-, 80.-, 100.-, 120.-, 150.- และปุ่มล้างราคา บันทึกแล้วอัปเดตสต็อกและคำนวณ totalPrice ของลูกค้าอัตโนมัติ |
| 3.11 | Historical Live Session & Replay Price Sync | `src/components/HistoryModal.vue` | ในประวัติย้อนหลัง แสดงป้ายราคา .stock-price สำหรับทั้งสินค้าที่จองแล้วและยังว่างอยู่ (item.price > 0), พร้อมปุ่ม 'เปิดที่หน้าหลัก' (openOnMainBoard) สำหรับสลับ session activeVideo ไปหน้ากระดานหลักทันที |
| 3.12 | Spoken Permutation & Intervening Customer Name Price Detection | `live-product-capture-ai` (`product_parser.py`, `live_stream_detector.py`) | รองรับการพูดสลับลำดับทั้ง 6 รูปแบบของแม่ค้า (เช่น เบอร์+ชื่อ+ราคา, ราคา+เบอร์, ชื่อ+เบอร์+ราคา) พร้อมกรอง False Positive ป้องกันค่าส่ง/จำนวนตัว ไม่ให้ทับเบอร์สินค้า |
| 3.13 | Smart Compact Size Display, Editor & Size Search (`stockSizeUtils.js`) | `src/utils/stockSizeUtils.js`, `src/components/StockItemCard.vue`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue`, `src/__tests__/stockSizeUtils.test.js` | แสดงไซส์กระชับไร้กรอบ (`.stock-size-meta` สีฟ้าอ่อน เช่น `อก54`, `อก52-54`, `อก44-46`, `ฟรีไซส์`, หรือ `2XL`) ที่แถวล่างของการ์ดสต็อกทั้งหน้าหลัก (พร้อม `item.details`/`item.size` ใน `v-memo`) และหน้าประวัติย้อนหลัง, แสดงสเปกเต็มผ่าน Tooltip และช่องแก้ไข `สเปก/ไซส์` ใน Queue Modal (`v-model.number` + atomic write + ล้าง legacy `size: null`), คงค่าทั้ง `price` และ `details` ไว้ทุกจุดยกเลิก (`processCancel`, `processHistoryCancel`, `showOwnerItems` past-session cancel), และค้นหาตามไซส์ (`อก 52`, `อก52`, `2XL`) ได้โดยไม่กวนการค้นหาเลขรายการล้วน |
| 3.14 | 5-Layer Customer Identity, Duplicate Nickname Block & Address Safety | `src/utils/customerIdentityGuard.js`, `src/stores/nickname.js`, `src/composables/useChatProcessor.js`, `src/components/ChatPanel.vue`, `src/components/CustomerQuickEditModal.vue`, `src/components/Dashboard.vue`, `src/components/PhoneticManager.vue`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue`, `src/__tests__/customerIdentityGuard.test.js`, `src/__tests__/nicknameStore.test.js`, `src/__tests__/customerQuickEdit.test.js` | ห้ามเขียน `nicknames/` จาก proxy/manual/synthetic keys หรือชื่อธรรมดาที่ไม่ใช่ YouTube Channel ID (`UC...`) / `@handle`, บล็อกชื่อเล่นซ้ำระหว่างลูกค้าคนละบัญชี (`findDuplicateNicknameOwner` + `suggestUniqueNickname` ใน QuickEdit, PhoneticManager, Dashboard และ auto-learn ของ `useChatProcessor.js`), บล็อกการทับ `address_book` และ `delivery_customers` เมื่อเปลี่ยนชื่อชนลูกค้าที่มีอยู่แล้ว (`detectCrossCustomerCollision` + UI warning + confirmation dialog), จำกัดการแก้สต็อกของ proxy edit เฉพาะ `item.uid === originalUid` พร้อมแยก `uid` และ `syncDeliveryCustomerForOwner`, และกัน `nicknameStore.getNickname()`/`hasNickname()` ไม่ให้ fallback ชื่อธรรมดาบน proxy/manual/`null` UID |
| 3.15 | New-Order Card Animation, Sparse-Array Safety & Reduced-Motion Preservation | `src/stores/stock.js`, `src/components/StockItemCard.vue`, `src/components/StockGrid.vue`, `src/assets/style.css`, `src/__tests__/stockNewOrderAnimation.test.js` | `normalizeStockSnapshot()` แปลง Firebase sparse array `[null, ...]` เป็น plain object กัน watcher พังที่ index 0, สินค้าจองใหม่แสดงไฮไลต์ Ruby-Gold ขอบทอง, แฟลชแสงทอง `.new-order-flash`, ป้ายลอย `.new-order-pill` (`ใหม่`), วงแหวนแสงทองคู่ `::before`/`::after`, แสงชิมเมอร์ และแถบนับถอยหลัง 8 วินาที (`scaleX`) โดยตั้ง `content-visibility: visible` ขณะ `.new-order`, ใช้เฉพาะ `transform`/`opacity` แบบ finite ไม่มี `infinite`, คง `.stock-num` ไร้พื้นหลัง, ไม่ถูก wildcard `prefers-reduced-motion` บน Windows ฆ่า, และตั้ง `hydratedVideoId` ตอนโหลดไลฟ์ว่างเพื่อให้ออเดอร์แรกแสดงแอนิเมชันครบถ้วน |
| 3.16 | Product Photo Viewer, Cloudflare R2 HTTPS-Only Sync & Cancel Image Preservation (`productImageUtils.js`, `ProductPhotoViewer.vue`, `r2_uploader.py`, 2026-12-04) | `src/utils/productImageUtils.js`, `src/components/ProductPhotoViewer.vue`, `src/components/StockItemCard.vue`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue`, `src/stores/stock.js`, `src/composables/useHistory.js`, `src/__tests__/productImageUtils.test.js`, `live-product-capture-ai` (`r2_uploader.py`, `setup_r2_storage.py`, `firebase_sync.py`, `test_r2_uploader.py`) | บังคับเฉพาะลิงก์ `https://` จาก Cloudflare R2 (บล็อก Base64 `data:image/`, `http://`, `javascript:` ทั้งฝั่ง Python `update_stock_image` และฝั่งเว็บ `getSafeProductImageUrl`), แสดงไอคอนกล้องไร้กรอบ `.stock-photo-icon`/`.history-photo-icon` บนการ์ด (ใส่ `imageUrl`/`tryonImageUrl` ใน `v-memo` ครบ คง 60fps ไร้ `infinite`), แสดงการ์ด 3:4 พร้อม Lightbox ขยายเต็มจอ/สลับลองใส่/คัดลอกลง Clipboard/ปุ่ม `บันทึก` ที่แปลง WebP ➔ `.jpg` (`downloadProductImageAsJpg`) แล้วดาวน์โหลดเป็นไฟล์ `manowzab_<DD-MM-YY>_<itemId>.jpg` ตรงตามวันที่ไลฟ์ทันทีครบทั้ง `ProductPhotoGallery.vue`, `ProductPhotoToast.vue`, `ProductPhotoViewer.vue`, และคง `imageUrl`/`tryonImageUrl`/`imageUpdatedAt` ครบทุกจุดยกเลิก (`processCancel`, `updateHistoryItem`, `saveQueueChanges`, `processHistoryCancel`) |
| 3.17 | Bottom-Left Horizontal Product Photo Toast (`ProductPhotoToast.vue`, 2026-12-04) | `src/components/ProductPhotoToast.vue`, `src/utils/productImageUtils.js`, `src/App.vue`, `src/__tests__/productImageUtils.test.js` | แสดง Toast แนวนอนขนาดชัดที่มุมล่างซ้าย (`left: 20px; bottom: 20px; width: 392px; z-index: 860`, รูปการ์ด 3:4 ขนาด `120×160px` ด้านซ้าย + ราคา/ไซส์/สถานะผู้จอง/ปุ่มขยาย-คัดลอก-ไปการ์ดด้านขวา, ซ้อนได้สูงสุด 2 รายการด้วย `TransitionGroup` สไลด์เข้า/ออกจากซ้าย) อัตโนมัติเมื่อมี `imageUrl`/`tryonImageUrl` ใหม่หรืออัปเดตเข้าสต็อกไลฟ์ปัจจุบัน โดยตั้งเวลาปิดอัตโนมัติ **12 วินาที** พร้อมแถบเวลานับถอยหลังสีทอง GPU `scaleX` แบบ finite (ไม่มี `infinite`), ชี้เมาส์ค้างหรือเปิด Lightbox จะหยุดนับเวลาชั่วคราวแล้วนับต่อแม่นยำเมื่อเลื่อนออก, รองรับคลิกขยายเต็มจอ (`Esc` ปิดปลอดภัย)/คัดลอกรูป/เลื่อนไปที่การ์ด (`manowzab:jump-to-item`), ใช้ Hydration Guard (`hydratedVideoId` + `buildProductImageMap`/`detectNewProductImages`) กันเด้งซ้ำตอนเปิดหน้า/สลับไลฟ์หรือเมื่อแก้เจ้าของ/ราคาที่รูปไม่เปลี่ยน, และไม่ส่งเสียง TTS/SFX หรือโพสต์แชทใดๆ |
| 3.18 | Web Admin 1-Click Photo Quality Feedback & Firebase Pull (`captureFeedbackSync.js`, Phase 2, 2026-12-05) | `src/utils/productImageUtils.js`, `src/utils/captureFeedbackSync.js`, `src/components/ProductPhotoViewer.vue`, `src/components/ProductPhotoToast.vue`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue`, `src/__tests__/productImageUtils.test.js`, `live-product-capture-ai` (`firebase_sync.py`, `scripts/analyze_capture_logs.py`, `tests/test_capture_telemetry.py`) | มีปุ่ม `แจ้งรูปเพี้ยน` / ธง 1 คลิกทั้งใน `ProductPhotoViewer.vue` (หน้าหลัก + ประวัติย้อนหลัง ผ่าน `:video-id`) และบน Toast มุมล่างซ้าย `ProductPhotoToast.vue` (เปิดถาดสาเหตุแล้วหยุดนับเวลา Toast ชั่วคราว), ใช้ 7 รหัสสาเหตุมาตรฐานเดียวกับ `gallery.html` (`duplicate`, `occluded`, `motion_blur`, `prev_garment`, `empty_rack`, `timing_drift`, `wrong_item`), บันทึกเฉพาะ metadata เบาๆ ลง `settings/capture_feedback/{videoId}/{itemId}` ผ่าน `buildCaptureFeedbackPath()`/`buildCaptureFeedbackPayload()` (รองรับ `duplicateOf` และกัน `demo`/path traversal/invalid itemId/self-duplicate และลบโหนดสะอาดเมื่อล้างสาเหตุ), และฝั่ง AI ดึงข้อมูลกลับมารวมวิเคราะห์ด้วย `get_capture_feedback()` + `analyze_capture_logs.py --pull-firebase` |
| 3.19 | Product Photo Audit Gallery, Past-Live Duplicate Flagging & PWA Multi-Page Routing (`/photos/`, `ProductPhotoGallery.vue`, `vite.config.js`, 2026-12-05) | `photos/index.html`, `src/photos-main.js`, `src/pages/PhotoGalleryPage.vue`, `src/components/ProductPhotoGallery.vue`, `src/utils/productImageUtils.js`, `src/utils/captureFeedbackSync.js`, `src/components/HistoryModal.vue`, `src/components/Header.vue`, `src/components/StockGrid.vue`, `vite.config.js`, `src/__tests__/productImageUtils.test.js`, `src/__tests__/photoGalleryPage.test.js` | หน้าแยก `/photos/` (`AuthSplash` ➔ `AuthGate` โดย `useAuthStore` auto-init ห้ามเรียก `initAuthListener`, รองรับลิงก์ `?v=<videoId>` และ `#v=<videoId>` fallback) แสดงรายการรูปสินค้า 3:4 ทั้ง **ไลฟ์ปัจจุบัน (`system/activeVideo` อัปเดตสดพร้อม cleanup listener)** และ **ไลฟ์ย้อนหลังทุกวันจาก `history/`** + แท็บที่ 4 `🖼️ รูปสินค้า` ใน `HistoryModal.vue`, ใช้ `Object.entries()` (ห้าม `.map()` ที่พังกับ Firebase RTDB true sparse-array empty holes) ทั้งใน `buildPhotoGalleryItems` และ `normalizeSessionFeedbackSnapshot`, โหลด feedback ทั้งไลฟ์ใน 1 คำขอผ่าน `fetchSessionCaptureFeedback()`, แจ้งรูปเพี้ยนและเชื่อมคู่รูปซ้ำทั้ง 2 เบอร์ใน 1 คลิก (`saveDuplicatePairFeedback` พร้อมปุ่มด่วน `#N-1`/`#N+1` และลิงก์กระโดดดูรูปคู่ซ้ำ), Lightbox เต็มจอกด `←`/`→`/`Esc`, คัดลอกรายงานสรุปรายการเพี้ยน (`formatCaptureFeedbackReport`), `vite.config.js` ต้องคง `workbox.navigateFallbackDenylist` ครอบคลุม `photos|history|shipping|address` และ `ignoreURLParametersMatching` ครอบคลุม `^v$` เพื่อไม่ให้ PWA Service Worker ดึง `index.html` หน้าหลักมาทับหน้าย่อยที่มี `?v=...`, ผ่าน SSR mount test (`photoGalleryPage.test.js`), คง CSS GPU 60fps ไร้ `infinite` และไม่ยุ่ง `stock/`/TTS/แชท |
| 3.20 | Revisit (`ทวนสินค้า`) Old-vs-New Product Image Comparison & End-of-Live Clean Auto-Exit (`v1.6.2`, 2026-12-08) | `live-product-capture-ai` (`smart_frame_selector.py`, `video_frame_buffer.py`, `capture_telemetry.py`, `r2_uploader.py`, `live_stream_detector.py`, `run_live_launcher.py`, `run_live_realtime.bat`, `scripts/benchmark_image_capture_v2.py`, `scripts/backfill_session_images.py`, `scripts/analyze_capture_logs.py`, `tests/test_smart_image_capture_v2.py`, `tests/test_live_status_monitor.py`) | เมื่อมีการทวนสินค้าที่มีรูปเดิมอยู่แล้ว (ทั้ง Live, 2-Pass Replay, Backfill และหลังรีสตาร์ทกลางไลฟ์ `<6h` ของ `video_id` เดิมผ่าน `_seed_prior_session_baselines`) ต้องเทียบคุณภาพรูปเก่ากับรูปใหม่ด้วย `compare_revisit_candidate()` + `compute_intrinsic_quality()` (กรองช่วงสั้น `< 4s`, ห้ามใช้ `get_latest_frames` fallback, คง live `win_end` ไม่ล้ำ `next_item_ts`) + จูน 5–8 ธ.ค. (`prev_item_dup * 0.35` ที่ `sim_prev >= 0.86` + กรอง `distinct_idxs < 0.85` พร้อม `_update_prev_stand_tracker` กัน `_prev_tail_fingerprint` วางยาตัวเองเฉพาะเมื่อ `sim >= 0.78`, `back_turned_person` `y1n < 0.22 & bw_norm >= 0.20 & box_skin >= 0.032` + `back_turned_hair_white_tee` `det_conf >= 0.85 & y1n < 0.16 & bh_norm >= 0.60 & lsh/rsh >= 0.75 & box_skin >= 0.012`, และ `closeup_holdup` ทั้งหน้าต่างรวม steady closeup `wall_grey < 0.16` เมื่อมี clear-wall shot `>= 0.35`): กู้รูปเดิมที่เสีย/ราวว่าง/คนบัง/ซ้ำเพื่อนบ้าน (`rescued_duplicate_bleed`, ไม่นับ `EARLY_TRANSITION` เดี่ยวหรือ `HIGH_SIM_PREV` รูปสวยเดิมที่ `sim_prev < 0.84 & old_int >= 0.72 & !is_duplicate_with_other` เป็นรูปเสีย), อัปเกรดรูปปกติเฉพาะเสื้อตัวเดียวกัน (`sim_to_existing >= 0.58`) ที่ดีกว่าชัดเจน (`+0.04`), กัน ASR ฟังเบอร์ผิด (`matches_other_item_sim >= 0.88`) และเสื้อค้างตัวก่อน (`sim_prev >= 0.78`), สำรองรูปเก่าใน `alternatives/{item}_prev_pass{k}.jpg`, อัปเดต `_prev_fingerprint` เสมอ, ซิงค์ขึ้น R2/Firebase เฉพาะเมื่อรูปใหม่ชนะ (`is_revision=True` + `?v=<ms>` cache-bust), dedup `total_captured` ใน `capture_summary.json` พร้อม log `mode="revisit_check"`, และเมื่อจบไลฟ์/ประมวลผลเสร็จทุกขั้นตอน `_finalize_session()` ต้องแสดงกล่องข้อความสีเขียวสรุปพร้อมเวลาและข้อความพร้อมออกจากโปรแกรม, `run_live_launcher.py` ออกจาก Python ทันทีเมื่อ `detector._finalized` เป็น `True` (ไม่วนกลับหน้าเมนูทับสรุป; คงอยู่เมนูเมื่อยกเลิกก่อนเริ่ม), และ `run_live_realtime.bat` คง `pause` ท้ายไฟล์เพื่อไม่ปิดหน้าต่าง Terminal |

---

## 🔊 4. ระบบเสียง TTS & SFX

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 4.1 | `queueAudio(sfxType, author, message)` | `src/composables/useAudio.js` | SFX + TTS เข้าคิวเรียงลำดับ ไม่ทับกัน |
| 4.2 | `playSfx(type)` | `src/composables/useAudio.js` | เล่น success/error/cancel ด้วย Web Audio API |
| 4.3 | `resetVoice()` | `src/composables/useAudio.js` | หยุดเสียงทั้งหมดทันที ล้างคิว |
| 4.4 | `unlockAudio()` | `src/composables/useAudio.js` | ปลดล็อกเสียงบน iOS/iPad |
| 4.5 | `ttsService.speak(author, message)` | `src/services/TextToSpeech.js` | ค่าเริ่มต้นอ่านด้วย Native Thai ฟรี; Cloud/fallback ใช้เฉพาะ build ที่เปิด Cloud อย่างชัดเจน |
| 4.6 | TTS ต้องอ่านทุกข้อความที่เข้าเกณฑ์ | `src/composables/useChatProcessor.js`, `src/stores/chat.js` | Processor ต้องบันทึก `sfxType`, `phoneticName`, `ttsText` ก่อนจบเส้นทางซื้อ/ยกเลิก/โน้ต; ให้ Firebase listener ใน `chat.js` เรียก `queueAudio()` เฉพาะข้อความใหม่ตาม time guard ข้อ 4.7 ห้ามเพิ่มเสียงตรงจาก processor; ยกเว้นข้อความต้อนรับที่อนุญาตไว้, ผู้ถูกแบน และ voice-chat ตามเงื่อนไขเดิม |
| 4.7 | Cross-Device Audio Playback | `src/stores/chat.js`, `src/composables/useChatProcessor.js` | ห้ามเรียก `queueAudio()` ตรงๆ ใน `useChatProcessor.js` (ยกเว้นเสียงต้อนรับ) เสียงทั้งหมดต้องถูกทริกเกอร์ผ่าน Firebase sync listener ใน chat store และเล่นเฉพาะแชทใหม่ (`timestamp >= syncStartTime - 5000` และ `isNew`) |
| 4.8 | Emoji and Run Fallback | `src/composables/useChatProcessor.js` | อ่านสติกเกอร์เป็น "ส่งสติกเกอร์" เมื่อ sanitizes เป็นค่าว่าง, fallback ไป `messageRuns` เมื่อ `displayMessage` ว่าง |
| 4.9 | เว้นวรรคหน่วงเวลาในคิวเสียง (`delayAfter`) | `src/composables/useAudio.js` | คิวเสียง `queueAudio` รองรับ `options.delayAfter` (เช่น 800ms) เพื่อเว้นจังหวะอ่านชื่อลูกค้าแต่ละคนให้ชัดเจน ไม่รัวติดกัน |
| 4.10 | ออกเสียงชื่อลูกค้าจริงเมื่อแอดมินจองแทน (Admin Proxy TTS) | `src/composables/useChatProcessor.js` | เมื่อแอดมินพิมพ์จองให้ลูกค้า เสียง TTS จะอ่านเป็นชื่อลูกค้าเท่านั้น ไม่นำชื่อแอดมินมาอ่าน |
| 4.11 | Shared Singleton `AudioContext` & LRU Cache | `src/services/TextToSpeech.js`, `src/composables/useAudio.js` | ใช้ `AudioContext` ร่วมกันตัวเดียว (`ttsService.getAudioContext()`) ทั้งระบบ TTS / SFX / Celebration พร้อม LRU Audio Buffer Cache (สูงสุด 200 รายการ) ลดเวลาถอดรหัสเสียงซ้ำ |
| 4.12 | Zero-Mute Admin Notes & TTS Fallback Guarantee | `src/composables/useChatProcessor.js`, `src/stores/chat.js`, `src/services/TextToSpeech.js` | แชทโน้ตแอดมิน (`admin-note`) และคำเฉพาะแอดมิน (`admin-stopword`) ต้องส่ง `ttsText: isVoiceChat ? "" : ttsMessage` ขึ้น Firebase เสมอ และ `chat.js` ต้องมี fallback ไปที่ `messageData.text` หาก `ttsText` ว่างเปล่า เพื่อรับประกันว่าจะไม่มีข้อความใดถูกตัดเสียงอ่านทิ้ง รวมถึงตัดชื่อซ้ำที่ท้ายข้อความใน TTS (`suffixRegex`) |
| 4.13 | Free / approved Cloud preference | Header.vue, system.js, ttsStore.test.js | free build คง TH ฟรี/native และไม่มี Cloud keys; Cloud opt-in ย้าย native เป็น standard ครั้งเดียวตาม policy แล้วรักษาการเลือก native ภายหลัง; แต่ละเครื่องตั้งค่าอิสระ |
| 4.14 | Cloud deadline / recovery | GoogleTtsAudio.js, TextToSpeech.js | Cloud opt-in: รอ fetch+body รวมทุกคีย์ไม่เกิน 2s; invalid key/network หมุนภายในงบเวลา; Billing/429 หยุดหมุนและพัก 60s/10s; ใช้ native ต่อคิว แล้ว retry อัตโนมัติ/ปุ่มสลับเสียง |
| 4.15 | Thai Cardinal Number & Multi-Buy Prefix (`numberToThaiWords`, `formatMultiBuyTtsMessage`) | `src/utils/thaiNumberWords.js`, `src/services/TextToSpeech.js`, `src/composables/useChatProcessor.js` | อ่านตัวเลขจองสินค้าเป็นจำนวนนับภาษาไทย เช่น "15" -> "สิบห้า" ไม่ใช่อ่านแยกทีละตัว "หนึ่งห้า", และเมื่อจองหลายรายการพร้อมกัน (`multi-buy`) ต้องอ่านคำว่า "รายการที่" นำหน้าเลขรายการทุกรายการ (เช่น "12 15" -> "รายการที่ สิบสอง รายการที่ สิบห้า ทั้งหมด สอง รายการ") พร้อมแปลง CF, ตัวเลขทับลำดับ, และปกป้องเบอร์โทรศัพท์ (08x/09x)/เวลา (13:11) |
| 4.16 | Zero TTS charges / Native lifecycle | nativeTts.test.js, ttsStore.test.js | free build ไม่มี Cloud endpoint/keys; direct speakOnline และ legacy settings ไม่ยิง HTTP; local Thai มาก่อน browser voice; delayed voices/error/end/reset ไม่ค้าง ไม่ซ้อน; browser บันทึก start/end แยกจากการฟังด้วยหู |
| 4.17 | Prefetch / cache / FIFO | GoogleTtsAudio.js, useAudio.js, cloudTts.test.js | เตรียม current+next2 ไม่เล่นเสียง; dedup ข้อความ/voice และ copy buffer; queueAudio เล่นตามลำดับ ไม่มีเสียงซ้อน/ข้อความหล่น; muted/native ไม่ prefetch |
| 4.18 | Reset / stale callbacks / two clients | cloudTts.test.js, audioQueuePrefetch.test.js | reset ระหว่าง fetch/decode/resume/SFX และ watchdog ต้องกัน callback เก่า; คิวใหม่ไม่ถูก finally เก่ารบกวน; ทดสอบสอง browser contexts แยกผลจากอุปกรณ์จริงและ live Google |
| 4.19 | Chirp 3: HD & Standard-A/Native Fallback | `GoogleTtsAudio.js`, `TextToSpeech.js`, `system.js`, `Header.vue`, `cloudTts.test.js`, `googleTtsAudio.test.js`, `ttsStore.test.js` | โหมด `achernar` (`th-TH-Chirp3-HD-Achernar` ค่าเริ่มต้น) และ `chirp3` (`th-TH-Chirp3-HD-Aoede`) ไม่ส่ง `pitch`/`speakingRate` ใน `audioConfig` และสลับสำรองอัตโนมัติ `Chirp3-HD -> Standard-A -> Native` โดย free build ยังคงเป็น `native` และไม่ยิง HTTP |
| 4.20 | TTS Character Quota Counter & 90% Auto-Switch | `src/utils/ttsQuota.js`, `system.js`, `GoogleTtsAudio.js`, `TextToSpeech.js`, `Header.vue`, `TtsQuotaModal.vue`, `ttsQuota.test.js` | นับตัวอักษรเฉพาะคำขอที่ยิง API สำเร็จจริง (ไม่นับ cache hit), ซิงค์ข้ามเครื่องผ่าน `settings/ttsUsage/{YYYY-MM}`, รีเซ็ตอัตโนมัติวันที่ 1 เวลา 00:00 PT (`America/Los_Angeles`) พร้อมแสดงเดือน/เวลารีเซ็ตเป็นภาษาไทย (`14:00/15:00 น. (เวลาไทย)`) และคืนเสียงหลักที่ถูกสลับออก, แสดงป้าย % บน Header และหน้าต่าง `TtsQuotaModal`, และสลับอัตโนมัติเมื่อถึง 90% (`Chirp3 900k -> Standard-A`, `Standard 3.6M -> Native`) โดย free build ไม่นับ/ไม่แตะ Firebase |
| 4.21 | Natural Thai Spacing & Zero Dot Verbalization (`จุด`) on Chirp 3: HD | `src/services/TextToSpeech.js`, `src/utils/thaiNumberWords.js`, `cloudTts.test.js`, `ttsStore.test.js`, `thaiNumberWords.test.js` | `formatSpeechText()` ใช้เว้นวรรคภาษาไทยล้วน (`${cleanAuthor} ${messageBody}`) ไม่ใช้ `" ... "` (กัน Chirp 3: HD อ่าน `"จุด"`) และไม่ใช้ `", "` (กันน้ำเสียง/จังหวะ Chirp 3: HD เพี้ยน), `formatMultiBuyTtsMessage()` ใช้ `"ทั้งหมด ... รายการ"`, และ `sanitize()` + `cleanAuthor` ล้างจุดไข่ปลาและจุดเดี่ยวที่ไม่ใช่ทศนิยมทั้งหมด (`ELLIPSIS_REGEX`, `NON_DECIMAL_DOT_REGEX` เช่น `"คุณสมใจ."`, `"คุณแม่.นาว"`, `"รับค่ะ."`, `"25. ค่ะ"`) พร้อมแปลงทศนิยมจริง (`38.5` ➔ `สามสิบแปดจุดห้า`) แบบ idempotent |
| 4.22 | AI Price Detector v1.5.0 Stock Compatibility | `src/stores/stock.js`, `stockStore.test.js`, `live-product-capture-ai/src/services/firebase_sync.py` | `processCancel()` คงทั้ง `price` และ `details` ที่ AI ซิงค์ไว้เมื่อเจ้าของคนเดียวยกเลิก (ไม่มีคิวสำรอง) และ `get_stock_snapshot()` ฝั่ง AI แปลง array จาก Firebase RTDB เป็น `dict` เสมอป้องกัน `AttributeError` ตอนสรุปยอดขาย |
| 4.23 | Post-Live Sales Revenue Announcement & Single-Fire Dedup Guard | `src/utils/deliverySync.js`, `src/components/Header.vue`, `src/composables/useYouTube.js`, `src/components/LiveSummaryModal.vue`, `src/__tests__/shippingAnnouncer.test.js` | เมื่อไลฟ์จบ `announceShippingCustomers()` ต้องทริกเกอร์จุดเดียวผ่าน `Header.vue` (`system/isLiveFinished`) ไม่มีทริกเกอร์ซ้ำใน `useYouTube.js`, ใช้ once-per-videoId dedup (`_announcedVideoIds` + `localStorage` + `_isAnnouncingShipping` lock) กันอ่านซ้ำ 2 รอบ (แม้เกิน 15 วินาที/รีเฟรช/เปิดหลายแท็บ), อ่านสรุปยอดขายรวมเป็นบาท (`getLiveSalesSummary` + `formatLiveSalesSummarySpeech` ไร้จุลภาค) ต่อจากรายชื่อผู้ให้จัดส่ง, และแสดงยอดขายรวมใน `LiveSummaryModal.vue` โดยไม่โพสต์ลงช่องแชท |


---

## 💾 5. ระบบแชท & Sync ข้ามอุปกรณ์

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 5.1 | `syncFromFirebase(videoId)` | `src/stores/chat.js` | รับข้อความใหม่ผ่าน `onChildAdded` และ query `limitToLast(200)`; เปลี่ยนไลฟ์/ยกเลิก listener ต้อง cleanup, ไม่สร้าง listener ซ้ำ และไม่เล่นเสียงข้อความเก่าซ้ำหลังเชื่อมต่อใหม่ |
| 5.2 | `sendMessageToFirebase(videoId, data)` | `src/stores/chat.js` | ส่งข้อความเก็บ Firebase |
| 5.3 | `addMessage(message)` | `src/stores/chat.js` | เพิ่มข้อความ UI + deduplication + UI Message Trimming (`MAX_MESSAGES=500`, `MAX_SEEN_IDS=2000`) ป้องกัน Memory Leak |
| 5.4 | `downloadChatCSV(videoId)` | `src/stores/chat.js` | ดาวน์โหลดแชทเป็น CSV (ต้องไม่ถูกกระทบจาก UI trimming) |
| 5.5 | `clearChat()` | `src/stores/chat.js` | ล้างแชท UI ทั้งหมด |
| 5.6 | ขอบเขตการซิงก์ข้ามเครื่อง | `src/stores/customer.js`, `src/stores/stock.js`, `src/stores/system.js` | ข้อมูลส่วนกลางรับอัตโนมัติเมื่อออนไลน์และมีสิทธิ์ใน Firebase เดียวกัน; stock/chat ต้องเลือก videoId เดียวกัน ส่วนเปิด–ปิดเสียง โหมด TTS ซ่อนแชต และคำค้นหาเป็นการตั้งค่าเฉพาะเครื่อง |
| 5.7 | ความหน่วงและทดสอบสองเครื่อง | `src/composables/useDeliveryReconciliation.js`, `src/stores/stock.js`, `scripts/verify-firebase.mjs` | แยก Firebase listener ออกจาก reconciliation debounce 1 วินาที และ history debounce 5 วินาที ไม่รับประกันเวลาตายตัวเมื่อเครือข่ายช้า; ตรวจ A แก้/B รับ, จองชนกัน, เลื่อนคิว, complete/undo พร้อมกัน และ logout/revoke โดยแยกผล SDK emulator ออกจาก UI สองเครื่องจริง |

---

## 📜 6. ระบบประวัติ

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 6.1 | `fetchHistoryList()` | `src/composables/useHistory.js` | ดึงรายการไลฟ์ทั้งหมด (เรียงจากล่าสุด) |
| 6.2 | `fetchHistoryDetails(videoId)` | `src/composables/useHistory.js` | ดึงรายละเอียดออเดอร์ |
| 6.3 | `updateHistoryItem(videoId, itemId, data)` | `src/composables/useHistory.js` | แก้ไข/ล้างสินค้าในประวัติ |
| 6.4 | `deleteHistory(videoId)` | `src/composables/useHistory.js` | ลบประวัติไลฟ์ (history + chats) |
| 6.5 | `recalculateAllHistory()` | `src/composables/useHistory.js` | คำนวณยอดขายใหม่ทั้งหมด |
| 6.6 | `HistoryModal` Mount & `historyTotalSales` | `src/components/HistoryModal.vue`, `src/__tests__/historyModal.test.js` | เปิด `HistoryModal.vue` ได้โดยไม่พังใน `setup()` (ต้องอ่านจาก `selectedItem.value?.orders` ห้ามอ้างอิงตัวแปร `allOrders` ที่ไม่มีอยู่จริง) และคำนวณป้ายยอดขาย `historyTotalSales` ตรงตามออเดอร์ที่โหลดจริงหรือ fallback ไป `selectedItem.value.totalSales` อย่างปลอดภัย |
| 6.7 | Historical Chat Replay (`แชท` Tab) & Shared Hybrid Helpers | `src/components/HistoryModal.vue`, `src/composables/useHistory.js`, `src/utils/chatDisplayUtils.js`, `src/__tests__/historyModal.test.js` | เปิดแท็บ `แชท` ในประวัติการจองได้โดยดึง `chats/{videoId}` แบบ read-only จาก `fetchHistoryChats(videoId)`, กรอง `isPriceAnnouncementMessage` ทิ้งทั้งหมด, ไม่เล่นเสียง TTS/SFX ใดๆ, ใช้ฟังก์ชันแชร์ร่วมกับ Live Chat (`chatDisplayUtils.js`: สีประจำตัว 360°, ขอบ Hybrid `4.5px`, proxy highlight, YouTube emotes), กรองตาม Intent Tab / ชื่อผู้พิมพ์ / คำค้นหา และ Export CSV แชทได้ครบ (ทำงานได้ทั้งใน Modal และหน้า `/history/`) |
| 6.8 | จัดเก็บและแสดงชื่อไลฟ์ย้อนหลัง | `src/composables/useYouTube.js`, `src/stores/stock.js`, `src/composables/useHistory.js`, `src/components/HistoryModal.vue`, `src/__tests__/historyPersistence.test.js` | บันทึก `history/{videoId}/title` แบบ non-destructive (`update` ไม่ทับ `totalSales`/`totalItems`/`timestamp` เดิม), ซิงค์ชื่อไลฟ์จาก `stock.js` เมื่อมี `liveTitle` จริง, แสดงแถบชื่อไลฟ์เต็ม + Video ID + วันที่ ใน `.history-live-title-bar`, แสดงชื่อ 2 บรรทัดพร้อมช่องค้นหาใน Sidebar และรองรับแก้ไขชื่อ / ดึงชื่อจาก YouTube (`syncMissingHistoryTitle`, `updateHistoryTitle`) ได้ทันที |
| 6.9 | History Modal & Page Friendly UX Redesign | `src/components/HistoryModal.vue`, `src/pages/HistoryPage.vue`, `src/__tests__/historyModal.test.js` | ขยายพื้นที่ Modal เป็น `max-width: 1320px; height: 90vh`, ใช้ Sidebar 280px โทน Champagne Gold พร้อมตัวนับจำนวนไลฟ์/จำนวนชิ้น/ยอดขาย + Mobile Drawer (`<= 860px`), หน้าว่างมีปุ่ม "เปิดไลฟ์ล่าสุด" 1 คลิก, แยกปุ่มอันตราย (`ล้างกระดาน`/`ลบไลฟ์`) เป็น Ghost Icon ชัดเจน, เพิ่ม KPI ชิปคลิกกรองได้ (`ขายแล้ว`/`เหลือว่าง` สลับไป `grid` อัตโนมัติเมื่อกดจากโหมดอื่น), ปุ่มกรองสถานะ (`ทั้งหมด`/`ขายแล้ว`/`ว่าง`), Segmented Control (`กระดาน`/`รายการ`/`แชท` จำค่าใน `localStorage` ค่าเริ่มต้น `grid`), การ์ด Grid 3 แถวคลีนเหมือนหน้าหลัก (ลบ legacy CSS `.queue-badge`/`.owner-count-badge` ที่ทับซ้อน), ตาราง List กรองเฉพาะรายการที่มี `owner` และรองรับ sparse array `null` holes พร้อมซ่อน raw UID + แปลงที่มาเป็นภาษาไทย (`แชทสด`/`แอดมินเพิ่ม`/`คิวสำรอง`/`AI`), และ `exportCSV` แนบคอลัมน์ `Details` + `URL.revokeObjectURL` |

---

## 🌙 7. ระบบ Away Mode

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 7.1 | `initAwayListener()` | `src/composables/useAwayMode.js` | sync สถานะพักข้ามอุปกรณ์ + อ่านข้อความประกาศ (แชร์ `awayTimer` และ `awayInterval` ที่ Module Scope) |
| 7.2 | `closeAwayMode()` | `src/composables/useAwayMode.js` | ปิดโหมดพัก |

---

## 🧹 8. ระบบทำความสะอาดอัตโนมัติ

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 8.1 | `initAutoCleanup()` | `src/composables/useAutoCleanup.js` | ลบแชทเก่าอัตโนมัติ (เฉพาะ Admin) |

---

## 🎆 9. ระบบเฉลิมฉลอง & UI

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 9.1 | `triggerCelebration(percentage)` | `src/utils/celebration.js` | เอฟเฟกต์ดอกไม้ไฟ 50%/80%/100% |
| 9.2 | Animated Sales % | `src/components/StockGrid.vue` | แสดง % ยอดขาย real-time + animated counting + progress bar |
| 9.3 | 60fps GPU-Only Main Page Animations & Reduced Motion | `src/components/StockItemCard.vue`, `src/components/StockGrid.vue`, `src/components/HistoryModal.vue`, `src/assets/style.css` | การ์ดจองใหม่ (`.new-order` นาน 8 วิ) คงเลขรายการ `.stock-num` ไร้กรอบ + เด้งป๊อป 1 ครั้ง + แสงทองกวาด GPU `translate3d` 2 รอบ (ไม่มี `infinite` repaint `background`/`box-shadow`), การ์ดยกเลิก (`.cancelled-blink` นาน 10 วิ) สั่น 1 ครั้ง + กะพริบ `opacity` GPU-only, `.mini-shimmer` ใช้ GPU `translate3d`, ถอด `infinite box-shadow` ออกจาก `.ds-pack-glow`/`.vip-admin`, แชทเข้าใหม่สไลด์ขึ้นสั้นๆ `0.15s` (`translateY(4px)`), และรองรับ `@media (prefers-reduced-motion: reduce)` |
| 9.4 | Non-Overlapping Docked PWA Update Bar, Header Pill & Live-Safe Reload | `src/components/UpdatePrompt.vue`, `src/composables/useAppUpdate.js`, `src/utils/pwaUpdateUtils.js`, `src/components/Header.vue`, `src/App.vue`, `src/pages/*.vue`, `vite.config.js`, `src/__tests__/pwaUpdate.test.js` | แถบอัปเดตแทรกใต้ Header ใน flex flow (ไม่ใช้ `position: fixed; top: 80px` บังช่องค้นหา, ไร้ `backdrop-filter: blur` และ `infinite`), กด `ไว้ทีหลัง` ย่อเก็บเป็น `.header-update-pill` ข้างเลขเวอร์ชันบน Header และเด้งกลับอัตโนมัติหลังไลฟ์จบ, แสดง `vX → vY` + สรุปสิ่งใหม่จาก `version.json` ที่ไม่ถูก precache, เช็กอัปเดตอัตโนมัติทุก 15 นาที + `visibilitychange`/`online`, เตือนและยืนยันเมื่อ `isConnected === true` (ถ้าไม่ได้ไลฟ์อัปเดตทันที), มี fallback รีโหลด `3.5s` กันค้างหลายแท็บ, เพิ่ม `ตรวจหาอัปเดต` และอัปเกรด `บังคับอัปเดต` ล้าง SW + CacheStorage จริง, และรองรับหน้าย่อย `/shipping/`, `/history/`, `/address/`, `/photos/` |

---

## 📦 10. ระบบจัดการจัดส่ง (Shipping Manager)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 10.1 | Firebase CRUD & Non-Destructive Shipping Removal (`delivery_customers/{uid}`) | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue`, `src/utils/deliveryActions.js`, `src/stores/customer.js` | เพิ่ม/แก้ไขลูกค้าได้ตามสิทธิ์ และเมื่อกดปุ่ม 🗑️ (`deleteCustomer` / `removeFromShippingList`) **ห้ามลบรายชื่อลูกค้าออกจาก `delivery_customers` เด็ดขาด** ให้ล้างเฉพาะ `deliveryDate: null` และสถานะพิมพ์ใบปะหน้า (`unscheduleDeliveryState`) เพื่อนำออกจากรายการจัดส่งและย้ายไปเก็บในหมวด "ฝากสินค้า" เท่านั้น; modal ใช้ข้อมูลจาก shared customer store ห้ามเพิ่ม listener ของ delivery_customers/address_book ซ้ำใน component |
| 10.2 | `addToShipping()` + Auto-Sync | `src/components/Dashboard.vue` | เพิ่มลงคิวส่ง + auto-create delivery_customers + session breakdown |
| 10.3 | `syncAllToDelivery()` | `src/components/Dashboard.vue` | Sync ลูกค้าทั้ง shipping list ไป delivery_customers ทีเดียว |
| 10.4 | `recalcItemCount(uid)` | `src/utils/deliverySync.js`, `src/utils/deliveryState.js` | คำนวณ itemCount/totalPrice จาก sessions ที่ยังไม่ done ภายใน transaction บน customer ทั้ง record ห้ามนำยอดรวมจาก cache เก่ามาเขียนทับ |
| 10.5 | Selective stock-to-delivery reconciliation | `src/App.vue`, `src/composables/useDeliveryReconciliation.js`, `src/utils/deliverySync.js` | จัดกลุ่ม booking fields ครั้งเดียวแล้ว sync เฉพาะเจ้าของที่เปลี่ยน; ต้องรวมเจ้าของเดิมเมื่อยกเลิก/เปลี่ยนมือ และส่ง items ที่เตรียมไว้เข้า transaction กลาง; queue-only ไม่กระตุ้น delivery sync ดูข้อ 22 |
| 10.6 | Delivery Strip (`deliveryStrip`) | `src/components/StockGrid.vue`, `src/assets/style.css` | แถบรายชื่อลูกค้า real-time บนหัวตาราง StockGrid แสดง Icon อยู่หน้าชื่อและแยกสี/Icon ชัดเจนตามประเภท โดยทุกประเภทไม่ต้องใส่ข้อความต่อท้าย (`overdue`: 🚨 สีแดงกะพริบ, `today`: 🚚 สีเขียวมรกต, `pack-tonight`: 📦 สีส้ม) ยกเว้น `soon` (⏳ สีม่วง + อีก X วัน) และ `later` (📅 สีฟ้า + วันที่จัดส่ง) |
| 10.7 | Countdown + Thai Date | `src/components/ShippingManager.vue` | นับถอยหลัง (เลย/วันนี้/พรุ่งนี้/อีก X วัน) + วันที่ไทย (24 มี.ค. 69) |
| 10.8 | Mark Done + Undo Done | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue`, `src/utils/deliveryActions.js` | ทั้งสองหน้าใช้ helper กลางและ transaction บน customer ทั้ง record: ปรับ status/sessions/totalBookings พร้อมเก็บ lastDoneId, lastDoneSnapshot, lastDoneCount, lastDoneSessions; ปฏิเสธ snapshot เก่าและ complete/undo ซ้ำจากหลายเครื่อง คืนเฉพาะรอบล่าสุดโดยคงรายการใหม่ไว้ ดูข้อ 21.3–21.4 |
| 10.9 | กรองเฉพาะคนที่แจ้งส่ง (Requested Delivery Filter) | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue` | แสดงเฉพาะคนที่ระบุวันจัดส่งแล้วเป็นค่าเริ่มต้น (`deliveryDate !== null`) |
| 10.10 | แท็บสลับดู "ฝากสินค้า" (Unassigned Filter) | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue` | สลับดูคนที่ฝากสินค้า (ยังไม่ระบุวันส่ง) และดูทั้งหมดได้อย่างถูกต้อง |
| 10.11 | Delivery Strip Filter | `src/components/StockGrid.vue` | กรองแสดงเฉพาะลูกค้าที่มีวันจัดส่งแล้ว (`!!c.deliveryDate`) |
| 10.12 | ตรวจจับแชทแจ้งส่ง ("ส่ง", "ส่งเลย", ฯลฯ) | `src/composables/useChatProcessor.js` | เมื่อลูกค้าพิมพ์ "ส่ง", "ส่งเลย", "ส่งครับ", "ส่งค่ะ" ฯลฯ ให้ตั้งวันส่งเป็นวันนี้อัตโนมัติ |
| 10.13 | ระบบอ่านรายชื่อจัดส่งเมื่อไลฟ์จบ (`announceShippingCustomers`, `getShippingRequestedCustomers`) | `src/utils/deliverySync.js`, `src/composables/useYouTube.js`, `src/components/Header.vue` | อ่านเฉพาะรายชื่อลูกค้าที่บันทึกใน `delivery_customers` ที่มีวันจัดส่ง (`deliveryDate`) และสถานะยังไม่เสร็จ (`status !== 'done'`) ตรงกับตารางหน้าจอ "เฉพาะคนที่แจ้งส่ง" 100% พร้อมเรียงลำดับตามวันส่ง และตัดชื่อแอดมินออก |
| 10.15 | Legacy missing/mismatched-identity review | `deliveryActions.test.js`, `deliveryState.test.js`, `scripts/verify-firebase.mjs` | ยอดเก่า 8 + ใหม่ 2 (รวมกรณีกระดานเก่ามีรายการไม่ตรงกับยอดคงค้าง เช่น บันทึก 2 แต่พบ 6 ในกระดานเดิม): แจ้งให้ตรวจพัสดุและยืนยัน 10 ก่อนส่ง; ยกเลิกไม่เขียน; อ่าน stock ซ้ำและปฏิเสธ snapshot เปลี่ยน/กดซ้ำ; บันทึก boardItems ลง fulfilledItems โดยไม่ขยายยอดใน lastDoneSnapshot; เก็บ legacyCountConfirmed และ undo คืนยอดเดิมพร้อมของใหม่ ห้ามลด 10 เหลือ 2 หรือเพิ่มเป็น 14 อัตโนมัติ |
| 10.16 | Self-Healing Deleted Address Book Customers (`restoreDeletedAddressBookCustomers`) | `src/utils/deliverySync.js`, `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue` | กู้คืนรายชื่อลูกค้าที่มีข้อมูลอยู่ใน `address_book` แต่เคยถูกลบโหนด `delivery_customers` จากปุ่มถังขยะแบบเก่า ให้กลับมาอยู่ในหมวด "ฝากสินค้า" (`deliveryDate: null`, `status: 'pending'`) โดยอัตโนมัติพร้อมที่อยู่/COD/ช่องทางติดต่อครบถ้วน |
| 10.14 | ปุ่มอ่านรายชื่อจัดส่ง TTS ซ้ำใน Live Summary Modal | `src/components/LiveSummaryModal.vue` | มีปุ่ม `🔊 อ่านรายชื่อจัดส่ง (TTS)` ในหน้าต่างสรุปผลการขาย ให้กดฟังรายชื่อลูกค้าที่ต้องส่งซ้ำได้ตลอดเวลา |

---

## 🛒 11. ระบบนับจำนวนจอง (Booking Count Tracker)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 11.1 | `bookingCount` ใน `shippingList` computed | `src/components/Dashboard.vue` | ดึง `order.items.length` จาก `customerOrders` (real-time จาก stockData) แสดงจำนวนจอง |
| 11.2 | Badge 🛒 หลังชื่อลูกค้า | `src/components/Dashboard.vue` | แสดง badge สีม่วง `🛒X` หลังชื่อในตาราง Dashboard เมื่อ bookingCount > 0 |
| 11.3 | Real-time Update | `src/components/Dashboard.vue` | จองเพิ่ม → ตัวเลข badge เพิ่มทันที, ยกเลิก → ลดทันที (ใช้ stockData ที่ sync อยู่แล้ว ไม่ต้องเพิ่ม listener) |
| 11.4 | `totalBookings` สะสมใน `markDone()` | `src/utils/deliveryActions.js`, `src/utils/deliveryState.js` | เพิ่มยอดสะสมพร้อมปิดรอบใน transaction เดียวบน customer ทั้ง record; undo หักเฉพาะรอบล่าสุดได้ครั้งเดียว ห้ามแยก increment ออกจากการเปลี่ยน status/sessions |
| 11.5 | แสดง "ลูกค้าประจำ" | `src/components/ShippingManager.vue` | แสดงข้อความ "ลูกค้าประจำ • เคยสั่งรวม X ชิ้น" ใต้ชื่อลูกค้าเมื่อ totalBookings > 0 |
| 11.6 | Owner Count Badge `👗 N ตัว` | `src/components/StockGrid.vue` | แสดง 👗 N ตัว สีฟ้าหลังชื่อ owner ในตาราง StockGrid เมื่อมียอดจองสะสม >= 1 ชิ้น |
| 11.7 | ยอดจองสะสมรวมทุกวัน (Badge Count Sync) | `src/components/StockGrid.vue`, `src/utils/deliveryState.js` | getOwnerCount รวมรายการวันนี้ที่ยังค้างส่งกับอดีตที่ยังค้างส่ง โดยไม่นับ session ซ้ำและไม่นับ bookingKey ที่อยู่ใน fulfilledItems; สถิติยอดขายวันนี้ยังแสดงรายการที่ขายแล้วตามเดิม |
| 11.8 | แสดงรายละเอียดจองสะสมย้อนหลังและลบข้ามเซสชั่น | `src/components/StockGrid.vue` | `showOwnerItems()` ดึงรายการของวันนี้ + อดีตที่ยังไม่จัดส่ง (แสดงแค่วันที่สั้นๆ เช่น "26 พ.ค. 69") และลบออกจากอดีตพร้อมปรับลด itemCount/totalPrice ได้ถูกต้อง |
| 11.9 | Normalized Name Grouping (`normalizeCustomerName`) | `src/utils/deliverySync.js`, `src/components/StockGrid.vue` | จับคู่และสะสมยอดจองตามชื่อที่ normalize แล้ว ทำให้จองเองและแอดมินจองแทน (`proxy-uid`) รวมยอดจองสะสมตรงกัน 100% |
| 11.10 | Exclude Shipped Bookings | `src/utils/deliveryState.js`, `src/components/StockGrid.vue`, `src/components/Dashboard.vue`, `src/utils/smartAnswerUtils.js` | ยอดค้างส่งไม่รวม session ที่ done และรายการใน fulfilledItems แม้อยู่ในไลฟ์ปัจจุบัน; แก้ราคา/ชื่อ/UID ไม่เปิดของเก่ากลับมา แต่การจองใหม่เวลาใหม่ในไลฟ์เดิมต้องนับได้ |
| 11.11 | Real-time Modal/Stock Edit Auto-Sync | `src/stores/stock.js` | การแก้ไข/ล้างข้อมูลสต็อกผ่าน Modal (`updateItemData`, `clearAllStock`) ต้อง Auto-sync ไปยัง `delivery_customers` ทันที |

---

## 🔔 12. ข้อกำหนดการเตือนและการจับ Error (SweetAlert2 & Error Invariants)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 12.1 | Toast Configurations | `main.js`, `shipping-main.js`, `history-main.js` | Toast จาก `Swal.mixin` ต้องไม่มีการใส่ popup config (`allowOutsideClick` / `showCloseButton`) และ global wrapper ต้องเช็ค `this.defaultParams?.toast` ควบคู่ `opts.toast` เพื่อแยกแยะว่าเป็น toast |
| 12.2 | Multi-Entry Error Handlers | `main.js`, `shipping-main.js`, `history-main.js` | ทุก entry point ต้องลงทะเบียน `app.config.errorHandler = globalErrorHandler` และรับฟัง `unhandledrejection` |

---

## ⚡ 13. ประสิทธิภาพและการทดสอบ (Performance & Optimization Verification)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 13.1 | History Recalculation + Canonical Delivery Transactions | `src/components/HistoryModal.vue`, `src/utils/deliverySync.js` | updateDeliveryAndHistoryTotals อ่าน stock snapshot ของไลฟ์ครั้งเดียวและรวมเจ้าของไม่ซ้ำ ส่ง snapshot เดิมเข้า syncDeliveryCustomerForOwner เพื่อคำนวณยอดจัดส่งด้วย transaction รายลูกค้า; เขียนเฉพาะสถิติ history ด้วย multi-path update ห้ามใช้ยอดรวมจัดส่งจาก cache เก่าทำ batched overwrite |
| 13.2 | Centralized Customer Store & Live Cache (`useCustomerStore`) | `src/stores/customer.js`, `src/utils/deliverySync.js` | รวมศูนย์ listener ของ `delivery_customers` และ `address_book` ไว้ที่ `useCustomerStore` จุดเดียว (Reference-Counted) พร้อมซิงค์เข้า `setLiveDeliveryCustomersCache` / `setLiveAddressBookCache` และค้นหาข้อมูลลูกค้าด้วยดัชนี $O(1)$ (`deliveryByNormKey`, `getCustomerMetaByName`) |
| 13.3 | Fast Instant Chat Scroll, Initial Bottom Pinning & Zero Forced Reflow | `src/components/ChatPanel.vue`, `src/utils/chatParserUtils.js`, `src/App.vue` | สกรอลล์แชทสดต้องใช้ Double-`requestAnimationFrame` (`scrollTop = scrollHeight`), ใช้ `evaluateChatScrollState()` แยกแยะการเลื่อนขึ้นจริงของผู้ใช้ออกจากกรณีเนื้อหาขยายตัว, ใช้ `ResizeObserver` บน `#chat-list`/`#chat-viewport` เพื่อดึงลงข้อความล่าสุดเสมอเมื่อเปิดหน้าเว็บหรือเมื่อป้ายสถานะลูกค้าโหลดเสร็จ, ห้ามใส่ `contain-intrinsic-size: 55px` บน `.chat-row` หรือ `scroll-behavior: smooth` บน `#chat-viewport`, และห้ามสั่ง Forced Synchronous Layout (`offsetWidth`) ขณะสลับย่อ/ขยายแชท |
| 13.4 | O(1) Stock Queue Map & Conditional Modal Watch | `src/components/StockGrid.vue` | การเรนเดอร์ Stock Grid ต้องใช้ `queueLengthsMap` (computed) และเฝ้าดู `stockData` สำหรับอัปเดต Modal เฉพาะเมื่อเปิด `currentViewingOwnerUid` อยู่เท่านั้น |
| 13.5 | Fast Thai-to-Arabic Conversion | `src/utils/chatParserUtils.js` | `thaiToArabic` ต้องใช้ Static Lookup Map `THAI_TO_ARABIC_MAP` เพื่อความเร็วสูงสุดในการสืบค้นแบบ $O(1)$ |
| 13.6 | Execution Time Tracking | `src/utils/logger.js` | `logger.time` และ `logger.timeAsync` ต้องสามารถวัดและแสดงเวลาการทำงานเป็นมิลลิวินาที (ms) ได้ถูกต้อง |
| 13.7 | Benchmark Test Suite | `src/__tests__/benchmark.test.js` | ชุดทดสอบ Benchmark ops/sec ต้องรันและผ่านผ่านคำสั่ง `npm test` |
| 13.8 | Throttled & Deduplicated History DB Writes | `src/stores/stock.js` | บันทึกสถิติ history ด้วย debounce 5 วินาที และใช้ lastHistorySales/lastHistoryItems ข้ามเมื่อยอดไม่เปลี่ยน; ยกเลิก timeout เมื่อหยุด sync; writer จอง/ยกเลิก/แก้ข้อมูลส่ง committed stock snapshot เข้า syncDeliveryCustomerForOwner โดยไม่อ่าน stock ซ้ำ |
| 13.9 | Zero-Delay Concurrent Poll Batching | `src/services/YouTubeLiveChat.js`, `src/composables/useChatProcessor.js` | `YouTubeLiveChat.js` ต้องส่งข้อความใหม่ทั้งหมดในรอบ Poll เข้าคิวพร้อมกัน (`Promise.allSettled`) เพื่อให้ `incomingBatchQueue` รวบประมวลผลและเรียงตาม `publishedAt` ภายในหน้าต่าง 80ms เดียว ไม่หน่วงสะสม `80ms × N` |
| 13.10 | Lazy Short-Circuit Regex, Cached Runs & Bounded Voice Sync | `src/composables/useChatProcessor.js` | ประมวลผล 7 Buy Regex แบบ Lazy Short-Circuit (หยุดทันทีเมื่อเจอแพทเทิร์นที่ตรง), แคชผลลัพธ์ `getMessageRuns()`, และจำกัดการดึง `voice_chats/${videoId}` ด้วย `limitToLast(10)` |
| 13.11 | Shared Singleton `AudioContext` & Idle Celebration Preload | `src/composables/useAudio.js`, `src/services/TextToSpeech.js`, `src/utils/celebration.js` | แชร์ `AudioContext` ตัวเดียวทั่วทั้งแอป และโหลดไฟล์เสียงพลุฉลองล่วงหน้าในช่วงเบราว์เซอร์ว่าง (`requestIdleCallback`) เพื่อไม่ให้แย่งแบนด์วิดท์ขณะเริ่มไลฟ์ |
| 13.12 | Service Worker Real-Time API Bypass, Queue Badge Containment & GPU/Touch Hygiene | `vite.config.js`, `src/components/StockItemCard.vue`, `src/components/StockGrid.vue`, `src/composables/usePullToRefresh.js` | ยกเว้น `/liveChat/messages` และ `texttospeech.googleapis.com` จาก Workbox `runtimeCaching`, วาง `.queue-badge` ไว้ภายในขอบการ์ด (`top: 5px; right: 5px;`) เพื่อไม่ให้ถูกตัดขอบจาก `content-visibility: auto`, เปิด `will-change` เฉพาะการ์ดที่กำลังแสดงแอนิเมชัน, และตัดจบ `touchstart` ทันทีเมื่อ `scrollTop > 5` |
| 13.13 | Module Scope Regex, ReDoS Prevention & Unicode Property Escapes | `src/utils/addressParser.js`, `src/services/TextToSpeech.js`, `src/stores/voiceLearning.js`, `src/components/ChatPanel.vue` | รวม regex ทั้งหมดเป็นค่าคงที่ระดับ Module Scope, ใช้ Non-overlapping Token Partitioning ป้องกัน Catastrophic Backtracking (`adminProxyNameFirstRegex`), ใช้ LRU Cache สำหรับ Dynamic RegExp ใน `ChatPanel.vue` (`proxyHighlightRegexCache`), อัปเกรด `TTS_EMOJI_REGEX` ด้วย `\p{Extended_Pictographic}`, และเรียงความยาวคำค้นหาใน `voiceLearning.js` ก่อน compile |
| 13.14 | Nano Banana 6-Tier Rank Badges & 2-Row Clean Chat Header | `src/utils/customerTierUtils.js`, `src/components/CustomerTierBadge.vue`, `src/assets/tiers/tier-*.webp`, `src/__tests__/customerTierUtils.test.js`, `src/components/ChatPanel.vue`, `src/components/StockGrid.vue`, `src/components/StockItemCard.vue`, `src/components/ShippingManager.vue`, `src/pages/AddressPage.vue`, `src/components/HistoryModal.vue`, `src/components/Dashboard.vue`, `src/components/LiveSummaryModal.vue` | คำนวณ 6 ระดับจากยอดซื้อจริงสะสม (`salesStats.totalSpent`): `Lv.1 🌱 ลูกค้าใหม่` (`new`) ➔ `Lv.2 🥉 Bronze` (`bronze`) ➔ `Lv.3 🥈 Silver` (`silver`) ➔ `Lv.4 🥇 Gold VIP` (`gold`) ➔ `Lv.5 👑 Royal VIP` (`royal`) ➔ `Lv.6 💎 Diamond VIP` (`diamond`) แสดงผ่าน `<CustomerTierBadge />` (`.webp` โปร่งใส RGBA จาก Nano Banana) ก่อนชื่อลูกค้าทุกหน้าแบบ Display-Only ไม่ปนใน `<input>`/Firebase/TTS ข้ามเฉพาะข้อความแอดมินปกติ (ส่วนแอดมินเอฟแทนลูกค้า `proxyName` แสดงเหรียญลูกค้าเป้าหมายหน้าชื่อ); `ChatPanel.vue`/`HistoryModal.vue` ใช้หัวการ์ด 2 แถวไร้ `.chat-name-dot` พร้อมคง `tierId`/`tierTooltip` ใน `v-memo` ครบถ้วน |

---

## 🛡️ 14. ความปลอดภัยและความคงทนของระบบ (Security & Crash Prevention Invariants)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 14.1 | XSS HTML Escaping | `src/utils/dbUtils.js`, `StockGrid.vue`, `HistoryModal.vue`, `ChangelogModal.vue` | ฟังก์ชันไฮไลท์คำค้นหา (`highlightMatch`, `highlightSearch`) และ SweetAlert Modal HTML templates ต้องใช้ `escapeHtml` ก่อนฉีด `v-html` หรือ `html:` เพื่อป้องกัน Stored XSS |
| 14.2 | TTS Safety Timer & Cleanup | `src/services/TextToSpeech.js` | `utterance.onerror` ต้องเรียก `cleanupAndAdvance()` เสมอ และมี Retry limit (20 รอบ / 2s) ป้องกัน Native TTS ค้าง |
| 14.3 | Firebase Key Sanitization | `src/utils/dbUtils.js`, `src/stores/voiceLearning.js` | ข้อความที่ถูกนำไปใช้เป็น Firebase DB Path Key ต้องผ่าน `sanitizeDbKey()` เพื่อป้องกัน Exception อักขระต้องห้าม |
| 14.4 | Financial NaN Safeguard | `src/utils/deliverySync.js`, `src/stores/stock.js` | การคำนวณราคาต้องมี `isNaN()` Check เพื่อป้องกันค่า `NaN` รั่วไหลเข้าฐานข้อมูล |
| 14.5 | Firebase Atomic Transactions | `src/stores/voiceLearning.js`, `src/stores/system.js` | การอัปเดตคะแนนคำเรียนรู้เสียง และการแย่งชิงสิทธิ์ Price Detector ต้องใช้ `runTransaction` ป้องกัน Data Race Condition |
| 14.6 | Offline Queue Lock | `src/composables/useOfflineQueue.js` | `flushQueue` ต้องมี `isFlushing` guard lock + `try/finally` ป้องกันการประมวลผลซ้ำคิวออฟไลน์พร้อมกัน |


---

## 🏷️ 15. ระบบพิมพ์ใบปะหน้าพัสดุและจัดการที่อยู่อัจฉริยะ (Shipping Labels & Smart Address Parser)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 15.1 | `parseSingleAddress(text)` | `src/utils/addressParser.js` | แยกชื่อผู้รับ, เบอร์โทร, ที่อยู่ และรหัสไปรษณีย์จากข้อความแชท/Note ที่วางด่วน (Smart Quick Paste) |
| 15.2 | `extractPhone(text)` (Strict Thai Phone Regex) | `src/utils/addressParser.js` | ตรวจจับเบอร์โทรศัพท์ (06x, 08x, 09x, 02x, 03-07x, +66) โดยไม่จับตัวเลขข้ามบรรทัด และไม่จับเลข 0 จากท้ายรหัสไปรษณีย์มารวม (เช่น `20000 0875374130` แยกเป็นเบอร์ `087-537-4130` และรหัส `20000`) |
| 15.3 | `extractPostalCode(text)` | `src/utils/addressParser.js` | สกัดรหัสไปรษณีย์ 5 หลัก และไม่สับสนกับบ้านเลขที่เศษส่วน เช่น `10123/45` |
| 15.4 | `getCustomerCleanAddress(customer)` / `cleanShippingLabelAddress` | `src/components/ShippingLabelModal.vue`, `src/utils/addressParser.js` | ตัดชื่อผู้รับนำหน้า เบอร์โทรศัพท์ และรหัสไปรษณีย์ที่ติดอยู่ในข้อความที่อยู่ออกอัตโนมัติ เพื่อป้องกันการพิมพ์ซ้ำซ้อนบนใบปะหน้า |
| 15.5 | Isolated Direct Print Engine (`handlePrint`) & Font Ready Guard | `src/components/ShippingLabelModal.vue` | พิมพ์ผ่าน off-screen iframe ขนาดเท่ากระดาษจริง (ห้ามใช้ 0x0), รอ `<link id="label-font-link">` + `document.fonts.ready` ก่อนสั่งพิมพ์, ใช้ `@page { size: <width> <height>; margin: 0mm; }` ที่ถูกต้องตามมาตรฐาน W3C (ห้ามใส่ `landscape` ต่อท้ายตัวเลข 2 ค่า) และห้ามใส่ `'TH Sarabun New'` ใน `font-family` |
| 15.6 | สั่งพิมพ์รายบุคคล (`openPrintForCustomer`) | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue`, `src/components/ShippingLabelModal.vue` | เมื่อกดปุ่ม `🖨️` ที่แถวลูกค้า ต้องเปิดหน้าต่างพิมพ์และเลือกเฉพาะลูกค้ารายนั้น (1 คน) เสมอ แม้ลูกค้าจะยังไม่ได้ระบุวันส่ง |
| 15.7 | บันทึกสถานะ "พิมพ์แล้ว" (`togglePrinted`, `toggleCustomerPrinted`) | `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue`, `src/components/ShippingLabelModal.vue` | อัปเดต `labelPrinted: boolean` และ `labelPrintedAt: timestamp` ลง Firebase ทันทีเมื่อคลิกสลับ หรือเมื่อสั่งพิมพ์ใบปะหน้าเสร็จสิ้น |
| 15.8 | Customer Selector & Filter Chips | `src/components/ShippingLabelModal.vue` | ค้นหาชื่อผู้รับ, เลือก/ยกเลิกทั้งหมด, กรองเฉพาะที่ยังไม่พิมพ์ (`unprinted`) และสลับเลือกรายชื่อแบบ Checkbox ได้อย่างอิสระ |
| 15.9 | Clean Borderless WYSIWYG Label Layout (130x76mm / 76x130mm) | `src/components/ShippingLabelModal.vue` | ดีไซน์สะอาดตา ไร้กรอบดำ ผู้ส่งอยู่ซ้าย ผู้รับอยู่ขวา ขนาดตัวหนังสือสั่งพิมพ์เทียบสัดส่วน 1:1 พอดีเป๊ะตามพรีวิวบนหน้าจอ (`13.5pt` ชื่อผู้รับ, `11pt` ที่อยู่พร้อมย่ออัตโนมัติเมื่อที่อยู่ยาว, `14pt` รหัสไปรษณีย์, `9.5pt` COD/โอน, `10pt` ผู้ส่ง) พร้อมตัวเลือกปรับสเกลฟอนต์ (`labelFontScale`: พอดีตามพรีวิว / กะทัดรัด / ตัวใหญ่) |
| 15.10 | Multi-Address & Custom Recipient Name | `src/components/CustomerAddressModal.vue` | แยกชื่อผู้รับจริง (`recipientName`) จากชื่อ CF และรองรับการบันทึกหลายที่อยู่ต่อ 1 ลูกค้าลง Address Book |
| 15.11 | Duplicate Customer Detection & Atomic Merge (`findDuplicateCustomerGroups`, `buildCustomerMergePlan`) | `src/utils/addressMergeUtils.js`, `src/components/AddressMergeModal.vue`, `src/pages/AddressPage.vue`, `src/__tests__/addressMergeUtils.test.js` | ตรวจหาลูกค้าที่ซ้ำหรือมีหลายไอดีแยกกัน (`UC...` + `manual-...`/`cust_...`) โดยแสดง **ไอดี (UID/YouTube Channel ID)**, **เบอร์โทร**, และ **ที่อยู่/ผู้รับ** เปรียบเทียบกันแบบเห็นชัดเจนทั้งโหมดอัตโนมัติและโหมดเลือกคู่รวมเอง (Manual Merge), เตือนสีแดงเมื่อพบ YouTube ID/เบอร์/ที่อยู่ขัดแย้งกัน, และรวมแบบ Atomic Multi-Path Update โดยรักษาทุกที่อยู่ที่ไม่ซ้ำ, ยึด YouTube Channel ID เป็นหลัก, รวม `sessions`/`totalBookings`/วันส่งเร็วสุดครบ 100%, ปฏิบัติตาม Rule #13 สำหรับ `nicknames/`, และซิงค์ `stock/{activeVideo}` อัตโนมัติ |
| 15.12 | Address Book Safe Customer Delete (`inspectCustomerDeleteState`, `buildCustomerDeletePlan`) | `src/utils/addressMergeUtils.js`, `src/pages/AddressPage.vue`, `src/__tests__/addressMergeUtils.test.js` | เมื่อลบลูกค้าในสมุดที่อยู่ที่ไม่มีสินค้าค้างส่ง/ไม่มีวันนัดส่ง ต้องลบได้ทั้ง `address_book` และ `delivery_customers` ให้แถวหายจริง (พร้อมตัวเลือกลบเฉพาะที่อยู่สำหรับลูกค้าที่มีประวัติ VIP), บล็อกการลบถาวรเมื่อมีสินค้าค้างส่งพร้อมปุ่มลัดไปรวมชื่อซ้ำหรือลบเฉพาะที่อยู่ (ไม่ดัน `updatedAt` ขึ้นแถวบนสุด), และกรองทุกคีย์ด้วย `isValidFirebaseKey` |
| 15.13 | Flash Express Special Area Detection, Per-Customer Shipping Fee, Bottom-Left Label & 3-Layer Auto-Update (`matchFlashSpecialArea`, `syncFlashSpecialAreas`, `saveCustomerSpecialShippingFee`) | `src/utils/flashSpecialAreas.js`, `src/utils/flashSpecialAreasSync.js`, `src/utils/specialShippingFeePrompt.js`, `src/data/flashSpecialAreas.json`, `scripts/sync-flash-special-areas.mjs`, `.github/workflows/sync-flash-special-areas.yml`, `src/components/ShippingLabelModal.vue`, `src/components/ShippingManager.vue`, `src/pages/ShippingPage.vue`, `src/pages/AddressPage.vue`, `src/components/CustomerAddressModal.vue`, `src/components/LiveSummaryModal.vue`, `src/utils/addressMergeUtils.js`, `src/__tests__/flashSpecialAreas.test.js` | ตรวจจับพื้นที่พิเศษของ Flash Express ครบทั้ง 2 ตารางทางการ (`พื้นที่ห่างไกล` 357 ต. + `พื้นที่ท่องเที่ยวพิเศษ` 91 ต. = 448 ตำบล / 85 รหัสไปรษณีย์, เปิด `includeTourism` เป็นค่าเริ่มต้นพร้อมปุ่มสลับ), แยก token `ต./อ./จ.` โดยไม่ใช้ `.includes()` ดิบกับชื่อสั้น (`เพ`/`ถนน`/`วัด`/`ตรัง`), ป้องกัน False Positive บน 12 รหัสไปรษณีย์แบบบางตำบล (`20150`, `20260`, `21160`, `23000`, `81120`, `81130`, `82000`, `84220`, `85000`, `91000`, `92110`, `92120`) และขึ้นแถบ `needsReview` เมื่อไม่ระบุตำบล, ลดระดับ full-zip อัตโนมัติหาก Flash ลบตำบลออก, **รองรับระบุค่าจัดส่งพื้นที่พิเศษรายบุคคล** (`specialShippingFee` `1–9999`฿, ปุ่มด่วน `70/80/90/100/120`, ค่าเริ่มต้น `90`฿) บันทึกแบบ Atomic ลง `delivery_customers/{id}`, `address_book/{normKey}` และเฉพาะที่อยู่ที่เลือกอยู่ใน `addresses[]` (แยกค่าส่งต่อที่อยู่เมื่อสลับที่อยู่/กู้คืน/รวมลูกค้าซ้ำ, กรองคีย์ RTDB ต้องห้าม), แสดง `getCustomerSpecialAreaLabel(customer)` (ผ่าน `escapeHtml()` เช่น `พื้นที่พิเศษ(ค่าส่ง70บาท)`/`พื้นที่พิเศษ(ค่าส่ง120บาท)`) ที่มุมล่างซ้ายใต้ `โอน`/`COD` ทั้ง Landscape/Portrait ในพรีวิวและหน้าพิมพ์ + คอลัมน์ CSV `"พื้นที่พิเศษ"` พร้อมแถบปรับค่าส่งบนใบปะหน้า, ปุ่มคลิกแก้ค่าส่งใน `ShippingManager`/`ShippingPage`/`AddressPage` (`promptCustomerSpecialShippingFee` ปลอด XSS และไร้ inline `onclick`), **ตัวกรอง `🏝️ พื้นที่พิเศษ` (`specialArea`) + `⚠️ เช็กตำบลพื้นที่พิเศษ` (`specialReview`) + การ์ดสถิติคลิกกรอง + คอลัมน์ CSV บนหน้า `/address/` (`AddressPage.vue`)**, ช่องแก้ใน `CustomerAddressModal`, และอัปเดตอัตโนมัติ 3 ชั้น (snapshot + `localStorage`/Firebase RTDB `settings/flash_special_areas` + ยิง API ทางการ Flash ทุก 24 ชม. พร้อม sanity guard `upcountry >= 100, tourism >= 20` และ backoff 30 นาที + GitHub Actions รายสัปดาห์) โดยคงกฎห้าม `TH Sarabun New`, ห้าม `backdrop-filter: blur`, และห้าม `infinite` CSS animation; และพูดสรุปหลังไลฟ์จบ (`deliverySync.js` `announceShippingCustomers` / `formatSpecialAreaSummarySpeech` + `LiveSummaryModal.vue` + `shippingAnnouncer.test.js`) ให้ระบุชื่อลูกค้าที่อยู่พื้นที่พิเศษพร้อมค่าส่งบวกเพิ่ม (`+50` ห่างไกล / `+30` ท่องเที่ยวพิเศษ / `+60` ท่องเที่ยวพิเศษหมู่เกาะ — ไม่อ่านออกเสียง `"ค่าส่งตามป้าย เก้าสิบ บาท"` / `"รวมค่าส่ง เก้าสิบ บาท"`) รวมถึงลูกค้า `needsReview` ที่ต้องตรวจตำบล โดยใช้คำอ่านเลขไทยและช่องว่างไทยล้วน (ไร้ `,` `.` `+` `฿` ตามกฎ Chirp 3: HD) และแสดงค่าส่งรายบุคคลจริงในกล่องสรุป/ข้อความคัดลอก `LiveSummaryModal.vue` |

---

## ⚡ 16. ประสบการณ์ผู้ใช้และการสืบค้นข้อมูลหน้างาน (Operational UX/UI & Search Invariants v5.4.4+)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 16.1 | Stock Quick Search & Jump (`stockSearchQuery`, `handleStockSearchEnter`) | `src/components/StockGrid.vue` | ค้นหาแบบเรียลไทม์รองรับทั้งตัวเลขเบอร์สต็อก (กด Enter กระโดดไปเบอร์นั้นทันทีผ่าน `scrollToItem`) และชื่อลูกค้า/ชื่อเล่น/คิวสำรอง โดยข้าม Window Capping limit (แสดงผลแม้เบอร์ > 120) |
| 16.2 | Missing Address Indicator (`no-addr-indicator`, `hasCustomerAddress`) | `src/components/StockItemCard.vue`, `src/components/StockGrid.vue` | แสดงหมุดเตือนสีแดง "📍 รอที่อยู่" ทันทีเมื่อลูกค้าที่ได้ของยังไม่มีที่อยู่ในระบบ โดยต้องใส่ `hasCustomerAddress(owner)` ใน `v-memo` เพื่อรักษาประสิทธิภาพการเรนเดอร์ |
| 16.3 | Shipping Real-Time Search & Sub-Filter Pills | `src/components/ShippingManager.vue` | ค้นหาชื่อลูกค้า/โน้ต/ที่อยู่แบบเรียลไทม์ และปุ่มกรองด่วน "⚠️ ยังไม่มีที่อยู่" และ "🖨️ ยังไม่พิมพ์" ต้องกรองตารางได้แม่นยำทั้งแบบ Desktop Table และ Mobile Cards |
| 16.4 | Compact Connected Stream State | `src/components/Header.vue`, `src/assets/style.css` | เมื่อเชื่อมต่อไลฟ์สำเร็จ ช่อง YouTube Video ID ต้องยุบขนาดเหลือ ~95px และขยายกลับอัตโนมัติเมื่อ Hover หรือ Focus (`Shift+F` autofocus ด้วย `id="yt-video-id-input"`) |
| 16.5 | Keyboard Shortcuts Cheat Sheet Modal (`ShortcutsModal.vue`) | `src/components/ShortcutsModal.vue`, `src/components/Header.vue`, `src/App.vue` | เปิดดูตารางคีย์ลัดระบบทั้งหมดได้ผ่านปุ่ม `⚡ Tools` หรือกด `?` / `F1` บนคีย์บอร์ด |
| 16.6 | Restored UI baseline | `App.vue`, `Header.vue`, `ChatPanel.vue`, `StockGrid.vue`, `StockItemCard.vue`, `AuthGate.vue` | ตามคำขอล่าสุด คืน UX/UI เป็น v5.4.18; เทียบ source b50aca2 ยกเว้น changelog; ไม่ใช้ข้อกำหนด UI v5.4.19 ที่ถูกยกเลิก |
| 16.7 | Preserve TTS and parser on UI rollback | `TextToSpeech.js`, `GoogleTtsAudio.js`, `useAudio.js`, chat/parser tests | Google Standard/native fallback/opt-in/free boundary/FIFO/deadlines และ regex ตรง v5.4.18; รันทดสอบปัจจุบัน ไม่ใช้จำนวน 800 tests ของ v5.4.19 อ้างแทน |
| 16.8 | Original queue UX | `StockGrid.vue` | เปิด/แก้ไข/บันทึก/เลื่อนรายการตาม source v5.4.18; draft UI/dirty guard ของ v5.4.19 ถูกถอนตาม rollback และผลทดสอบเดิมเป็นประวัติเท่านั้น |
| 16.9 | Original responsive layout | `App.vue`, `Header.vue`, `ChatPanel.vue`, `system.js` | คืน chat collapse และ layout เดิม; ไม่มี mobile workspace tabs/desktop resizer/workspace.css หรือ references ของฟีเจอร์ที่ถอน; ตรวจ browser และ PWA artifacts หลังเผยแพร่ |
| 16.10 | Original appearance and order effect | `StockGrid.vue`, `ChatPanel.vue`, `StockItemCard.vue` | สี/แสง/ปุ่มเดิมตรง v5.4.18, Smart Answer เต็มกรอบและขอบดำยังอยู่, new-order timer เดิม 15000ms; เลข release เพิ่มต่อเนื่องเพื่อให้ client ตรวจพบ rollback update |
| 16.11 | Quiet Luxury Full-Width Header & Mobile Pane Tabs (v5.5.0+) | `App.vue`, `Header.vue`, `style.css` | `<Header />` อยู่เหนือ `.app-layout` เต็มความกว้าง, แสดง `.mobile-pane-tabs` ที่ `<= 900px` สำหรับสลับหน้าจอสินค้า/แชท, `.version-badge` อ่านชัดเจน, และคง `100dvh` Lenis lock |
| 16.12 | 3-Tier Stock Card, Zero Row Overlap & Animations (v5.5.0+) | `StockItemCard.vue`, `StockGrid.vue` | การ์ด 3 ระดับไม่ซ้อนทับแถวข้างล่าง (ห้ามมี `.stock-item` หรือ `aspect-ratio: 1.35` ซ้ำใน `StockGrid.vue`; ใช้ `grid-auto-rows: minmax(104px, auto); align-items: stretch;`), แสดงแอนิเมชันจองใหม่/เลื่อนคิว (`newOrders` -> `newOrderLuxPulse` / `.new-order-shimmer`) และยกเลิก (`cancelShakeEntry` / `.cancel-flash-sweep`), `.stock-search-input` ไม่ตัดคำ และ `.quick-filter-select` มีลูกศรเดียวไม่ซ้อน |
| 16.13 | Live Monitor Chat Readability, Unified Single-Card, Per-Customer Row Colors & Non-Clipping Tabs/Header (v5.6.4+) | `ChatPanel.vue`, `style.css` | ข้อความแชทใหญ่คมชัด (`1.18rem`, `#ffffff`), `.chat-panel` กว้าง `430px` (`min-width: 410px`), ใช้การ์ดชั้นเดียว (`.chat-bubble` โปร่งใสไร้กรอบซ้อน, `.chat-name` สะอาดตา, ปุ่มกรองรายคนชิดขวา), แชทลูกค้าทุกประเภทรวมถึง จอง/ส่ง ใช้แบบผสม (Hybrid): พื้นหลังไล่สีตามตัวบุคคล 360 องศา (`getCustomerRowColor()` FNV-1a + `getChatRowStyle()`) แต่ขอบและแถบซ้าย `4.5px` + ป้ายใต้รูปแสดงสีตามคำสั่ง (`#10b981` จอง, `#a855f7` ส่ง, `#f43f5e` ยกเลิกพร้อมพื้นแดงเตือนภัย, และการ์ดแอดมินสีทองพร้อมแถบซ้ายตามคำสั่ง), แถบแท็บ `.chat-intent-tabs` แสดงครบทั้ง 7 แท็บโดยไม่ล้นขอบขวา, `.btn-collapse` แบบไอคอนไม่ทำให้หัวแชทล้นขอบขวา และ `#chat-viewport` ใช้ `scroll-behavior: auto` |
| 16.14 | Quiet Luxury Shipping Manager Readability (v5.5.0+) | `ShippingManager.vue`, `style.css` | โมดอลกว้าง `1040px`, การ์ด KPI/แท็บ/ป้ายสถานะโทน Quiet Luxury, `.item-count-auto` ใช้ `white-space: nowrap` ไม่ตกบรรทัด, ปุ่มจัดการใช้ FontAwesome สม่ำเสมอ, และปุ่มลบคงเป็น non-destructive |
| 16.15 | High-Contrast Booked vs Vacant Stock Cards, Background-Free Price/Num & Drag-Select Guard (v5.6.4+) | `StockItemCard.vue`, `StockGrid.vue`, `HistoryModal.vue`, `style.css` | การ์ดสินค้าที่ **จองแล้ว** (`.stock-item.sold` สีแดงเข้ม Burgundy/Crimson สบายตาไม่แสบตา + ขอบทึบ `1.5px solid rgba(248, 113, 113, 0.65)`) แยกชัดเจนจากรายการ **ว่าง** (`.stock-item:not(.sold)` พื้นมืดจมตัว + ขอบเส้นประ `1.5px dashed`), เลขรายการ (`.stock-num` `1.2em`) และป้ายราคา (`.stock-price-pill` `1em` สีทองสว่าง) ต้องไม่มีพื้นหลังกล่องทึบ (`background: transparent; border: none;`) เพื่อให้อ่านง่ายทั้งการ์ดว่างและการ์ดจองแล้ว รวมถึงใน `HistoryModal.vue`, และลากเมาส์ผ่าน `.header`, `.stock-panel`, `.stock-item`, `.grid-item` ต้องไม่เกิดการลากคลุมสีฟ้า (`user-select: none`, โดย `input`/`textarea` ยังพิมพ์/คลุมได้ปกติ) |

---

## 🛡️ 17. ระบบจัดการบัญชีดำ (Customer Blacklist & Ban Protection v5.4.5+)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 17.1 | `isBanned(uid, name)` | `src/stores/blacklist.js` | ซิงค์ฐานข้อมูล real-time ผ่านพาธ `settings/blacklist` และตรวจสอบสถานะแบนตาม channelId หรือชื่อลูกค้าแบบ Space-Agnostic (เช่น "สมชาย ใจดี" และ "สมชายใจดี") |
| 17.2 | Zero Audio Leakage | `src/stores/chat.js` | ข้อความจากผู้ใช้ที่ถูกแบนต้องไม่ส่งเสียงอ่าน TTS หรือ SFX ข้ามอุปกรณ์ 100% |
| 17.3 | Anti-Stock Stealing | `src/composables/useChatProcessor.js` | ผู้ใช้ที่ถูกแบนต้องไม่สามารถจองสินค้า (CF), ยกเลิก, หรือแจ้งส่งได้ บันทึกแชตเป็น `type: "banned"` พร้อม `isBanned: true` |
| 17.4 | Option A Dimmed Display & 🚫 Avatar Overlay | `src/components/ChatPanel.vue` | ข้อความของผู้ใช้ที่ถูกแบนต้องแสดงผลแบบสีจาง 45% ขอบแดง มีสัญลักษณ์ `🚫` ทับบนรูปโปรไฟล์ และขยายชัดเจนเมื่อเมาส์ชี้ |
| 17.5 | Admin Quick Ban & Unban via Avatar Click | `src/composables/useChatProcessor.js`, `src/components/ChatPanel.vue` | แอดมินสามารถพิมพ์คำสั่ง `!แบน` / `!ปลดแบน` ในแชต หรือคลิกที่รูปโปรไฟล์ของลูกค้า (Avatar) เพื่อเปิดเมนูแบนได้ทันที |
| 17.6 | Modal Blacklist & Customer Edit | `src/components/BlacklistModal.vue`, `src/components/CustomerQuickEditModal.vue` | ค้นหารายชื่อแบนและจัดการแบน/ปลดแบนได้ทั้งจากเมนู ⚡ Tools และหน้าต่างแก้ไขข้อมูลลูกค้า |
| 17.7 | No Auto-Release of Prior Stock | `src/composables/useChatProcessor.js`, `src/stores/blacklist.js` | การแบนลูกค้าต้องไม่ล้างหรือปล่อยสต็อกที่เคยจองไว้ก่อนหน้าโดยอัตโนมัติ (แอดมินเป็นผู้ดำเนินการเองตามต้องการ) |

## 🕒 18. การแสดงเวลาจองย้อนหลัง (Backdated Booking Time Display)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 18.1 | `formatBackdatedCard(ts)` | src/utils/timeFormatUtils.js, src/components/StockItemCard.vue | แสดงเฉพาะไอคอนย้อนเวลา (.backdated-inline-icon) ต่อท้ายชื่อลูกค้าโดยตรง ไม่แสดงข้อความเวลา เพื่อความกะทัดรัดและคลีนตา |
| 18.2 | `formatBackdatedDetail(ts)` & `formatNormalBookingTime(ts)` | src/utils/timeFormatUtils.js, src/components/StockGrid.vue, src/components/HistoryModal.vue | ในหน้าต่างจัดการคิว (Modal) แสดงป้าย ⏳ ย้อนหลัง • วันนี้/เมื่อวาน/วันที่ HH:mm เด่นชัด และรายการปกติแสดงเวลาสะอาด 🕒 HH:mm |
| 18.3 | getBookingTooltip(ts, isBackdated) | src/utils/timeFormatUtils.js | แสดง Tooltip สุภาพและชัดเจนเมื่อนำเมาส์ชี้ (จองย้อนหลัง: วันนี้ เวลา 13:11 น.) |
| 18.4 | UI Sunset Amber Gradient Pill Badge | src/components/StockItemCard.vue, src/components/StockGrid.vue, src/components/HistoryModal.vue | ดีไซน์ป้ายรูปทรง Pill โทนสี Amber/Sunset เกรเดียนต์ ขอบเรืองแสง พร้อมไอคอนย้อนเวลา `fa-clock-rotate-left` |

---

## 💡 19. ระบบผู้ช่วยแสดงคำตอบอัจฉริยะให้แม่ค้า (Smart Seller Answer Assistant v5.4.9+)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 19.1 | `resolveSmartAnswer(chat, context)` & `isSmartQuestionText(text)` | `src/utils/smartAnswerUtils.js`, `src/composables/useChatProcessor.js` | ตรวจจับคำถามลูกค้า 5 หมวดหมู่ (`item`, `orders`, `yesterday`, `hold`, `profile`) แบบ $O(1)$ / Single-pass จากหน่วยความจำ ไม่ยิง Firebase ซ้ำ ไม่ส่งเสียงอ่าน TTS แทรก และติด `type: "question"` ให้ข้อความคำถาม |
| 19.2 | Claimed Count Verification (`CLAIMED_COUNT_REGEX`) & Non-Redundant Copy | `src/utils/smartAnswerUtils.js` | เมื่อลูกค้าพิมพ์ทวนจำนวนชิ้น (เช่น `"ของพี่ได้2ตัวใช่ไหม"`, `"พี่นับได่8"`, `"ใช่14ตัว"`) ต้องเทียบกับยอดในระบบและแสดงป้ายกระชับ `✅ ยอดตรง (X ตัว)` หรือ `⚠️ แจ้ง X (ในระบบ Y ตัว)` โดยห้ามแสดงชื่อลูกค้าซ้ำ (ยกเว้นถามแทน `isProxyTarget`), ห้ามพิมพ์รหัสสินค้าซ้ำในบรรทัดหัวข้อ, และห้ามใส่ป้ายที่อยู่/COD ซ้ำกับ `.chat-meta` ในหมวด `orders`/`item`/`yesterday`/`hold` |
| 19.3 | Full-Width Smart Answer Card & v-memo | `src/components/ChatPanel.vue` | smart-answer-card เป็น direct child ของ chat-row อยู่ใต้และนอก chat-bubble/chat-bubble-container; ใช้ grid-column 1 / -1 กว้างเต็มด้านในกรอบหลักรวมคอลัมน์รูป เว้นขอบซ้าย–ขวาเท่ากัน; หัวข้อกับปักหมุดอยู่แถวเดียว และ getSmartAnswerKey ยังใช้ใน v-memo เพื่ออัปเดตคำตอบจริงทุก field |
| 19.4 | 25s Pinned Smart HUD Banner (`pinnedSmartHud`, `pinnedHudTimer`) | `src/components/ChatPanel.vue` | เมื่อมีคำถามใหม่ที่มีข้อมูลในระบบเข้ามา ต้องปักหมุดแถบ `.smart-hud-banner` ด้านบนสุดของช่องแชทนาน 25 วินาที พร้อมปุ่มปิด `✕` และล้าง `pinnedHudTimer` ใน `onUnmounted` |
| 19.5 | แท็บกรอง `💡 คำถาม` & Cross-Panel Jump Actions | `src/components/ChatPanel.vue`, `src/components/StockGrid.vue` | แท็บ `💡 คำถาม` กรองเฉพาะคำถามลูกค้าพร้อมแสดงตัวเลขจำนวน และปุ่มคลิกรหัสสินค้า (`manowzab:jump-to-item`) / ดูรายการสะสม (`manowzab:show-owner-items`) เชื่อมต่อไปยัง `StockGrid.vue` ได้ถูกต้องพร้อมล้าง Event Listener เมื่อ Unmount |
| 19.6 | Text outline & narrow layout | `src/components/ChatPanel.vue` | ชื่อ เวลา ข้อความ และคำตอบมีขอบดำบางจาก text-shadow; ตรวจ panel กว้าง 200/280/390/440 px พร้อมชื่อยาว metadata หลายป้าย และคำตอบหลายบรรทัด ให้แผงคำตอบเต็มกรอบและไม่มี horizontal overflow; ป้ายชื่อยาวใช้ ellipsis ได้โดยยังแก้ข้อมูลลูกค้าได้ |
| 19.7 | Answer controls & scroll | `src/components/ChatPanel.vue`, `src/utils/smartAnswerUtils.js` | ปุ่มดูสินค้า #N → ส่ง manowzab:jump-to-item ถูกหมายเลข, pin/HUD ยังอัปเดตเมื่อ stock เปลี่ยน, ปิด HUD ได้ และยังหมดอายุ 25 วินาที; quick-order มี accessible name และอยู่ในกรอบ, คำตอบแยกแล้วไม่รบกวน bottom pinning หรือการเลื่อนขึ้นอ่านของผู้ใช้ |

---

## 🌊 20. ระบบเลื่อนหน้าจอเนียนนุ่ม Lenis Smooth Scrolling (v5.4.12+)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 20.1 | `useSmoothScroll(containerRef, options)` | `src/composables/useSmoothScroll.js` | เริ่มต้น Lenis กับคอนเทนเนอร์ ปรับแต่ง lerp/duration, ติดตั้ง ResizeObserver & MutationObserver สำหรับ auto-resize และคืนค่า lenis, scrollTo, resize, destroy |
| 20.2 | `v-smooth-scroll` Directive | `src/composables/useSmoothScroll.js`, `src/main.js` | ไดเรกทิฟ Vue ติดตั้ง Lenis บนคอนเทนเนอร์ใดๆ ผ่าน `<div v-smooth-scroll>` พร้อม cleanup อัตโนมัติเมื่อ unmounted |
| 20.3 | Layout 100dvh Preservation (`html.lenis, html.lenis body`) | `src/assets/style.css` | ป้องกันไม่ให้ `lenis.css` (ที่มี `height: auto`) ทำลายโครงสร้าง 100dvh และ overflow: hidden ของหน้าจอหลัก |
| 20.4 | Real-Time Chat Isolation (`data-lenis-prevent`) | `src/components/ChatPanel.vue` | ช่องแชทสด `#chat-viewport` ต้องมี `data-lenis-prevent` รับประกันว่าการเลื่อนแชทอัตโนมัติ การตรึงหมุดล่างสุด และการตรวจจับ `isUserScrolling` จะไม่ถูกดักจับหรือรบกวน 100% |
| 20.5 | Buttery-Smooth Stock Grid & Jump (`scrollToItem`) | `src/components/StockGrid.vue` | ตารางสินค้า `.stock-grid` เชื่อมต่อ Lenis เลื่อนล้อเมาส์นุ่มนวล และการกระโดดไปยังหมายเลขสินค้า (`scrollToItem`) เลื่อนแบบนุ่มนวลกึ่งกลางจออย่างแม่นยำ |
| 20.6 | Shipping Table Isolation | `src/components/ShippingManager.vue` | ตารางขนส่ง `.sm-table-wrap` ต้องมี `data-lenis-prevent` เพื่อความเร็วและการเลื่อนตารางแบบ native ที่เสถียร |

---

## 🔐 21. Firebase Authentication & Atomic Delivery Cycles (2026-10-30)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 21.1 | Firebase identity + administrator grants | `auth.js`, `useFirebase.js`, `database.rules.json` | ไม่ยอมรับ session ที่สร้างใน browser หรือ anonymous user; อ่าน/เขียนข้อมูลธุรกิจได้เฉพาะ UID ที่มี `admin_users/<UID> = true`; client แก้ grant ไม่ได้ |
| 21.2 | Login lifecycle | `App.vue`, `authStore.test.js` | เริ่ม listeners หลังตรวจสิทธิ์; logout/revoke หยุด listeners และ sign out จริง; countdown lockout ลดและปลดล็อกได้; ห้ามฝังรหัสผ่านใน `VITE_*` |
| 21.3 | Shared complete/undo transactions | `deliveryActions.js`, `deliveryState.js` | ทั้งหน้าต่างจัดส่งและหน้า shipping ใช้ helper เดียวกัน; สองเครื่องยืนยัน/ย้อนรอบเดียวกันได้เพียงครั้งเดียว; ปรับ status, sessions และ totalBookings ใน transaction เดียว |
| 21.4 | Shipped-item tracking and legacy records | `deliveryState.test.js`, `deliveryActions.test.js` | แก้ราคา/ชื่อ/UID ไม่ปลุกรายการส่งแล้ว; จองใหม่ในไลฟ์เดิมนับเฉพาะของใหม่; คืนได้เฉพาะรอบล่าสุดโดยคงรายการใหม่ไว้; ข้อมูลเก่าที่มี cycle metadata และประวัติ stock ที่ถูกล้างแล้วยังใช้งานได้ |
| 21.5 | Canonical delivery sync | `deliverySync.js`, `App.vue`, `Dashboard.vue`, `HistoryModal.vue` | ทุก writer ใช้ transaction helper กลาง; sync คนละ session พร้อมกันแล้วยอดรวมถูกต้อง; เก็บ fulfilledItems และ undo snapshot ไว้; ไม่เขียนซ้ำเมื่อค่าไม่เปลี่ยน |
| 21.6 | Firebase data representation | `deliveryState.test.js`, `scripts/verify-firebase.mjs` | รองรับ numeric-key maps ที่ Firebase คืนเป็น sparse/JSON arrays และลำดับ field ต่างกัน; ตรวจ state ฝั่ง server แยกจาก client cache ที่ตามหลังอีกเครื่องได้ |
| 21.7 | Python transcriber auth | `yt_transcriber.py`, `scripts/test_transcriber_auth.py` | ใช้บัญชีที่ได้รับสิทธิ์ผ่านตัวแปรฝั่ง Python ที่ไม่มี VITE_ เท่านั้น; ไม่ reuse token ที่หมดอายุ และไม่ส่ง transcript หากไม่มี token |
| 21.8 | Verification scope | `docs/verification-2026-10-30.md` | รัน npm test, test:transcriber, build และ test:firebase กับ Emulator; แยกผล automated ออกจาก live YouTube, เสียงจริง/iOS และเครื่องพิมพ์จริง ห้ามรายงานว่าทดสอบฮาร์ดแวร์แล้วจาก unit tests |

## ⚡ 22. Selective Reconciliation & Reactive Answer Cache (2026-10-30)

| # | ฟังก์ชัน | ไฟล์ | ต้องทำงานได้ |
|---|---|---|---|
| 22.1 | Selective delivery sync | `src/composables/useDeliveryReconciliation.js`, `src/__tests__/deliveryReconciliation.test.js` | ชุดจำลอง 300 คน: sync เริ่มต้น 300 ครั้ง, แก้ราคาหนึ่งรายการ 1 ครั้ง, เพิ่มคิวอย่างเดียว 0 ครั้ง; items ที่จัดกลุ่มตรงกับ bookingItems และยังผ่าน transaction guards เดิม ตัวเลขนี้นับ helper calls ไม่ใช่ HTTP requests |
| 22.2 | Cancellation/lifecycle | `src/__tests__/deliveryReconciliation.test.js` | sync เจ้าของเดิมและคนที่เลื่อนขึ้นคิว รวมการยกเลิกชิ้นสุดท้าย/ล้าง stock, รวมชื่อที่ normalize แล้ว, ซ่อม session ที่มาหลัง stock, ยกเลิก timer เมื่อ logout/unmount และ reset เมื่อเปลี่ยน video/login |
| 22.3 | Reactive Smart Answer cache | `src/composables/useSmartAnswerLookup.js`, `src/__tests__/smartAnswerLookup.test.js`, `src/components/ChatPanel.vue` | เรียกคำตอบซ้ำใช้ computed เดียว; nested price/chat edits และการแทน customer/address snapshots ต้องอัปเดตคำตอบ; ตรวจ blacklist/type ล่าสุดก่อนคืนค่า และให้ v-memo ใช้คำตอบครบทุก field เพื่อไม่ซ่อนการแก้ราคา/ที่อยู่; WeakMap ไม่เก็บ chat ที่ถูกตัดออกไว้ถาวร |
| 22.4 | Reproducible performance evidence | `scripts/benchmark-performance.mjs`, `docs/performance-2026-10-30.md` | รัน npm run benchmark:performance: สินค้า 300 รายการ/คำถาม 200 ข้อ/อ่าน 12 ครั้งต่อข้อความ ต้องลด resolver calls จาก 2,400 เหลือ 200; เวลาจริงขึ้นกับเครื่อง ไม่บังคับ timing เดิม และแยก synthetic, local production login, development dashboard กับ production field metrics |
| 22.5 | Dashboard proxy shipping | `src/components/Dashboard.vue` | import resolveDeliveryUid ครบ; เลือกลูกค้าแบบ proxy แล้วเพิ่มเข้าคิวส่งสำเร็จด้วย canonical key และ name key โดยไม่มี ReferenceError |

---

## 🚀 23. Release & Production Verification

| # | รายการตรวจ | หลักฐานที่ต้องบันทึก |
|---|---|---|
| 23.1 | Version/changelog | package.json, package-lock.json และ root package ใน lockfile ต้องเป็น version เดียวกัน; changelog ล่าสุดตรง version/date และเหลือประมาณ 15–20 entries; Header ใช้ ChangelogModal ที่อ่าน src/data/changelog.js ไม่เพิ่มรายการซ้ำใน Header |
| 23.2 | Firebase readiness | ระบุ project/database เป้าหมาย ตรวจ Email/Password, บัญชีไม่ disabled และ admin_users grant ก่อนเผยแพร่ login ใหม่; การ login CLI ไม่ได้ให้สิทธิ์แอดมินในแอปโดยอัตโนมัติ; การเพิ่ม/เปลี่ยนสิทธิ์ต้องอยู่ในขอบเขตที่ผู้ใช้อนุมัติ และไม่เปลี่ยนรหัสผ่านเดิมโดยพลการ |
| 23.3 | Production rules | ทดสอบ database.rules.json กับ emulator ก่อน deploy; GitHub Pages deploy ไม่ได้ deploy RTDB rules; หากเก็บ snapshot ให้แยก before/after และไม่เขียนทับต้นฉบับ จากนั้นตรวจ deployed rules เทียบ source; ไม่เก็บ token/รหัสผ่าน/ข้อมูลลูกค้าใน Git หรือรายงาน |
| 23.4 | Published artifacts | บันทึก source commit และ gh-pages commit; build ด้วย base /manowzab-v4/; ตรวจ main, shipping/, history/, address/ ได้ HTTP 200 และ HTML/entry scripts ตรงกับ build ล่าสุด |
| 23.5 | Production smoke check | เปิดหน้าเว็บจริงใน browser ตรวจ login inputs, console และ failed resources; ทดสอบ unauthenticated read ของ stock/delivery_customers/address_book ต้องถูกปฏิเสธ; แยกผลโหลดหน้า login ออกจากการเข้าสู่ระบบจริงและการทำงานหลังล็อกอิน |
| 23.6 | PWA และหลายอุปกรณ์ | อัปเดตแต่ละเครื่องเป็น version เดียวกันและเข้าสู่ระบบใหม่; ลอง reload/ปิดเปิดแอป, sync ข้อมูล, revoke และการแจ้งอัปเดตโดยไม่ขัดจังหวะไลฟ์; ระบุว่าทดสอบกับ browser/emulator หรืออุปกรณ์จริง ยังไม่ถือว่าผ่าน PWA/iPad จริงจาก build อย่างเดียว |
| 23.7 | Billing budgets / enforced limits | ตรวจ currency/monthly scope/projects/services/credits/thresholds/recipients จาก API readback พร้อม etag; alerts และ payment threshold ไม่ใช่ hard cap; ตรวจ eligibility และ response ที่ deploy จริงแยกกัน; ไม่ทดสอบด้วยการปิด production หรือสร้างค่าใช้จ่าย; หลักฐานบัญชีเก็บใน ignored local ตาม [คู่มือ](../../docs/cloud-billing-controls.md) |

---

## How to Verify & Auto-Update Policy (บังคับทำทุกครั้ง)

1. Review the diff of changed files; เริ่มจาก working tree และระบุ version/commit ที่ตรวจ
2. For each changed file, check which checklist items (by number) it relates to
3. **Read the actual source code** of affected functions to verify logic is still intact
4. If any function may be broken, **fix it immediately** before proceeding
5. **🔄 คิดและอัปเดตกฎ + `/verify` อัตโนมัติทุกครั้ง (Proactive Rule & `/verify` Auto-Evolution)**:
   - ทุกครั้งหลังแก้ไขโค้ด เพิ่มฟีเจอร์ หรือปรับปรุงระบบ ให้วิเคราะห์ทันทีว่ามีข้อกำหนดสถาปัตยกรรมใหม่ หรือมีจุดใดในไฟล์กฎ (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`) และรายการตรวจสอบใน `.agents/workflows/verify.md` ที่ควรเพิ่มหรืออัปเดตหรือไม่
   - **หากมี ต้องอัปเดตไฟล์กฎและ `/verify` ให้ทันทีโดยไม่ต้องรอให้ผู้ใช้สั่ง**
   - **ต้องรายงานให้ผู้ใช้ทราบทุกครั้ง** ว่าได้ตรวจสอบและอัปเดตกฎหรือ `/verify` ในส่วนใดบ้าง (หรือรายงานว่าตรวจสอบแล้วกฎและ `/verify` ปัจจุบันครอบคลุมครบถ้วนแล้ว)
6. เลือกคำสั่งตรวจตามส่วนที่เปลี่ยนและกฎโปรเจกต์:
   - โค้ดแอป: `npm test` และ `npm run build`; release GitHub Pages ใช้ `npm run build:gh`
   - Auth/rules/stock/delivery: เพิ่ม `npm run test:firebase` โดยเปิด Auth/RTDB emulators ก่อน ตาม [คู่มือทดสอบในเครื่อง](../../docs/firebase-auth-migration.md#ทดสอบในเครื่องโดยไม่แตะ-production); ห้ามเปลี่ยน harness ให้ชี้ production
   - Python transcriber: เพิ่ม `npm run test:transcriber`; performance: เพิ่ม `npm run benchmark:performance`
   - แก้เอกสารอย่างเดียว: ตรวจความตรงกับ source, ลิงก์, โครงสร้างตารางและ `git diff --check`; ไม่อ้างผลชุดทดสอบเก่าว่าเป็นการรันใหม่
7. รายงานแยก `ผ่าน automated`, `ผ่าน browser/manual`, `ตรวจ source เท่านั้น`, `ยังไม่ได้ทดสอบ` และ `ไม่เกี่ยวข้อง`; แนบคำสั่ง/ผล/สภาพแวดล้อมที่ใช้จริง ไม่ใช้คำว่า “ไม่กระทบ” แทนผลทดสอบ และไม่อ้างว่าทุกฟังก์ชันผ่านจาก unit tests อย่างเดียว
8. Report verification results in this format:
   ```
   ℹ️ 1.1 connectVideo — ตรวจ source เท่านั้น ยังไม่ได้ลอง live YouTube
   ✅ 21.3 complete/undo — ผ่าน Firebase emulator สอง clients ดู log/รายงานที่แนบ
   ⚠️ 4.1 queueAudio — ต้องตรวจสอบเพิ่ม (มีการแก้ไขใกล้เคียง)
   ❌ 3.1 processOrder — ระบุเคสที่ล้มเหลว; หลังแก้ต้องรันเคสเดิมซ้ำและบันทึกผล
   📋 อัปเดตกฎ & /verify — (ระบุรายการกฎและ /verify ที่อัปเดต หรือระบุว่าตรวจสอบแล้วเป็นปัจจุบัน)
   ```

---

## 📋 ผลอ้างอิงย้อนหลัง — v5.4.14 (2026-10-30)

ผลชุดนี้มาจากรอบแก้ไขและ release ก่อนหน้า การอัปเดตเอกสารครั้งนี้ไม่ได้รันทดสอบแอปใหม่ จำนวน tests/เวลาเป็นหลักฐาน ณ รอบนั้น ไม่ใช่ค่าที่ทุกรุ่นต้องเท่ากัน

| ขอบเขต | ผลที่ตรวจจริง | หลักฐาน |
|---|---|---|
| Unit/regression | npm test ผ่าน 321 tests ใน 24 files; รวม auth, delivery state/actions, selective reconciliation และ Smart Answer cache | [Release](../../docs/release-5.4.14.md), src/__tests__/ |
| Firebase integration | npm run test:firebase ผ่าน 23 checks กับ local Auth/RTDB และ actual stores; สอง clients ทดสอบจอง/คิว/ยอดรวม/complete/undo/revoke | [Verification](../../docs/verification-2026-10-30.md), scripts/verify-firebase.mjs |
| Python/build | Transcriber ผ่าน 3 tests; build:gh สร้างครบ 4 หน้าและ PWA 66 precache entries | [Release](../../docs/release-5.4.14.md) |
| Performance | 300 คน: price change 300 → 1 sync calls, queue-only 300 → 0; คำตอบ 2,400 → 200 resolutions, median งานจำลอง 1,098.23 → 112.61 ms | [Performance](../../docs/performance-2026-10-30.md) |
| Browser จำลอง | 200 answer cards, ราคาเปลี่ยนแล้วคำตอบ/ยอดจัดส่งเปลี่ยน, ค้นหารายการ 300, proxy shipping; local production login LCP 281 ms/CLS 0.00; dev interactions INP 120 ms/CLS 0.01 | [เงื่อนไขการวัด](../../docs/performance-2026-10-30.md) — ไม่ใช่ field metrics ของเว็บจริง |
| Production deploy | Source 9468d7f, gh-pages f20882e; ทั้ง 4 หน้าและ entry scripts ตรง build, rules ตรง source, owner grant พร้อม, unauthenticated data reads ถูกปฏิเสธ; หน้า login จริงไม่มี console errors/failed resources | [Release](../../docs/release-5.4.14.md) |

**ยังต้องตรวจด้วยผู้ใช้/อุปกรณ์จริง:** production password login และทุกหน้าหลังล็อกอิน, UI พร้อมกันสองเครื่องและ reconnect, live YouTube/API key rotation, Google/native TTS กับเสียงจริงและ iOS unlock, เครื่องพิมพ์/ขนาดฉลาก, PWA update บนอุปกรณ์ที่ติดตั้งอยู่ รวมถึงการตั้งค่าบัญชี Python transcriber ของเครื่องใช้งานจริง ห้ามเปลี่ยนสถานะรายการเหล่านี้เป็นผ่านจากหลักฐาน emulator/build เพียงอย่างเดียว

## 🎨 ผลตรวจ UI เพิ่มเติม — Smart Answer (2026-10-30)

- เปลี่ยนเฉพาะโครงสร้าง/สไตล์ ChatPanel และข้อความปุ่มดูสินค้า; คง answer resolver, computed cache และ event handlers เดิม
- ตรวจ component จริงผ่าน local fixture ที่ใช้ข้อมูลจำลองใน memory และ mock customer listeners; ไม่ใช่การทดสอบ Firebase integration หรือ production login
- Panel 200/280/390/440 px: คำตอบอยู่นอกฟองข้อความ เป็นลูกของกรอบหลัก กว้างเต็มด้านใน และไม่ล้นกรอบ; ชื่อยาว/metadata wrap, ตรวจขอบดำจาก computed styles และตรวจภาพ desktop/mobile emulation
- ทดสอบปุ่มดูสินค้าได้ itemId 16, pin เปิด HUD, เปลี่ยนข้อมูล stock แล้วคำตอบในการ์ด/HUD อัปเดต และ bottom gap เป็น 0 เมื่ออยู่ท้ายแชต
- npm test ผ่าน 321 tests; npm run build ผ่านครบ 4 หน้าและ PWA หลังปรับ UI รอบออกแบบ ยังไม่ได้ deploy ณ ตอนนั้น; เผยแพร่ภายหลังใน release 5.4.15 ตามผลล่าสุดด้านล่าง
- ผลบนอุปกรณ์จริง/เสียง/เครื่องพิมพ์และ UI สองเครื่องยังอยู่ในขอบเขตที่ต้องตรวจเพิ่มตามรายการก่อนหน้า

## 🚀 ผลตรวจ release ย้อนหลัง — v5.4.15 (2026-10-30)

- รันใหม่ในรอบ release: npm test ผ่าน 321 tests/24 files, test:firebase ผ่าน 23 checks, test:transcriber ผ่าน 3 tests, build:gh ผ่านครบ 4 หน้าและ PWA
- Benchmark counts ผ่าน: initial 300, price change 1, queue-only 0 sync calls; resolver 2,400 → 200 ครั้ง ตัวเลขเวลาแยกบันทึกใน release report และไม่ใช้แทนความเร็ว production
- Browser fixture: panel 200/280/390/440 px ไม่ล้น; black outlines และ full-width panel ถูกต้อง; jump itemId 16, pin/HUD reactive และหมดอายุ, quick-order dialog เปิด/ยกเลิกได้, question tab กรอง 3 คำถามโดยไม่รวม buy
- Scroll: อยู่ท้ายแชตแล้วข้อความใหม่ตามลงล่าง และเลื่อนขึ้นอ่านแล้วไม่ถูกดึงลงเมื่อมีข้อความใหม่
- ตรวจครบทุกหมวดโดยแยก automated/browser/source review/อุปกรณ์จริงตาม [coverage report](../../docs/release-5.4.15.md#checklist-coverage); production rules และ admin grant ตรวจแบบอ่านอย่างเดียว พร้อมใช้งานเดิม
- Deploy 5.4.15 สำเร็จ: source c4cec82, gh-pages 8ecfc81; HTML/entry JS ทั้ง 4 หน้าตรง build, browser โหลด CSS แผงเต็มความกว้างแล้ว ไม่มี failed resources/console errors ที่หน้า login; unauthenticated data reads ถูกปฏิเสธ ดู [release report](../../docs/release-5.4.15.md#deployment)
- เสียง/เครื่องพิมพ์/iPad จริง, PWA update บนอุปกรณ์ที่ติดตั้งอยู่ และ production password login ยังไม่ได้ทดสอบในรอบนี้


## 💬 ผลตรวจก่อน release — Chat Regex v5.4.16 (2026-10-31)

- วิเคราะห์ 5 CSV ครบ 307 ข้อความ; replay เปลี่ยน 19 แถว (16 ประเภท และ 3 ชื่อ/วิธีประมวลผล) ไม่ส่ง log จริงเข้าฐานข้อมูล
- npm test ผ่าน 730 tests/28 files รวม corpus 307 และ actual-processor side-effect/FIFO guards; npm run build ผ่าน 4 หน้า + PWA
- test:firebase ผ่าน 23 checks กับ local Auth/RTDB; test:transcriber ผ่าน 3 tests; benchmark counts ผ่าน (300/1/0 sync calls, 2,400 → 200 resolutions)
- เก็บ raw logs ใน ignored tmp และย้ายต้นฉบับเข้า old ด้วย hash verification/ไม่เขียนทับตาม archive manifest
- ณ รอบวิเคราะห์ยังไม่มี deploy; เผยแพร่ภายหลังตามผล release ด้านล่าง ส่วน live YouTube/เสียง/อุปกรณ์จริง/production password login ยังไม่ได้ตรวจ ดู [รายงานและขอบเขต](../../docs/chat-regex-review-2026-10-31.md)


## 🚀 ผลตรวจ release ย้อนหลัง — v5.4.16 (2026-10-31)

- รันใหม่ก่อนเผยแพร่: npm test ผ่าน 730 tests/28 files, test:firebase ผ่าน 23 local emulator checks, test:transcriber ผ่าน 3 tests, build:gh ผ่าน 4 หน้าและ PWA 66 precache entries
- Benchmark counts ผ่าน: sync 300/1/0 ครั้งและ answer resolutions 2,400 → 200; เวลาจำลอง 1,222.85 → 117.14 ms ในรอบนี้ ไม่ใช่ production field metric
- Source 088f143 และ gh-pages 88a66a2 เผยแพร่แล้ว; main/shipping/history/address ได้ HTTP 200 และ HTML/entry JS ตรง build; sw.js กับ manifest ตรง build เช่นกัน
- Browser หน้า login โหลด main-DTiVVHIt.js, มี email/password inputs, 27 network requests สำเร็จ และไม่พบ console warnings/errors; unauthenticated stock/delivery_customers/address_book reads ถูกปฏิเสธ HTTP 401
- กฎ/verify 2.11–2.15 อัปเดตแล้ว; raw logs ไม่อยู่ใน Git; ไฟล์ที่วิเคราะห์ 5 ไฟล์ย้ายเข้า old โดย hash ตรงและรักษาไฟล์ชื่อซ้ำเดิม
- ตรวจครบทุกหมวดโดยแยก automated/browser/source review/ยังไม่ได้ตรวจจริงตาม [coverage report](../../docs/release-5.4.16.md#checklist-coverage); production password login, live YouTube, เสียง/iOS/เครื่องพิมพ์จริง และ installed-device PWA update ยังไม่ได้ทดสอบ


## 🔊 ผลตรวจ Native Thai TTS — v5.4.17 (2026-11-02)

- ผู้ใช้เลือกไม่มีค่าบริการ TTS; ไม่เปิด Billing และไม่เปลี่ยน payment/account settings
- npm test ผ่าน 745 tests/29 files; build:gh ผ่าน 4 หน้าและ PWA 66 entries; free build ไม่มี endpoint text:synthesize และไม่มีคีย์ Google TTS เดิมทั้งสอง
- Browser fixture ใช้ Header, system store, useAudio และ TextToSpeech จริง ปิดเฉพาะ shipping listener ของ Header และใช้ review environment; saved standard ย้ายเป็น native และไม่มี Cloud key
- Microsoft Pattara (Thai, localService=true) ได้ start/end ครบทั้งปุ่ม TH ฟรี และคิว สมใจ 15 / มะระ จอง 26 ตามลำดับ; Cloud request count = 0; การฟังเสียงด้วยหูและอุปกรณ์อื่นต้องตรวจแยก
- หมวด auth/rules/stock/delivery ใช้ source เดิมและ unit suite รอบนี้ ไม่ได้รัน Firebase emulator ใหม่สำหรับการเปลี่ยน TTS นี้; ผล 23 checks ของ v5.4.16 เป็นหลักฐานย้อนหลัง
- รายละเอียดและสถานะเผยแพร่ดู [release report](../../docs/release-5.4.17.md)


## 🚀 ผลตรวจ release ล่าสุด — v5.4.17 (2026-11-02)

- Source 9e1c81d และ gh-pages 90e6940 เผยแพร่แล้ว; ทั้ง 4 หน้า/entry scripts, sw.js และ manifest ตรง build; ทุกหน้าได้ HTTP 200
- เว็บจริงโหลด main-67CtCFLO.js และ actual system store แสดง v5.4.17, mode=native, cloudEnabled=false, ไม่มี Cloud keys; จำลอง saved standard ก่อน boot แล้วเปลี่ยนเป็น native สำเร็จ
- หน้า login ไม่มี console warnings/errors; 27 network requests สำเร็จ; unauthenticated stock/delivery_customers/address_book ถูกปฏิเสธ HTTP 401
- กฎโหมดฟรี/verify 4.5/4.13/4.14/4.16 อัปเดตแล้ว; ไม่เปิด Billing หรือเปลี่ยนการชำระเงิน; fixture server หยุดแล้ว
- ผ่าน 745 tests/29 files และ browser speech events ตามผลด้านบน; ไม่มีการอ้างว่าทดสอบเสียงด้วยหู/อุปกรณ์อื่นหรือ production password login แล้ว ดู [ขอบเขตครบทุกหมวด](../../docs/release-5.4.17.md#checklist-coverage)


## 🔊 ผลตรวจรุ่นเตรียมเผยแพร่ — v5.4.18 (2026-11-02)

- npm test ผ่าน 772 tests/32 files รวม loader, actual TTS service, outer FIFO/reset และ migration ครั้งเดียว; corpus แชต 307 แถวยังผ่าน
- build:gh ผ่านครบ 4 หน้าและ PWA 66 entries; free-check build ผ่าน และ artifact audit ยืนยัน free bundle ไม่มี synthesize endpoint/คีย์ TTS เดิม
- Browser fixture ใช้ Header/system/useAudio/TextToSpeech จริงในสอง isolated contexts: Cloud opt-in ย้าย native เป็น standard และเล่นสองข้อความตามลำดับ สูงสุด 1 source ต่อ context; โหลดข้อความถัดไปก่อนเสียงแรกจบ ช่องว่างจำลองประมาณ 4ms
- Mock Billing failure ทำให้ Microsoft Pattara อ่านสองข้อความสำรอง มี start/end ครบตามลำดับและคิวจบ; payload Cloud ใน fixture เป็น MP3 จำลอง จึงไม่ใช่หลักฐานว่า live Google ใช้งานได้
- ช่วงเตรียมพบ HTTP 403 BILLING_DISABLED; หลังผู้ใช้แก้บัตรเอง ตรวจ Billing open=true และทั้งสองคีย์ HTTP 200 ได้ MP3 11,520 bytes (mono 24kHz, 1.44s), full response 538/478ms; agent ไม่ได้ชำระเงิน เปลี่ยนบัตร ซื้อเครดิต หรือเปลี่ยน Billing
- อัปเดตกฎทั้ง 4 ไฟล์และ verify 4.13/4.14/4.17/4.18 แล้ว; ก่อน deploy รันใหม่ npm test ผ่าน 772 tests/32 files และ build:gh ผ่าน; ผลเผยแพร่บันทึกด้านล่างเมื่อสำเร็จ
- Live browser fixture สอง isolated contexts ใช้คีย์จริง #1/#2 และ services จริงกับข้อความจำลอง: HTTP 200 สองข้อความต่อ context, Cloud start/end ครบ FIFO, max active source=1, ไม่ fallback และ error=null; header latency 286–583ms และ gap จำลองสภาพแวดล้อมนี้ 2–5ms ไม่ใช่ค่ารับประกัน production
- ผล Firebase emulator ของรุ่นก่อนเป็นหลักฐานย้อนหลัง รอบนี้รัน unit/regression และ browser fixture; เสียงผ่านลำโพงจริง สองอุปกรณ์จริง iPad/installed PWA/เครื่องพิมพ์/live YouTube และ production password login ยังไม่ได้ทดสอบ ดู [ขอบเขตและขั้นตอนต่อ](../../docs/release-5.4.18.md)


## 🚀 ผลตรวจ release ล่าสุด — v5.4.18 (2026-11-02)

- Source 0574a37 / gh-pages 6e9bab0 เผยแพร่แล้ว; main/shipping/history/address และ entry scripts ตรง build, HTTP 200; sw.js และ manifest ตรงเช่นกัน
- เว็บจริงโหลด main-CYE8PLUZ.js; actual store version v5.4.18, mode standard, Cloud enabled=true; จำลอง saved native ของรุ่นเดิมแล้ว migrate เป็น standard สำเร็จ
- หน้า login ไม่มี console warnings/errors และ 27 requests แรกสำเร็จ; unauthenticated stock/delivery_customers/address_book ยัง HTTP 401; ไม่ได้ลอง production password login/ข้อมูลธุรกิจจริง
- ยิงข้อความจำลองจากโดเมน production ด้วยคีย์จาก actual store ทั้งคู่ได้ HTTP 200 และ MP3 13,632 bytes ต่อคีย์ ใช้เวลา 341/906ms; แยกหลักฐานนี้จาก browser fixture ที่ทดสอบ actual queue/playback และจากอุปกรณ์จริง
- npm test ผ่าน 772 tests/32 files และ build:gh ผ่าน; อัปเดตกฎ/verify 4.13/4.14/4.17/4.18 พร้อมผล Billing recovery และ deployment; ดู [รายงานรุ่น](../../docs/release-5.4.18.md)

## 🎨 ผลตรวจ UX/UI — v5.4.19 (2026-11-02)

- ทำครบ 6 ข้อที่อนุมัติ: connection/receipt age, เสียงตาม engine จริงแยกเครื่อง, draft คิว, responsive workspaces/resize, touch/keyboard และสี/เอฟเฟกต์ที่อ่านง่าย
- npm test ผ่าน 800 tests/33 files; build:gh ผ่าน 4 หน้า + PWA 66 entries; test:firebase ผ่าน 23 checks กับ localhost demo project และ actual stores/two clients; test:transcriber ผ่าน 3 tests
- Benchmark sync 300/1/0 calls และ answer resolution 2400 → 200; เวลาจำลองไม่ใช่ค่ารับประกันเว็บจริง
- Browser actual App กับ auth/database mock เฉพาะ ignored local fixture: desktop 1024/1280 และ mobile emulation 320/390/768px, resize pointer/keyboard/persist, local preferences ต่าง contexts, CSV 83 messages, dirty discard/cancel/save failure/retry/save-next, focus trap และ Escape ผ่าน
- จับเวลา new-order class หายที่ 15006ms; incoming order ไม่เปลี่ยน mobile chat tab; reduced motion ปิด animation; Smart Answer full-width/ขอบดำ/filter/pin/jump และ bottom pin/อ่านย้อนหลังผ่าน
- อัปเดตกฎทั้ง 4 ไฟล์และ verify 16.6–16.10; รายละเอียดและสถานะเผยแพร่ดู [release report](../../docs/release-5.4.19.md)
- เสียงลำโพงจริง/สองอุปกรณ์จริง/iOS/installed PWA/live YouTube/เครื่องพิมพ์ และ production password login ยังไม่ได้ทดสอบในรอบนี้; ไม่อ้างว่า unit/fixture คือการทดสอบทั้งหมดบนระบบจริง

## 🚀 ผลเผยแพร่ล่าสุด — v5.4.19 (2026-11-02)

- Source 594def4 / gh-pages 1760466; หลังรอ Pages propagation ตรวจ main/shipping/history/address และ entry scripts ตรง build ทั้งหมด, sw.js/manifest ตรง และ HTTP 200
- เว็บจริงโหลด main-B72hritM.js; actual store v5.4.19, Cloud enabled=true, mode=standard; login labels/password visibility ผ่าน, 28 requests ได้ 200/304, ไม่มี console warnings/errors
- unauthenticated stock/delivery_customers/address_book ยังคงถูกปฏิเสธ HTTP 401; ไม่ได้ลอง production password login หรือเขียนข้อมูลธุรกิจจริง
- Cloud/free artifact audit และ diff check ผ่าน; fixture tabs ปิดและ localhost server ของงานหยุดแล้ว; ขอบเขตการตรวจและอุปกรณ์จริงที่ยังไม่ทดสอบดู [release report](../../docs/release-5.4.19.md)

## ↩️ ผลตรวจคืน UX/UI v5.4.18 — release v5.4.20 (2026-11-02)

- ผู้ใช้ขอย้อน UX/UI กลับ v5.4.18: source ใต้ src ตรง b50aca2 ยกเว้น changelog และเก็บ trailing whitespace 1 จุด; diff แบบ ignore-space-at-eol ยืนยันตรงกัน
- ถอน UX v5.4.19 และ tests/helpers ที่ใช้เฉพาะฟีเจอร์ที่ถอน; ไม่คืน parser/TTS ไปก่อน v5.4.18 และไม่แก้ Billing/ข้อมูลธุรกิจ; ใช้ release 5.4.20 เพื่อให้ client ตรวจพบ update
- npm test ผ่าน 772 tests/32 files, build:gh ผ่าน 4 หน้า/PWA 66 entries และ free-check build/audit ผ่าน; changelog 20 entries; diff check ผ่าน
- Firebase Emulator ผ่าน 23 checks ด้วย actual stores/two clients ใน localhost demo project หลังเริ่ม Auth แยกแก้ startup timeout ของรอบแรก
- Browser fixture actual App กับ mock auth/database: desktop 1280px/mobile emulation 390px เห็น layout/ปุ่ม/สี/คิวเดิม ไม่มี tabs/resizer/status ใหม่; collapse เปิดปิดได้; แก้ชื่อและบันทึกคิวได้; Smart Answer เต็มกรอบ/ขอบดำ/filter/pin ยังทำงาน; timer รายการใหม่เดิม 15000ms
- อัปเดตกฎทั้ง 4 ไฟล์และ verify 16.6–16.10 ให้ตรง baseline ล่าสุด; ผล 800 tests และ UX checks ของ v5.4.19 ด้านบนเป็นประวัติ ไม่ใช่ข้อกำหนด active หลัง rollback
- ยังไม่ได้ทดสอบ production password login, live YouTube/Google synthesis, สองอุปกรณ์/เสียง/iPad/เครื่องพิมพ์/installed PWA จริงในรอบนี้; ดู [release report](../../docs/release-5.4.20.md)

## 🚀 ผลเผยแพร่ UX/UI แบบ v5.4.18 — release v5.4.20 (2026-11-02)

- Source 6d247e9 / gh-pages 7b1efa3 เผยแพร่แล้ว; ตรวจ HTML/entry scripts main/shipping/history/address, sw.js และ manifest ตรง final build หลังรอ Pages propagation
- เว็บจริงโหลด main-CsYnv42a.js; store v5.4.20, Cloud enabled=true/mode standard และไม่มี state mobilePanel/chatPanelWidth ของ UI ที่ถอน; หน้า login ไม่มี console warnings/errors
- unauthenticated stock/delivery_customers/address_book ยังคง HTTP 401; ยังไม่ได้ production password login หรือเขียนข้อมูลธุรกิจจริง
- localhost fixture/Auth/RTDB หยุดแล้ว (5190/9098/9009 ไม่ listen); หลัง emulator ผ่าน 23 checks มี Vite dependency-scan cancellation ตอน teardown ซึ่งแยกจากผล build/test ที่ผ่าน ดู [release report](../../docs/release-5.4.20.md)

## 📦 ผลตรวจ Legacy Shipment Review & Non-Destructive Shipping Removal — v5.4.21–v5.4.23 (2026-11-06 ถึง 2026-11-08)

- **v5.4.21–v5.4.22 (Legacy Shipment Review)**: รองรับการกดส่งแล้ว (`✅` `markDone`) เมื่อรอบเก่าที่มีแต่จำนวนรวม (`count > 0`, ไม่มี `items` array) มีรายการใน `stock/${videoId}` ไม่ตรงกับยอดที่บันทึกไว้ (เช่น บันทึกไว้ 2 ชิ้น แต่พบในกระดาน 0 หรือ 6 ชิ้นจากรอบก่อนหน้า เช่น `aAs6hsbgtpg` ของคุณอาทิตยา) โดยเปิดหน้าต่างให้ตรวจพัสดุและยืนยันยอดจริงแทนการบล็อก พร้อมบันทึก `fulfilledItems` เพื่อไม่ให้ยอดเก่าดีดกลับมาค้างส่ง และคงยอดเดิมเมื่อกดย้อนสถานะ (`↩️`)
- **v5.4.23 (Non-Destructive Shipping Removal)**: แก้ปุ่มถังขยะ (`🗑️` `deleteCustomer` / `removeFromShippingList`) ใน `ShippingManager.vue` และ `ShippingPage.vue` ไม่ให้ลบรายชื่อออกจาก `delivery_customers` เด็ดขาด เปลี่ยนเป็น `unscheduleDeliveryState` (`deliveryDate: null`, `labelPrinted: false`, `labelPrintedAt: null`, คง `status: 'pending'`) เพื่อย้ายกลับไปหมวด `🛋️ ฝากสินค้า` โดยคงรายชื่อ ยอดสะสม ที่อยู่ และประวัติครบ 100% พร้อม `restoreDeletedAddressBookCustomers()` กู้คืนรายชื่อที่มีอยู่ใน `address_book` แต่เคยถูกลบออกจาก `delivery_customers`

## 💬 ผลตรวจ Chat Log Regex Hardening — v5.4.24 (2026-11-08)

- วิเคราะห์ไฟล์แชทสดจริง 5 ไลฟ์ (31 ต.ค. – 7 พ.ย. 2569 รวม 261 แถว): ป้องกัน `คนส่ง`/`พิมพ์ส่ง` ไปติด `SHIPPING`, รองรับ `ยังไม่ต้องแพ็ค` เป็น `holdRegex`, แยก `พร้อมโอน โอนทางไหนค่ะ` เป็น `QUESTION`, รองรับคำถามภาษาถิ่น/ฝากถาม (`ขายให่แม่มัย`, `52ยายใส่ดัยบ่อนาง`, `65 นะคะคุณอ้อยถามว่า 65`), รองรับการจองที่มีสีคั่นหรืออีโมจิ YouTube ยาว (`77สีขาวค่ะ 60`, `สนใจรายการที่9`, `:emote:...`), รองรับโน้ตแอดมินชื่อนำหน้าถามอก (`วาสนา แก้วใหญ่ 31 อกเท่าไหร่`) และบล็อกวลีสนทนาไม่ให้จำผิดเป็นชื่อลูกค้า

## 🏷️ ผลตรวจใบปะหน้าพัสดุความร้อน (Thermal Shipping Label Typography & Clean Address) — v5.4.25 (2026-11-09)

- **สาเหตุที่แก้ไข**:
  1. ถอด `'TH Sarabun New'` ออกจาก `font-family` ทั้งหมดใน `src/components/ShippingLabelModal.vue` เพราะบนเครื่อง Windows ที่ติดตั้งฟอนต์ดังกล่าวไว้ เมื่อ Google Font (`Sarabun`) ใน `iframe` ขนาด `0x0` โหลดไม่ทันภายใน 250ms เบราว์เซอร์จะตกลงไปใช้ `TH Sarabun New` ซึ่งทำให้ตัวอักษรไทยเล็กลงและบางลง ~35% ที่ขนาด `pt` เดียวกัน
  2. ปรับ `iframe` สำหรับพิมพ์ใน `handlePrint()` ให้มีขนาดเท่ากระดาษจริงนอกจอ (`width: pageWidth; height: pageHeight; left: -9999px; visibility: hidden;`) และรอทั้งเหตุการณ์ `load` ของ `<link id="label-font-link">` ร่วมกับ `document.fonts.ready` (มี timeout guard 800ms) ก่อนสั่ง `print()`
  3. แก้ไข `@page { size: 130mm 76mm landscape; }` ซึ่งผิดไวยากรณ์ W3C CSS Paged Media (ห้ามใส่ `<length> <length>` ร่วมกับ `landscape`) เป็น `@page { size: ${pageWidth} ${pageHeight}; margin: 0mm; }` ที่ถูกต้องตามมาตรฐาน
  4. ขยายขนาดและเพิ่มความหนาตัวอักษรสำหรับเครื่องพิมพ์ความร้อน 203 DPI (`receiver-name: 16.5pt / 700`, `receiver-addr: 13.5pt / 600` พร้อมย่ออัตโนมัติเมื่อที่อยู่ยาวเกิน 85/130 ตัวอักษร, `receiver-zip: 18pt / 800`, `receiver-phone: 13.5pt / 700`, `sender-name: 12pt / 700`, `meta-payment-row: 12.5pt / 800`)
  5. เพิ่ม `cleanShippingLabelAddress` ใน `src/utils/addressParser.js` และเชื่อมกับ `getCustomerCleanAddress` ใน `src/components/ShippingLabelModal.vue` เพื่อตัดชื่อผู้รับนำหน้า เบอร์โทรศัพท์ และรหัสไปรษณีย์ที่ซ้ำซ้อนอยู่ในบรรทัดที่อยู่ออกอัตโนมัติ (ทดสอบ regression เคส `คุณสายบัว บุญพิมล 156/2 หมู่5 ต.บางทราย อ.เมือง จ.ชลบุรี 20000 โทร.061-941-9895` ➔ `156/2 หมู่5 ต.บางทราย อ.เมือง จ.ชลบุรี`)
- **ผลตรวจ Automated & Build**:
  - `npm test` ผ่าน **838 tests ใน 32 ไฟล์** (รวม `src/__tests__/addressParser.test.js` 20 tests ตรวจ `cleanShippingLabelAddress` และตรวจ source ของ `ShippingLabelModal.vue` ว่าไม่มี `'TH Sarabun New'`, ไม่มี `@page ... mm ... mm landscape`, และมีขนาดฟอนต์ `16.5pt` / `13.5pt` / `18pt` ครบถ้วน)
  - `npm run build` และ `npm run build:gh` ผ่านครบ 4 หน้า (`index.html`, `shipping/index.html`, `history/index.html`, `address/index.html`) และ PWA 65 precache entries
  - อัปเดตกฎโปรเจกต์ครบทั้ง 4 ไฟล์ (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`) และรายการตรวจสอบข้อ `6.6`, `15.4`, `15.5`, `15.9` ใน `.agents/workflows/verify.md`
  - **ยังต้องตรวจด้วยอุปกรณ์จริง**: การสั่งพิมพ์ออกเครื่องพิมพ์สติกเกอร์ความร้อนจริงหน้างานหลังรีเฟรชเป็น `v5.4.25`

## 🏷️ การปรับเทียบขนาดฟอนต์ใบปะหน้าสั่งพิมพ์ให้ตรงตามพรีวิว 1:1 (WYSIWYG Shipping Label Font Calibration) — v5.4.26 (2026-11-10)

- **สาเหตุที่แก้ไข**:
  ผู้ใช้แจ้งฟีดแบ็กจากการใช้งานจริงกับเครื่องพิมพ์บลูทูธความร้อน (A70 Pro) ว่า *"ใบปะหน้า ตอนพรีวิวขนาดตัวหนังสือพอดี แต่พอสั่งปริ้นตัวหนังสือใหญ่ไป อยากได้ขนาดตอนพรีวิว"*
  จากการตรวจสอบพบว่าในเวอร์ชัน 5.4.25 ขนาดฟอนต์สั่งพิมพ์ใน `handlePrint()` ถูกปรับขยายเป็น `16.5pt` / `13.5pt` / `18pt` ซึ่งคิดเป็นสัดส่วนสูงกว่าขนาดบนพรีวิวการ์ดหน้าจอถึง 20%–36% ส่งผลให้ข้อความตัวใหญ่แน่นเกินไปเมื่อเปิดหน้าต่างสั่งพิมพ์ของเบราว์เซอร์
- **สิ่งที่ดำเนินการ**:
  1. คำนวณอัตราส่วนเรขาคณิตระหว่างการ์ดพรีวิวบนหน้าจอ (580px x 339px) กับขนาดกระดาษพิมพ์จริง (130mm x 76mm = 368.5pt x 215.4pt) ทำให้ได้สเกลแปลงขนาดพิกเซลพรีวิวเป็น `pt` สิ่งพิมพ์ที่แม่นยำ `0.635 pt/px`
  2. ปรับขนาดฟอนต์สั่งพิมพ์เริ่มต้นให้สอดคล้องกับพรีวิวแบบ 1:1:
     - ชื่อผู้รับ (`receiver-name`): `13.5pt` (ชื่อยาว `11.5pt`)
     - ที่อยู่ผู้รับ (`receiver-addr`): `11pt` (ที่อยู่ยาว `9.8pt` / ยาวพิเศษ `8.8pt`)
     - รหัสไปรษณีย์ (`receiver-zip`): `14pt` (ความหนา 800 ชัดเจน)
     - เบอร์โทรผู้รับ (`receiver-phone`): `11pt`
     - ข้อมูลผู้ส่ง (`sender-name: 10pt`, `sender-addr: 8.5pt`, `sender-phone: 8.5pt`)
     - ข้อมูลระบบและสถานะจัดส่งมุมล่างซ้าย (`meta-system-name: 9pt`, `meta-payment-row: 9.5pt`)
     - ข้อความขอบคุณ (`card-footer`): `9pt`
  3. เพิ่มตัวเลือกสเกลขนาดตัวอักษร (`labelFontScale`) ในแถบเมนูตัวเลือกของ `ShippingLabelModal.vue`:
     - `"preview"`: พอดีตามพรีวิว (แนะนำ / ค่าเริ่มต้น 100%)
     - `"compact"`: กะทัดรัด (ย่อ -10%)
     - `"large"`: ตัวใหญ่ (+20%)
     บันทึกลง `localStorage` (`manowzab_label_font_scale`) อัตโนมัติ โดยสเกลนี้จะปรับทั้งพรีวิวบนจอและหน้าสั่งพิมพ์พร้อมกันแบบ WYSIWYG
- **ผลตรวจ Automated & Build**:
  - `npm test` ผ่าน **838 tests ใน 32 ไฟล์**
  - `npm run build` ผ่าน 100% ครบทุก entry point
  - อัปเดตกฎและเอกสารสถาปัตยกรรมครบถ้วน (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`, `.agents/workflows/verify.md`)

## 🔇 Zero Price Announcement Chat & Mute Price TTS Guarantee — v5.4.31 (2026-11-11)

- **สาเหตุที่แก้ไข**:
  ในการทดสอบระบบตรวจจับราคาและขนาดสินค้าด้วย AI แบบเรียลไทม์ มีข้อความระบบแจ้งราคา เช่น `🎙️ [AI ตั้งราคา] รายการที่ 3 ราคา ฿50` จาก `AI ระบบเสียง` ส่งเข้าช่องแชทและมีเสียงอ่าน TTS แทรกระหว่างไลฟ์ ผู้ใช้ต้องการให้ราคาอัปเดตขึ้นบนการ์ดสินค้าอย่างเงียบสนิท ไม่ต้องพูดอ่านออกเสียง และไม่ให้แสดงกล่องข้อความเหล่านี้ในช่องแชท
- **สิ่งที่ดำเนินการ**:
  1. ตัดการส่งข้อความแจ้งราคาเข้า Firebase `chats/{videoId}` ออกจากทั้ง Python Transcriber (`live_stream_detector.py`, `firebase_sync.py`) และ Web Chat Processor (`useChatProcessor.js`)
  2. เพิ่มฟังก์ชันตรวจจับและกรองข้อความแจ้งราคาแบบเบ็ดเสร็จ `isPriceAnnouncementMessage(m)` ใน `src/stores/chat.js` และ `src/components/ChatPanel.vue`
  3. ดักจับทุกคุณลักษณะของข้อความแจ้งราคา (`type === 'price_update'`, `id` ขึ้นต้นด้วย `ai-price-` หรือ `voice-price-`, `text` มี `[AI ตั้งราคา]`, ผู้ส่งเป็น `AI ระบบเสียง`, `ระบบตรวจจับราคา (AI)`, `ระบบเสียงสด (AI)`, หรือ `detectionMethod` เป็น `realtime-live-ai` / `voice-price-extractor`)
  4. กรองข้อความทั้งในขั้นตอนรับเข้า (`addMessage`, `onChildAdded`) และการเรนเดอร์ใน UI (`visibleMessages`, `filteredVisibleMessages`) เพื่อให้กล่องข้อความที่เคยส่งไปแล้วในอดีตถูกซ่อนสนิทเมื่อเปิดหน้าเว็บ
  5. ตัดการส่งเข้าคิวเสียง `queueAudio` เพื่อรับประกันไม่มีเสียงอ่านราคาพูดแทรก 100%
- **ผลตรวจ Automated & Build**:
  - `npm test` ผ่าน **840 tests ใน 32 ไฟล์**
  - `npm run build:gh` ผ่านครบ 4 หน้าและ PWA 65 precache entries
  - อัปเดตกฎโปรเจกต์ครบถ้วน (`AI_RULES.md`, `.agents/AGENTS.md`, `.agents/workflows/verify.md`)

## 🎨 ผลตรวจ UX/UI ใหม่ (Quiet Luxury Obsidian & Champagne Gold) — v5.5.0 (2026-11-13)

- **สิ่งที่ดำเนินการ**:
  1. ปรับดีไซน์ภาพรวมเป็น **Quiet Luxury (Obsidian & Champagne Gold)** สำหรับแม่ค้าดูหน้าจอระหว่างไลฟ์สด พร้อมสำรองไฟล์ต้นฉบับไว้ใน `src/_backup_v5.4.34/` (ถูก ignore จาก Git ตาม `.gitignore`)
  2. **Layout & Header (`App.vue`, `Header.vue`, `style.css`)**: ย้าย `<Header />` ขึ้นเต็มความกว้างเหนือ `.app-layout`, เพิ่มแถบสลับมุมมองมือถือ `.mobile-pane-tabs` (`<= 900px`), ลบอีโมจิซ้ำซ้อนข้าง FontAwesome, และเพิ่มความชัด `.version-badge` (`#94a3b8`)
  3. **Stock Cards & Grid (`StockItemCard.vue`, `StockGrid.vue`)**: จัดโครงสร้างการ์ด 3 ระดับไม่ทับซ้อน, เพิ่มแอนิเมชันจอง/เลื่อนคิว (`newOrders` ➔ `orderPopEntry` / `newOrderLuxPulse` / `.new-order-shimmer`) และแอนิเมชันยกเลิก (`cancelShakeEntry` / `cancelPulseLux` / `.cancel-flash-sweep`), ขยาย `.stock-search-input` เป็น `150px` ไม่ให้ตัดคำ, และแก้ไข `.quick-filter-select` ให้เหลือลูกศรเดียวไม่ซ้อน
  4. **Live Chat (`ChatPanel.vue`, `style.css`)**: ขยายตัวอักษรแชทสำหรับอ่านตอนไลฟ์ (`.chat-bubble` `1.18rem`, `#ffffff` 600/700, `.chat-meta` `0.98rem`), ขยาย `.chat-panel` เป็น `430px` (`min-width: 410px`), ใช้ `.btn-collapse` แบบไอคอนเพื่อไม่ให้หัวแชทล้นขอบขวา, และแก้ไข `#chat-viewport` เป็น `scroll-behavior: auto` ตามเกณฑ์ข้อ `13.3`
  5. **Shipping Manager (`ShippingManager.vue`, `style.css`)**: ปรับความกว้าง `1040px`, การ์ด KPI/แท็บ Segmented Control/ป้ายสถานะโทน Quiet Luxury, `.item-count-auto` ใช้ `white-space: nowrap` ไม่ตกบรรทัด, ปุ่มจัดการ FontAwesome สม่ำเสมอ, และคง non-destructive removal (`removeFromShippingList`)
- **ผลตรวจ Automated & Build (`v5.5.0`)**:
  - `npm test` (`vitest run`): ผ่านครบ **32 ไฟล์ / 842 tests** (`5.35s`)
  - `npm run build` (`vite build`): ผ่าน (`134 modules transformed`, `3.41s`, PWA `precache 66 entries`)
  - `npm run build:gh` (`vite build --base=/manowzab-v4/`): ผ่านครบ 4 entry pages + PWA `66 entries` (`3.17s`)
  - อัปเดตกฎโปรเจกต์ครบ 4 ไฟล์ (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`), `.agents/workflows/verify.md` (`16.11`–`16.14`), และ `src/data/changelog.js` / `package.json` / `package-lock.json` (`v5.5.0`)
  - **ขอบเขตที่ยังต้องสังเกตหน้างานจริง**: การแสดงผลบนมือถือ/อุปกรณ์จริงขณะไลฟ์สด YouTube, เสียง TTS ลำโพงจริง และเครื่องพิมพ์ความร้อน

## ✅ ผลตรวจการแก้ไข v5.5.1 (2026-11-15)

- **สิ่งที่แก้ไข**:
  1. ลบสไตล์ `.stock-item` และ `aspect-ratio: 1.35` ชุดเก่าที่ซ้ำซ้อนออกจาก `src/components/StockGrid.vue` เหลือเฉพาะกฎ `.stock-grid` (`grid-auto-rows: minmax(104px, auto); align-items: stretch;`) และกำหนด `aspect-ratio: auto; height: auto;` ใน `src/components/StockItemCard.vue` เพื่อแก้ปัญหาการ์ดแถวบนล้นลงมาซ้อนทับการ์ดแถวล่าง
  2. เพิ่ม `formatMultiBuyTtsMessage()` ใน `src/utils/thaiNumberWords.js` และเชื่อมเข้า `src/composables/useChatProcessor.js` เพื่อให้การจองหลายรายการพร้อมกัน (`multi-buy`) อ่าน `"รายการที่ "` นำหน้าเลขรายการทุกรายการ (กัน `"รายการที่"` ซ้ำ) พร้อมคง `"ทั้งหมด ... รายการ"`
  3. (ฝั่ง AI `live-product-capture-ai`) ปรับ `run_live_realtime.bat` และ `src/services/session_resolver.py` ให้ส่ง `PYTHONUTF8=1` / `PYTHONIOENCODING=utf-8` และดึง metadata ด้วย `yt-dlp -J` เพื่อให้แสดงชื่อไลฟ์ภาษาไทยและอีโมจิครบถ้วนบน Windows
- **ผลตรวจ Automated**:
  - `npm test` (`vitest run`): ผ่านครบ **32 ไฟล์ / 848 tests** (เพิ่ม 6 เคสใหม่ใน `thaiNumberWords.test.js` และ `chatProcessorLogRegression.test.js`)
  - `main-*.css` ตรวจซ้ำ: ไม่มี `aspect-ratio: 1.35` และเหลือ `.stock-item` เฉพาะของ `StockItemCard.vue`
  - **ขอบเขตที่ยังต้องตรวจหน้างาน**: การแสดงผลสดบนเบราว์เซอร์และการฟังเสียง TTS multi-buy ผ่านลำโพงจริงหลังรีเฟรชเป็น `v5.5.1`

## 🛡️ ผลตรวจ Full-Stack Bug Audit & Hardening — v5.7.8 (2026-11-24)

- **สิ่งที่ตรวจสอบและแก้ไขฝั่ง `manowzab-v4`**:
  1. **Firebase Data Safety & Reconciliation**: ป้องกัน `clearAllStock()`/`processOrder()`/`processCancel()`/`updateItemData()` เขียนหรือลบ `stock/` เมื่อ `currentVideoId` ว่าง, capture `videoId` ก่อน `await`, รองรับ Firebase sparse array (`null` holes), ล้าง `backdated` ค้างตอนจองปกติ, รอ `stockStore.loadedVideoId === currentVideoId` ก่อน reconcile, และรวม concurrent proxy bookings ผ่าน `_pendingProxyUids`
  2. **Blacklist, Chat, Audio & Lifecycle**: ตรวจแบนทั้ง `realName` และ `displayName` + Channel ID แม้ไม่มีชื่อ, sanitize key ด้วย `sanitizeDbKey`, กันไม่ให้ `chatStore.addMessage` ทับชื่อลูกค้า proxy ด้วยชื่อเล่นแอดมิน, กันแอดมินยกเลิกแบบระบุชื่อไม่ให้ตกเป็น wildcard `null`, แก้ `multiBuyRegex` `"เอา 12 15 มะระ"`, แก้ `isDateMismatch` `"วันที่ 3 ส.ค. 15"` และ `"รอบ 2 เอา 15"`, แก้ `YouTubeLiveChat` `pollGeneration` & reset token, แก้ `useOfflineQueue` ไม่ลบคิวเมื่อไม่มี processor, แก้ `thaiNumberWords.js` ปกป้องเบอร์โทรที่มี `555` ด้วย placeholder ไร้ตัวเลข, และแก้ `addressParser.js` / `smartAnswerUtils.js`
  3. **UI Components, Pages & Security**: แก้ `HistoryModal.vue` (`initCustomerListeners` + `computed(() => customerStore.deliveryCustomersList)`), แก้ `ShippingLabelModal.vue` (ลบ `onMounted` ซ้ำที่ล้าง `initialSelectedId` + `escapeHtml()` ปิด Print XSS), แก้ `AddressPage.vue` (ส่ง props ให้ `AddressImportModal` + ลบลูกค้าแบบ Non-destructive เฉพาะที่อยู่), แก้ `ShippingPage.vue` แท็บส่งแล้ว (`done`), แก้ `Dashboard.vue` คอลัมน์สลับ + sanitize key, แก้ `CustomerQuickEditModal.vue` (เก็บชื่อ/UID เดิมก่อนแก้ไข), และแก้ `StockGrid.vue` animation handle / drag guard / watcher
- **สิ่งที่ตรวจสอบและแก้ไขฝั่ง `live-product-capture-ai`**:
  1. **Firebase Integrity & Session Resolver**: ป้องกัน `_finalize_session()` รีเซ็ตยอดขายเป็น 0 เมื่อ `get_stock_snapshot()` เป็น `None`, ป้องกัน `ensure_firebase_history_entry()` รีเซ็ต `totalSales`/`totalItems` เมื่อ GET ล้มเหลวหรือมีข้อมูลเดิม, ขยาย `search_history_by_date_query()` ครบทั้ง 12 เดือนพร้อม `(?<!\d)`, ตรวจ YouTube ID ด้วย `^[a-zA-Z0-9_-]{11}$`, และใช้ `re.finditer` + `try/except ValueError` ใน `extract_thai_date_from_title`
  2. **Detection Accuracy & Chrome Live Caption**: ล้าง `recent_texts` เมื่อเปลี่ยนรายการ (`set_item`) เพื่อไม่ให้ทิ้งคำพูดราคาซ้ำ (`"ราคา 60 บาทค่ะ"`), กัน `trailing_text` ไม่ให้ล็อกราคาประโยคไร้ตัวเลข, normalize คำตัวเลขไทยก่อนแยก pre/post cue (`"รายการที่ ยี่สิบ"`), แก้ `thai_number_normalizer` (`ร้อยห้าสิบ`/`สองร้อยห้าสิบ`), เพิ่ม `เป็น` ใน `INTRO_SHIPPING_GUARD_REGEX` & `SHIPPING_POLICY_LINE_REGEX` (`"ตั้งแต่ 20 เป็นจนถึง 100"`), รองรับรหัส 3 หลัก `100-120` พร้อม `(?<!\d)`, กัน `"อก 42 60 บาท"` ไม่ให้รวมราคาเข้าช่วงอก, กัน `ChromeCaptionReader` ไม่ให้จับหน้าต่างเบราว์เซอร์หลัก (`- Google Chrome`), และเพิ่มคำหลักสิบ `สามสิบ`..`เก้าสิบ`
  3. **Process, SQLite, Launcher & GUI Hardening**: เก็บ tail audio chunk ท้ายสตรีม + ปิด pipe/wait process ใน `live_stream_detector.py` & `live_source.py`, ซิงค์ `confirm` override `target_vid` ใน `run_live_launcher.py`, เพิ่ม UTF-8 `subprocess.run` + `import re` ใน `src/main.py`, ใช้ `contextlib.closing` ใน `database.py`, ทำ `save_summary()` idempotent + sanitize filename ใน `live_logger.py`, รองรับ UTF-8 BOM ใน `subtitle_source.py`, รองรับ Try-On merge และ `db=None` ใน `capture_coordinator.py`, และเพิ่ม `closeEvent` + CPU fallback ใน `main_window.py` / `audio_transcriber.py`
- **ผลตรวจ Automated & Build**:
  - `manowzab-v4`: `npm test` ผ่าน **36 ไฟล์ / 923 tests** (รวม `bugAuditRegression.test.js` 16 เคสใหม่), `npm run test:transcriber` ผ่าน **3 tests**, `npm run build` ผ่านครบทุก entry + PWA 67 precache entries
  - `live-product-capture-ai`: `unittest` ผ่าน **95 tests** (รวม `test_bug_audit_regression.py` 11 เคสใหม่)

## 🎯 ผลตรวจปรับปรุงความแม่นยำ Chrome Live Caption, YouTube SRT & Start-at-Item-1 Gate — `live-product-capture-ai` v1.5.5 (2026-11-26)

- **แหล่งข้อมูลที่วิเคราะห์**: Log สด 23–25 พ.ย. 69 (`6w97OPxsank`, `3xuQJPl0Wt8`) และซับ YouTube `.srt` 4 วัน (`11-11-69.srt`, `13-11-69.srt`, `18-11-69.srt`, `21-11-69.srt`)
- **สิ่งที่แก้ไข**:
  1. **Start-at-Item-1 Gate (`require_start_item_1=True` ค่าเริ่มต้น)**: เมื่อเริ่มเซสชันใหม่ต้องรอ **"รายการที่ 1"** ก่อนจึงเริ่มเปิดรายการ/ล็อกราคา บล็อกเสียงเกริ่นเปิดร้าน (`"20 100 บาท"`, `"20 ถึง 100 บาท"`, `"20 ไปจนถึง 100 บาท"`, `"รายการที่ 19"`) ไม่ให้ขึ้น `#20 = ฿100` เป็นรายการแรก พร้อมปลดล็อกกลางไลฟ์อัตโนมัติหากพบสต็อกเดิมใน Firebase หรือมีการประกาศรายการเรียงติดกัน 2 รายการชัดเจน (`16 ➔ 17`) และเพิ่มแฟล็ก `--allow-mid-live`
  2. กันการเขียนทับราคาที่ล็อกไว้แล้วจาก `trailing_text` เก่าและ ASR compound price inflation (`#10: ฿80` ➔ `"180 บาท"` คง `฿80`) โดยตรวจ `has_explicit_cue_in_text`/`target_num_spoken_in_text` บน chunk ปัจจุบัน และคง `pending_revision_for_item` สำหรับคำลดราคาแบบเปิด (`ลดราคา`/`เอารด`)
  3. ย้าย `record_measurements()` ไปหลัง `set_item()` + เพิ่ม `3b` จับเลขรายการซ้ำลำดับถัดไป (`"31  31"`) และอนุญาตลำดับถัดไป (`anchor_max + 1..2`) เมื่อชนความยาวตัวก่อน แก้รายการหาย `#29`, `#31`, `#52`, `#54`
  4. กันช่วงราคาตัดครึ่ง (`"20 ไปจนถึง 100 บาท"`, `"20 ถึง 100 บาท"`) และรายการเลขเรียงช่วง 3 ตัว/เช็กว่าง (`"พิมพ์ให้หน่อย 15 20 25"`, `"15 20 25 ยังว่างมั้ย"`) ไม่ให้ล็อก `#15 = ฿20`
- **ผลตรวจ Automated & Replay**:
  - `live-product-capture-ai`: `unittest` ผ่านครบ **105 tests** (รวม `test_nov25_and_srt_accuracy_v154_regression` และ `test_start_at_item_1_gate_blocks_opening_20_100_and_auto_unlocks_mid_live`)
  - ผล Replay 5 ไลฟ์จริง (เปิด Start-at-Item-1 Gate): **311/312 รายการ (99.68%)** — `NOV25` **50/50 (100%, `#10=฿80`)**, `13-11` **50/50 (100%)**, `18-11` **70/70 (100%, `#15=฿60`)**, `21-11` **70/70 (100%)**, `11-11` **71/72 (98.6%)**

## 🚀 ผลตรวจ Full-System 79-File Bug & Animation Audit + AuthSplash (2026-11-26)

- **สิ่งที่ตรวจสอบและแก้ไขครบทั้ง 3 ระยะ (Wave 1–3)**:
  1. **Minimalist 🍋 Splash Screen & Entry Hardening (`AuthSplash.vue`, `AuthGate.vue`, `swalConfig.js`, 4 `index.html`, 4 `*-main.js`)**: สร้างหน้าโหลดพรีเมียม `AuthSplash.vue` ครอบ `!authStore.authReady` ทุกหน้าหลัก/หน้าย่อย (กันหน้า Login แวบขึ้นมาสำหรับแอดมินที่ล็อกอินแล้ว), เพิ่ม `preconnect` ไป Firebase Auth, ลบดีเลย์เทียม `450ms`/`600ms` ใน `AuthGate.vue`, รวมศูนย์ `configureSwal(Swal)` รักษา SweetAlert2 v11 Toast mixin `defaultParams`, ลบ `vueLenisPlugin` ที่ไม่ได้ใช้, และแก้สคริปต์รีเซ็ต Service Worker ใน `index.html` ไม่ให้ reload ซ้อนเมื่อไม่มี SW
  2. **Critical & High Data/Security/Race Fixes**:
     - แก้ `AddressPage.vue` + `AddressImportModal.vue` (`:customers="deliveryCustomersList"` + `useCustomerStore` รวมศูนย์ ปิดบั๊ก `delivery_customers/undefined`)
     - แก้ `StockGrid.vue` & `HistoryModal.vue` รีเซ็ต/resolve `uid` เมื่อเปลี่ยนชื่อเจ้าของสินค้า, เปลี่ยน `onclick` ใน `showOwnerItems` เป็น event delegation + `titleText` ปิด XSS, และคงค่า `price`/`details`/`backdated`
     - แก้ `thaiDateUtils.js` (แปลง พ.ศ. 2 หลัก `69 ➔ 2026`, ป้องกัน day-31/next-year/UTC rollover ใน `ShippingManager.vue`, `ShippingPage.vue`, `deliverySync.js`), แก้ `ThaiDatePicker.vue` year bounds & outside-click, แก้ `multiBuyRegex` ReDoS & `SPLIT_NUMS_REGEX` (`และ|เเละ|กับ|กะ`), แก้ `thaiNumberWords.js` phone boundary (`ราคา 100 120 150`) & หลักสิบล้าน, แก้ `dbUtils.js` (`escapeHtml(0) === "0"` & control chars)
     - ปิด root Firebase write/delete ใน `stock.js` (`connectToStock("")`), `deliveryActions.js` (`completeDelivery`/`restoreDelivery`), `useHistory.js` (`deleteMultipleHistory`, `getCleanupPreview`, lazy `useSystemStore`), และ `blacklist.js`; แก้ race/leak ใน `App.vue` (`presenceCleanup` + auth hotkey guard), `Header.vue` (validate ก่อนเชื่อม), `useYouTube.js` (`connectGeneration`), `YouTubeLiveChat.js` (`apiKeys.length === 0`), `PhoneticManager.vue` (`queueAudio` แทน `ttsService.speak`), `CustomerQuickEditModal.vue` (`openSeq`), `CustomerAddressModal.vue` & `customer.js` (sparse addresses), `chat.js` & `chatIdb.js`, `voiceLearning.js`, `system.js`, `useAwayMode.js`, `useSmoothScroll.js`, `ShippingLabelModal.vue`, `ChangelogModal.vue`, `UpdatePrompt.vue`, `TtsQuotaModal.vue`
  3. **System-Wide 60fps Animations & UX Polish**: เปลี่ยน infinite `box-shadow`/`text-shadow`/`filter`/`left` keyframes ใน `style.css`, `ChatPanel.vue`, `ShippingManager.vue`, `ShippingPage.vue`, `AuthGate.vue`, `Dashboard.vue`, `ChangelogModal.vue`, `NoteBanner.vue` เป็น GPU compositor (`transform`/`opacity`) ทั้งหมด, ลบ double `backdrop-filter` และ `filter: blur(90px)` บนพื้นหลัง, ลบ `will-change: width, min-width` และ dead CSS, รองรับ `prefers-reduced-motion` ทุกหน้า และเพิ่มคีย์ `Esc` ปิด Modal (`ShortcutsModal`, `BlacklistModal`, `LiveSummaryModal`, `CustomerQuickEditModal`)
- **ผลตรวจ Automated & Build**:
  - `npm run build`: **✓ ผ่าน** (`142 modules transformed`, 4 entry points `index.html`, `shipping/index.html`, `history/index.html`, `address/index.html`)
  - `npm test -- --run`: **✓ ผ่านครบ 38/38 Test Files / 942/942 Tests** (รวม `systemAuditWave2.test.js` 14 เคสใหม่, `4.68s`)
  - อัปเดตกฎโปรเจกต์ครบ 4 ไฟล์ (`AI_RULES.md`, `GEMINI.md`, `.agents/AGENTS.md`, `.agents/skills/manowzab-core/SKILL.md`) และ `.agents/workflows/verify.md` แล้ว
  - **Post-Deploy Hotfix (26 พ.ย. 69):** เพิ่ม `".indexOn": ["timestamp"]` ที่ `/history` ใน `database.rules.json` + fallback ใน `useAutoCleanup.js` เมื่อ Firebase ยังไม่ได้ deploy index rules และปรับการข้ามข้อความแชทซ้ำใน `src/stores/chat.js` ให้เงียบ (`logger.debug` + skip ใน `onChildAdded`) ลด console warning noise (ผ่าน **38 ไฟล์ / 944 tests**)

## 🤖 ผลตรวจ Full 47-File AI Price & Size Bug Audit Waves 1–3 — `live-product-capture-ai` (26 พ.ย. 69)

- **สิ่งที่ตรวจสอบและแก้ไขครบทั้ง 3 ระยะ (8 CRITICAL, 33 HIGH, 30 MEDIUM, 11 LOW across 47 files)**:
  1. **Wave 1 — Core Price & Size Engines (`thai_number_normalizer.py`, `measurement_resolution.py`, `price_resolution.py`, `product_parser.py`, `live_stream_detector.py`)**:
     - แก้คำผสมไทย (`ลายดอก`, `แขนยาว`, `เดรสยาว`, `ชอบ`, `กระสอบ`, `บอก`, `ส่งออก`) ไม่ให้ถูกตัดราคาทิ้งหรือสร้างสเปกหลอก, จำกัดช่วงสเปกที่เป็นไปได้ (`อก 24–66`, `ยาว 15–55`), รองรับ `ไซส์ 2 XL` ➔ `2XL` และบล็อก `ไซส์ standard`
     - แก้รหัส 3 หลัก (`#100–#300`) ไม่ให้ถูกแยกเป็นรหัส+ราคาเมื่อมีราคาตามหลังหรือเป็นลำดับต่อเนื่อง (`max_item_seen >= 95`), แก้ `"สี่สิบ หนึ่งร้อย"` ไม่ให้รวมเป็น `41100` โดยคง `"สิบสาม สิบสาม"` ➔ `"13 13"`, ล้าง `trailing_text = ""` ทุก early return (รวม Start-at-Item-1 Gate & intro/shipping guards), แยกสเปก `pre_slice`/`post_slice` ไม่ให้ข้ามรายการ, ป้องกัน `"ตัวสุดท้าย"` ปิดรายการที่ยังรอราคา, กันส่วนสูง/น้ำหนัก (`สูง 160 หนัก 60`), และทำให้ signal handler ปราศจาก lock/print
  2. **Wave 2A — Firebase, Session, Monitor & Storage (`firebase_sync.py`, `session_resolver.py`, `live_status_monitor.py`, `manowzab_bridge.py`, `database.py`, `live_logger.py`, `models.py`, `export_service.py`)**:
     - เพิ่ม `validate_video_id`, `validate_item_num`, `redact_secrets`, `RLock`, atomic `save_credentials`, HTTP 401 single-retry, ป้องกัน `tokenExpiry: null` `TypeError`, รักษา `title`/`timestamp` เดิมใน Firebase history และปฏิเสธ missing local path ก่อนค้นหาวันที่
     - พาร์ส `ytInitialPlayerResponse` ด้วย `json.JSONDecoder().raw_decode` (ไม่หลงจับ sidebar `"isLive":true`) + `RLock` + `try/except`, เปลี่ยน `ManowzabBridge` เป็น `PATCH` + กัน `item_code` ว่าง, เปิด SQLite WAL + `ON CONFLICT(item_id) DO UPDATE` คง `updated_by_user=1` + round-trip `Measurements`/`PriceDetails` ครบทุกฟิลด์, ทำ `LiveDetectionLogger` atomic + `weakref` `atexit`, และกัน CSV formula injection (`=`, `+`, `-`, `@`) + ZIP dedup ใน `export_service.py`
  3. **Wave 2B — Captions, Audio, Sources & Coordinator (`chrome_caption_reader.py`, `audio_transcriber.py`, `frame_sampler.py`, `best_frame_selector.py`, `live_source.py`, `replay_source.py`, `subtitle_source.py`, `subtitle_fetcher.py`, `capture_coordinator.py`)**:
     - แก้ `ChromeCaptionReader` ให้ปฏิเสธหน้าต่างที่มี `" - "` (VS Code/เบราว์เซอร์), ตัด `_full_stream` ตอนข้อความหด, ถอยผ่านตัวเลขไม่ให้ค้าง + คง chunk `<= 120` chars, เพิ่ม `UIAutomationInitializerInThread` บน worker thread
     - ปล่อย GPU VRAM (`gc.collect`) ก่อน fallback CPU + dedup segments ใน `audio_transcriber.py`, แก้ `FrameSampler` (`target_fps` clamp, backward PTS, continuous lighting curve, 2D/4ch frames) & `BestFrameSelector` (`NaN`/`Inf` guard), เพิ่ม `taskkill` & context managers ใน `live_source.py`/`replay_source.py`, รองรับ `.vtt` + ล้าง HTML tags + same-day subtitle collision guard, และเพิ่ม `copy.deepcopy` + `_save_jpg_unicode` + full measurement merge + Try-On callback ใน `capture_coordinator.py`
  4. **Wave 3 — GUI, Launchers, Batch & Analysis (`run_live_launcher.py`, `setup_firebase_admin.py`, `src/main.py`, `src/ui/main_window.py`, `scripts/*`, `*.bat`, `src/analysis/*`)**:
     - Validate override Video ID + แสดงสถานะ Auth จริงใน `run_live_launcher.py`, ไม่ `.strip()` รหัสผ่านและไม่เซฟ credentials ก่อน `test_connection()` ผ่านใน `setup_firebase_admin.py`, ใช้ `cancel_event` แบบ cooperative แทน `QThread.terminate()` + guard Qt imports ใน `main_window.py`, drain tail speech + `try/finally` cleanup ใน `src/main.py`, เปิด `.venv` + UTF-8 ในทุก `.bat`, และแก้ `pass1–pass4`/`deadline_guard` (longest-first Thai alternation, exact date boundary, priced-items denominator, opt-in guard)
- **ผลตรวจ Automated**:
  - `compileall`: **✓ ผ่าน 0 errors / 0 warnings** (`src`, `scripts`, `run_live_launcher.py`, `setup_firebase_admin.py`, `tests`)
  - `unittest`: **✓ ผ่านครบ 123/123 Tests** (`1.135s`, รวม `tests/test_full_audit_wave123.py` 18 เคสใหม่ครอบคลุม Wave 1–3)

## 🔀 ผลตรวจระบบตรวจและรวมลูกค้าซ้ำในสมุดที่อยู่ลูกค้า (2026-11-28)

- **สิ่งที่พัฒนาและตรวจสอบ**:
  1. **`src/utils/addressMergeUtils.js`**: สร้าง `buildInspectableCustomerRecords`, `compareCustomerPair`, `findDuplicateCustomerGroups`, และ `buildCustomerMergePlan` ตรวจเทียบ **ไอดี (YouTube Channel ID `UC...`, `@handle`, ไอดีชั่วคราว `cust_...`/`manual-...`, คีย์ `address_book`)**, **เบอร์โทร (normalized 9–10 หลัก)**, **ที่อยู่ (normalized + บ้านเลขที่/รหัสไปรษณีย์ + Dice similarity)**, **ชื่อผู้รับ**, และ **ชื่อซ้ำ/คล้ายกัน** พร้อมแยกกรณี `confidence` (`high` / `medium` / `warning`) และไม่จัดกลุ่มชื่อคล้ายที่มีเบอร์+ที่อยู่ต่างกันโดยพลการ
  2. **`src/components/AddressMergeModal.vue` & `src/pages/AddressPage.vue`**: เพิ่มปุ่ม `รวมชื่อซ้ำ` พร้อมตัวเลขนับกลุ่มซ้ำบนหัวหน้าสมุดที่อยู่, แท็บกรอง `🔀 พบซ้ำ`, ป้าย `พบซ้ำ` / `ซ้ำ (N ไอดี)` + ปุ่มรวมในแต่ละแถว, และหน้าต่าง Modal 2 แท็บ (**พบซ้ำอัตโนมัติ** + **เลือกคู่รวมเอง Manual Merge**) ที่แสดง **ไอดี • เบอร์โทร • ที่อยู่** เปรียบเทียบชัดเจน เลือกชื่อหลัก/ติ๊กชื่อรองได้อิสระ พร้อม Atomic Multi-Path Update ที่รักษาทุกที่อยู่, `sessions`, `totalBookings`, วันส่ง, กฎ Rule #13 ของ `nicknames/`, และชื่อเจ้าของบนกระดานไลฟ์ปัจจุบัน
  3. **ผลตรวจ Automated**:
     - `npm test`: **✓ ผ่านครบ 42/42 Test Files / 968/968 Tests** (รวม `src/__tests__/addressMergeUtils.test.js` 11 เคสใหม่)
     - `npm run build`: **✓ ผ่าน** (`AddressMergeModal` แยกเป็น lazy chunk `8.67 kB gzip`, `✓ built in 4.03s`)

## 🎯 ผลตรวจปรับปรุง Regex ตรวจจับราคาและไซส์เทียบ Log สด 27 พ.ย. & ซับจริง 7 ไลฟ์ — `live-product-capture-ai` v1.5.8 (2026-11-28)

- **แหล่งข้อมูลที่ตรวจสอบ**:
  - ฝั่ง AI (`live-product-capture-ai`): Log Chrome Live Caption สดเมื่อคืน (`session_20261127_201413_FI0KkbQ-DZE.jsonl`, 870 chunks) เทียบกับซับ YouTube จริง 7 ไลฟ์ (`27-11-69.srt`, `25-11-69.srt`, `23-11-69.sbv`, `21-11-69.srt`, `18-11-69.srt`, `13-11-69.srt`, `11-11-69.srt` รวม 431 รายการ)
  - ฝั่งเว็บ (`manowzab-v4/src/utils/chatParserUtils.js`): ตรวจกับ Chat CSV ล่าสุด 6 ไฟล์ (370 แถว) — พบ 0 numeric CHAT misses และ 0 false long self-names (สะอาดอยู่แล้ว)
- **สิ่งที่ปรับปรุง (`thai_number_normalizer.py`, `measurement_resolution.py`, `price_resolution.py`, `product_parser.py`, `live_stream_detector.py`, `test_chrome_caption_reader.py`)**:
  1. แยกคำเลขไทยติดกัน (`ยี่สิบเก้าหกสิบบาท` ➔ `29 60บาท`, `สี่สิบสองสี่สิบสี่` ➔ `42 44`, `อกสามแปด40` ➔ `อก38 40`)
  2. ใช้ `is_false_ok_compound()` แทน single-char lookbehind เพื่อจับ `"อก"` ติดคำไทย (`แบบนี้เลยอก 52`, `ไม่ยืดอก 48`, `คอตตอนอก 48`, `เชิ้ตอก 52`, `อกสักประมาณ 38`) โดยยังบล็อก `ลายดอก`/`บอก`/`ส่งออก`
  3. เพิ่ม `bust_spaced_range_strip_regex` กัน `"48 อก 38 40"` ไม่ให้หลุดเป็นราคาปลอม `฿40` และแก้ไม่ให้เติม `"อก อก"` ซ้ำจนบังราคาจริงหลังความยาว (`"อก 38 40 ยาว 25 60 บาท"`)
  4. เพิ่ม `_merge_cued_spaced_code` (`รายการที่ 1 4`/`1 7 80`/`1 3 6 5 4`), `ลายกันที่`, `14,80`, `4964850`, `อก 464 8`, `6 4 6 4 8` (วางก่อน `<d1> <d2> 6 <b1> <b2>`), `4 2 6 5 12`, `3 6 6 4 8`, `48 นะคะรอบอก 48`, `26 นะรอบอก 50`, `36 48 ยาว 32`, `49 รอบ 54 ยาว 294980`
  5. ใน `LiveStreamPriceDetector`: รีเซ็ต non-standard `detected_price` (`3860 บาท`) ก่อนเข้าตัวแยก compound, เพิ่ม `protect_existing=True` กันสเปกเดิมโดนทับหลังล็อกราคาแล้ว (พร้อมอนุญาตคำทวนรายการชัดเจนแก้ `อก <= 32`), เพิ่ม `leading_bust_cont` หลัง `"ตึงหน้าผ้า"`, และกู้รอบอกข้าม chunk (`อก`+`56`/`3840`) แม้ chunk ใหม่จะมีคำทวนรหัสเดิม
- **ผลตรวจ Automated & Benchmark**:
  - `compileall`: **✓ ผ่าน 0 errors / 0 warnings**
  - `unittest`: **✓ ผ่านครบ 125/125 Tests** (รวม `test_v158_nov27_regex_accuracy_and_spec_protection_regression`)
  - **7 ซับจริง (431 รายการ)**: **428/431 (99.30%)** — `27-11` **50/50 (`no_bust=0`)**, `25-11` **50/50 (`no_bust=0`)**, `18-11` **70/70 (`no_bust=0`)**, `21-11` **70/70**, `13-11` **50/50**, `11-11` **72/72**, `23-11` **66/69**
  - **Chrome Live Caption สด 27 พ.ย. vs SRT 27 พ.ย.**: จุดต่างลดจาก **20 ➔ 4** (**49/50 ราคา, 0 ราคาผิด, 0 รายการเกิน, 50/50 รอบอกตรง**; เหลือเพียง `#48` ที่ Chrome ไม่ได้ถอดเสียงคำว่า 60 บาท และความต่างเดี่ยว/ช่วง 3 รายการ)
  - **ฝั่งแชทสด (`manowzab-v4`, อัปเดตเพิ่มจาก `chat_log_FI0KkbQ-DZE.csv` และ 25 CSV รวม 1,446 แถว)**:
    - ใช้ `isSizeRangeText()` ร่วมกันใน `chatParserUtils.js` และ `useChatProcessor.js` + รองรับ Multi-Buy/Multi-Cancel แบบขีด/ทับ (`11-14`, `6/7`, `ยกเลิก 11-14`) โดยยังคงกันช่วงอก `52-54`/`42/44`/`อก 42-44`, วันที่ล้วน `27/11/69`, และเบอร์โทร `081-...`
    - รองรับคำถามพิมพ์ผิด `ห่นเทาไร่` (`เทาไร่`/`เทาไร`/`เท่าไร่`), `นาวใส่41` (`TRY_ITEM`), และบล็อกชื่อปลอม 4 ตัวจากไลฟ์ 27 พ.ย. (`ห่นเทาไร่`, `ให้หลานสาวคะ`, `เน็ตเสีย`, `ทา`) ไม่ให้ auto-learn เข้า `nicknames/`
    - `npm test -- --run`: **✓ ผ่านครบ 42/42 Test Files / 974/974 Tests** (`5.56s`)
    - `npm run build`: **✓ ผ่านครบทุก entry points**

## 🛡️ ผลแก้ด่วนชื่อแอดมินสลับเป็น "พี่กวาง" & เพิ่ม Admin Identity Guard Layer 6 (2026-11-28)

- **สาเหตุที่ตรวจพบใน Firebase RTDB**:
  1. `nicknames/UCaGVyaBd7qQoiaIIuQqEHSg` (YouTube Channel ID ของแอดมิน `@Manowzab`) ถูกบันทึกเป็น `{"nick": "พี่กวาง", "realName": "@Manowzab"}`
  2. `delivery_customers/UCaGVyaBd7qQoiaIIuQqEHSg` เก็บประวัติจัดส่งของลูกค้า `"พี่กวาง"` (`35` ออเดอร์, ที่อยู่ภูเก็ต, `065-239-8663`, `OA`, `โอน`) ทำให้แชทของแอดมินติดป้าย 📍 `OA` `โอน` และเสี่ยงโดนแก้ชื่อสลับกัน
- **การแก้ไขจริงบน Firebase & โค้ดป้องกันถาวร (Layer 6)**:
  1. แก้ `nicknames/UCaGVyaBd7qQoiaIIuQqEHSg` กลับเป็น `{"nick": "แอดมิน", "realName": "@Manowzab"}` และอัปเดตข้อความแชทสด `chats/mElx8P_abtE/-P7XGkF1KWSgRGaOTnid` เป็น `"แอดมิน"` ทันที
  2. ย้าย `delivery_customers/UCaGVyaBd7qQoiaIIuQqEHSg` (ข้อมูล 100% ครบถ้วน + สำรองไฟล์ไว้แล้ว) ไปที่ `delivery_customers/cust_พี่กวาง` และถอดคีย์ออกจาก UID แอดมิน
  3. เพิ่ม **Layer 6 Admin Identity Guard** ใน `useChatProcessor.js` (ตรวจ `isAccountAdmin` ก่อนดึง `nicknames/`), `ChatPanel.vue` (ไม่แสดงป้ายลูกค้าบนแชทแอดมินปกติ + บล็อกเปิด Modal แก้ไขลูกค้าบนบัญชีแอดมิน), และ `CustomerQuickEditModal.vue` (`isAdminAccount` guard) พร้อมเทสต์ใน `customerIdentityGuard.test.js`
  4. **ผลตรวจ Automated**: `npx vitest run` **✓ 42/42 Test Files / 974/974 Tests**, `npm run build` **✓ ผ่าน (`3.27s`)**

## 🔄 ผลตรวจปรับปรุงช่องเปลี่ยนจำนวนรายการสินค้าให้ซิงค์ทุกเครื่อง 100% (2026-11-28)

- **ปัญหาที่ตรวจพบ**:
  1. `StockGrid.vue` และ `HistoryModal.vue` ใช้ `v-model.lazy` + `@change` โดยไม่มี `@keydown.enter` — กด Enter หลังพิมพ์ตัวเลขบน Chrome/Safari/iPad ไม่บันทึกขึ้น Firebase ทำให้เครื่องอื่นไม่ซิงค์
  2. `StockGrid.vue` ไม่ได้ `await stockStore.updateStockSize()` และเด้ง `"บันทึกแล้ว"` หลอกแม้ยังไม่ต่อไลฟ์ (`currentVideoId` ว่าง) หรือเขียน Firebase ล้มเหลว รวมถึงไม่คืนค่าเดิมเมื่อกรอกผิดหรือเกิน 300
  3. `stock.js` ใช้ `localStorage.lastStockSize` แยกตามแต่ละเครื่องเป็นค่าเริ่มต้นเมื่อเปิดไลฟ์ใหม่ที่ยังไม่มี `settings/{videoId}/stockSize` ทำให้แต่ละเครื่องแสดงจำนวนรายการไม่ตรงกัน และไม่ซิงค์เมื่อปรับตัวเลขก่อนต่อไลฟ์
- **การแก้ไข**:
  1. **`src/stores/stock.js` & `src/App.vue`**: เพิ่ม `initDefaultStockSizeListener()` ฟัง `settings/defaultStockSize` กลาง, แก้ `updateStockSize()` ให้เขียน Atomic ไปที่ `settings/{videoId}/stockSize` + `settings/defaultStockSize` พร้อม optimistic update + rollback เมื่อพัง + คืน `{ ok, size, error }`, และให้ไลฟ์ใหม่ที่ยังไม่มีค่า `stockSize` อ้างอิง `defaultStockSize` กลางแทน `localStorage` ส่วนตัว
  2. **`src/components/StockGrid.vue` & `src/components/HistoryModal.vue`**: เปลี่ยนเป็น `v-model` + `inputmode="numeric"` + `min="1"` + `max="300"` + `@keydown.enter.prevent` + `@change` + `@blur`, `await` ผลบันทึกจริงก่อนขึ้น Toast, กันการยิงซ้ำเมื่อ blur หลัง Enter, และคืนค่าเดิมอัตโนมัติเมื่อกรอกไม่ถูกต้องหรือบันทึกไม่สำเร็จ
  3. **ผลตรวจ Automated**: `npx vitest run` **✓ 42/42 Test Files / 978/978 Tests** (เพิ่ม 4 เคส cross-device sync ใน `stockStore.test.js`), `npm run build` **✓ ผ่าน**
  4. **UI ยอดขายรวมไร้กรอบสีสด (`StockGrid.vue`, `HistoryModal.vue`)**: ถอดกรอบ/พื้นหลัง/เงาออก (`background: transparent; border: none; box-shadow: none;`) ปรับเป็นสีทองสด (`#fbbf24` / `#fde047`) และปรับ `@keyframes pulse-sales` ให้ใช้ GPU `transform` ล้วน

## 💰 ผลตรวจระบบสรุปยอดขายท้ายไลฟ์ต่อจากรายชื่อผู้ให้จัดส่ง (2026-11-28)

- **สิ่งที่พัฒนา**:
  1. **`src/utils/deliverySync.js`**: เพิ่ม `getLiveSalesSummary(videoId)` (คำนวณยอดขายรวมและจำนวนชิ้นจาก `stock/{videoId}` เฉพาะรายการที่มีเจ้าของและราคา > 0 รองรับ Firebase sparse array + fallback `history/{videoId}` + ป้องกัน path key ไม่ปลอดภัย) และ `formatLiveSalesSummarySpeech(summary)` (แปลงจำนวนชิ้นและยอดบาทเป็นคำอ่านภาษาไทยด้วย `numberToThaiWords` ไม่มีจุลภาค) และอัปเดต `announceShippingCustomers()` ให้พูดสรุปยอดขายรวมต่อจากรายชื่อลูกค้าที่ให้จัดส่ง (รวมถึงกรณีไม่มีคนแจ้งจัดส่งในรอบนั้น)
  2. **`src/components/LiveSummaryModal.vue`**: เพิ่มการคำนวณและแสดง `ยอดขายรวมประจำไลฟ์` (`฿... บาท` + สัดส่วนชิ้นที่ระบุราคา), แสดงยอดรวมในข้อความคัดลอก (`copySummaryText`), และอัปเดตปุ่มอ่านเสียงเป็น `อ่านรายชื่อจัดส่ง + สรุปยอด`
  3. **ผลตรวจ Automated**: `npm test` **✓ 42/42 Test Files / 983/983 Tests** (เพิ่ม 5 เคสใน `src/__tests__/shippingAnnouncer.test.js` ครอบคลุมทั้งกรณีมี/ไม่มีผู้จัดส่ง, sparse array, fallback `history/`, guard คีย์ไม่ปลอดภัย และรูปแบบคำอ่านภาษาไทย), `npm run build` **✓ ผ่าน (`2.43s`)**
  4. **แก้จุดอ่านสรุปท้ายไลฟ์ซ้ำ 2 รอบ (2026-11-29)**: ถอดทริกเกอร์ซ้ำใน `useYouTube.js` เหลือจุดเดียวใน `Header.vue` ที่ฟัง `system/isLiveFinished` (จับ `finishedVideoId` ก่อน `setTimeout` และล้าง timer เมื่อ `isLiveFinished` เป็น `false`) และเปลี่ยน dedup ใน `deliverySync.js` จาก 15 วินาทีใน RAM เป็นแบบครั้งเดียวต่อ `videoId` (`_announcedVideoIds` + `localStorage` + `_isAnnouncingShipping` lock โดยไม่นับสิทธิ์ขณะปิดเสียง) — `npm test` **✓ 42/42 Test Files / 985/985 Tests**, `npm run build` **✓ ผ่าน (`6.38s`)**
  5. **ตรวจจับจบไลฟ์เร็วขึ้นผ่าน `offlineAt` / `liveChatEnded` (2026-11-30)**: เพิ่ม `isLiveChatEndedError()` + `onChatEnded` ใน `YouTubeLiveChat.js` (หยุดหมุน API Key เสียโควตาเมื่อเจอ `403 liveChatEnded`/`404 liveChatNotFound` และตรวจ `data.offlineAt` หลังประมวลผลแชทชุดสุดท้าย) เชื่อมเข้า `triggerFastStreamEndCheck()` ใน `useYouTube.js` (เช็ก `updateViewerCount` ทันที สูงสุด 3 รอบห่าง 5 วินาที โดยไม่เพิ่ม Quota ระหว่างไลฟ์) — `npm test` **✓ 42/42 Test Files / 988/988 Tests**, `npm run build` **✓ ผ่าน (`4.59s`)**

## 🎯 ผลตรวจปรับปรุง Regex แชทสด 29 พ.ย. (`_rRO4IY6D5Q`) & AI Live Caption 28–29 พ.ย. (2026-11-30)

- **ฝั่งแชทสด (`manowzab-v4` — `chat_log__rRO4IY6D5Q.csv`, 45 แถว)**:
  1. `chatParserUtils.js` & `useChatProcessor.js`: รองรับคำพิมพ์ผิดแจ้งส่ง `ส(?:่ง|ง่)เ+ลย` (`"สง่เเลยคะ"`) และ `ส(?:่ง|ง่)(?:คะ|นะคะ|จ้า|นะ)` ในทั้ง `shippingRegex` และ `SHIP_NOW_REGEX` (auto-schedule รอบส่งครบ), เพิ่ม `ด้วย|นะ` ใน `numberWithPoliteRegex` (`"39ด้วยนะ"` ➔ `SINGLE_BUY #39`), เพิ่ม `อะไหร่|อะไหร|อาไหร|ไฃร้|ไฃส์` ใน `questionRegex` (`"สีม่วงเบอร์อะไหรค่ะเอาค่ะ"` ➔ `QUESTION`), และเพิ่ม `ใด้|ไม่ใด้|ใด้แล้ว|สง่` กันชื่อปลอม (`"ใด้จ้า"`, `"สง่เเลยคะ"` ➔ `selfName = null`)
  2. `smartAnswerUtils.js`: รองรับชื่อแม่ค้าระหว่างเลขและคำถามใน `ITEM_SPEC_QUERY_REGEX` (`"50นาวพุงได้ไหมคะ"` ➔ ดึง `#50`)
  3. **ผลตรวจ Automated**: `npm test -- --run` **✓ 42/42 Test Files / 990/990 Tests** (`5.30s`), `npm run build` **✓ ผ่าน (`2.79s`)**
- **ฝั่ง AI (`live-product-capture-ai` — Log สด 28 พ.ย. `mElx8P_abtE` & 29 พ.ย. `_rRO4IY6D5Q`)**:
  1. `measurement_resolution.py`: จำกัดช่วงอก `b_max - b_min <= 6` (ลบ `อก 56-65` ของ `#4`/`#10`), เพิ่ม `"ซับ"`/`"บ่"` ใน `_OK_ALLOWED_PRECEDING_WORDS` (`"ซับอก 50 52"`, `"ใส่ได้บ่อก 48 50"`)
  2. `product_parser.py`: รองรับ `อบ 5 6`/`อก 5 6` (`#6`), `4 8 6 3 8 40 ยาว 25` + `4850` (`#48`), `6 4 4 6 ยาว 28` (`#57`), `6442 ความยาว 28` (`#68`)
  3. `price_resolution.py`: เลือก match สุดท้ายใน `promo_give_regex` ให้แก้ราคาในประโยคเดียว (`"ราคา 30 ราคา 80 บาท"` ➔ `฿80` บน `#10`)
  4. **ผลตรวจ Automated & Replay**: `compileall` 0 errors, `unittest` **✓ 126/126 Tests** (`1.381s`), Replay สด 29 พ.ย. **50/50 (100%, `missing=[]`, `weird=[]`)**, Replay สด 28 พ.ย. **70/70 (100%, `missing=[]`, `weird=[]`)**

## 🏷️ ผลตรวจเพิ่มช่องเขียนจำนวนชิ้นบนใบปะหน้า (`สินค้า     ชิ้น`) (2026-12-02)

- **สิ่งที่แก้ไข (`src/components/ShippingLabelModal.vue`, `src/__tests__/addressParser.test.js`)**:
  1. เพิ่มข้อความ `สินค้า` + ช่องว่างสำหรับเขียนมือ (`.item-count-blank`: `64px` ในพรีวิว / `18mm` ในหน้าพิมพ์) + `ชิ้น` ชิดขวาบนในคอลัมน์ผู้รับ (`.ls-item-count-note` / `.item-count-note`) ครบทั้งโหมด **Landscape (130x76mm)** และ **Portrait (76x130mm)** ทั้งหน้าพรีวิว, `@media print`, และ `iframe` สั่งพิมพ์ โดยยังคงตำแหน่งข้อมูลผู้รับด้านล่างเหมือนเดิม
  2. เพิ่ม regression check ใน `src/__tests__/addressParser.test.js` ตรวจทั้ง `ls-item-count-note`, `item-count-note`, และ `<span>สินค้า</span><span class="item-count-blank"></span><span>ชิ้น</span>`
  3. **ผลตรวจ Automated**: `npx vitest run src/__tests__/addressParser.test.js` **✓ 20/20 Tests**, `npm run build` **✓ ผ่าน (`3.39s`)**

## 🏝️ ผลตรวจเพิ่มระบบตรวจสอบพื้นที่พิเศษ Flash Express บนใบปะหน้า + อัปเดตอัตโนมัติ (2026-12-05)

- **สิ่งที่เพิ่ม/แก้ไข (`src/data/flashSpecialAreas.json`, `src/utils/flashSpecialAreas.js`, `src/utils/flashSpecialAreasSync.js`, `scripts/sync-flash-special-areas.mjs`, `.github/workflows/sync-flash-special-areas.yml`, `src/components/ShippingLabelModal.vue`, `package.json`, `src/__tests__/flashSpecialAreas.test.js`)**:
  1. ดึงข้อมูลทางการจาก `https://www.flashexpress.co.th/fle/outer/remote` (`getUpcountryAddress` 357 ตำบล / 49 รหัสไปรษณีย์ + `getTourism` 91 ตำบล / 36 รหัสไปรษณีย์ = **448 ตำบล / 85 รหัสไปรษณีย์**) บันทึกเป็น snapshot เริ่มต้นแบบ compact 1 บรรทัดต่อตำบล (~39.5 KB raw) พร้อมคำสั่ง `npm run sync:flash-areas` และ GitHub Actions รายสัปดาห์ (ทุกวันจันทร์ 09:00 น.)
  2. สร้างตัวตรวจจับระดับตำบล/อำเภอ/จังหวัด/รหัสไปรษณีย์แบบ $O(1)$ รองรับครบ 77 จังหวัด, เลขไทย, ชื่อมีขีด (`สุไหงโก-ลก`/`สุไหงโกลก`), ที่อยู่ไม่เว้นวรรค, กรองคำนำหน้าสถานที่ (`อบต.`/`รพ.สต.`/`ถ.พังงา`), แยก 12 รหัสไปรษณีย์แบบบางตำบล (`20150`, `20260`, `21160`, `23000`, `81120`, `81130`, `82000`, `84220`, `85000`, `91000`, `92110`, `92120`), รองรับ alias แหล่งท่องเที่ยวสำคัญ (`เกาะเสม็ด`, `เกาะหลีเป๊ะ`, `เกาะพีพี`, `เมืองพัทยา`), แจ้ง `needsReview` เมื่อรหัสบางตำบลไม่ได้เขียนตำบล, และลดระดับ full-zip อัตโนมัติทันทีเมื่อ Flash ลบตำบลออก
  3. สร้างระบบอัปเดตอัตโนมัติ 3 ชั้น: snapshot ในแอป → `localStorage` + Firebase RTDB `settings/flash_special_areas` (รูปแบบ `|`/`\n` กัน sparse array) → ดึงตรงจาก API ทางการของ Flash Express (`CORS: *`) ทุก 24 ชม. พร้อม sanity guard (`upcountry >= 100`, `tourism >= 20`), diff แจ้ง `+เพิ่ม/-ลบ`, ปุ่มกดตรวจมือ และ backoff 30 นาทีเมื่อเน็ต/ปลายทางสะดุด
  4. แสดงป้าย `พื้นที่พิเศษ(ค่าส่ง90บาท)` (ผ่าน `escapeHtml()`, แก้ไขข้อความได้ในกล่องตั้งค่าผู้ส่ง) ที่มุมล่างซ้ายใต้ `โอน`/`COD` ทั้ง **Landscape (130x76mm)** และ **Portrait (76x130mm)** ทั้งพรีวิว, `@media print`, `iframe` สั่งพิมพ์ และเพิ่มคอลัมน์ `"พื้นที่พิเศษ"` ในไฟล์ CSV ส่งออก พร้อมปุ่มสลับ `รวมท่องเที่ยวพิเศษ` และ per-address override key (`id::zip::address`)
  5. **ผลตรวจ Automated**: `npm test` **✓ 45/45 Test Files / 1,023/1,023 Tests** (`4.14s`, รวม `flashSpecialAreas.test.js` 19 tests และ `addressParser.test.js` 20 tests), `npm run build` **✓ ผ่าน (`2.80s`, PWA precache 78 entries)** — หมายเหตุ: ตอนทดสอบ `fetch` จาก Node รอบสองเจอ `UND_ERR_CONNECT_TIMEOUT` ชั่วคราวจาก CDN ปลายทาง จึงใช้ไฟล์ JSON ทางการที่ดึงสำเร็จก่อนหน้าสร้าง snapshot และทดสอบเครื่องมือจริงบนเครื่องพิมพ์ความร้อนแยกต่างหาก
  6. **เพิ่มเติมสรุปเสียงพูดหลังไลฟ์จบ (`deliverySync.js`, `flashSpecialAreas.js`, `LiveSummaryModal.vue`, `shippingAnnouncer.test.js`)**: เพิ่ม `getFlashSpecialAreaFeeInfo` (`+50฿` ห่างไกล / `+30฿` ท่องเที่ยวพิเศษ / `+60฿` หมู่เกาะ), `extractSpecialAreaLabelFeeBaht`, `resolveCustomerAddressForSpecialCheck` (รองรับ inline / `addresses[]` / `address_book`), และ `formatSpecialAreaSummarySpeech` (ภาษาไทยล้วนไร้ `,` `.` `+` `฿` เพื่อ Chirp 3: HD) ทั้งระบุท้ายชื่อรายคนและพูดสรุปรวมก่อนยอดขายรวม พร้อมกล่องแจ้งเตือน + ข้อความคัดลอกใน `LiveSummaryModal.vue` — `npm test` **✓ 45/45 Test Files / 1,028/1,028 Tests** (`4.12s`, `shippingAnnouncer.test.js` 18 tests), `npm run build` **✓ ผ่าน (`2.78s`, precache 77 entries)**

## ⚡ ผลตรวจลดภาระ GPU 3D ของ Chrome ตอนเปิด Modal ค้างระหว่างไลฟ์ (165Hz / iGPU Safe, 2026-12-05)

- **สาเหตุที่ตรวจพบจริงบนเครื่อง (`2560×1440 @ 165Hz`, Intel UHD iGPU)**: `backdrop-filter: blur(4–20px)` เต็มจอและซ้อน 2–3 ชั้นทับแอนิเมชัน `infinite` ที่วิ่งตลอดเวลา + Lenis `autoRaf: true` (165 FPS) ทำให้ `chrome gpu-process` + `dwm.exe` ดัน Intel UHD 3D แตะ `78.1–85.9%` จนแท็บ YouTube Studio กระตุก/ค้าง (ยืนยันด้วยการลด Refresh Rate เป็น 60Hz แล้วหายทันที)
- **สิ่งที่แก้ไข (ครบทั้ง 4 ข้อ)**:
  1. **ถอด `backdrop-filter: blur(...)` ทั้งระบบ** (`src/assets/style.css`, 12 Modal/banner `.vue`, `AddressPage.vue`, `HistoryPage.vue`) เปลี่ยนเป็นพื้นมืดโปร่งแสงสะอาดๆ (`rgba(4–6, 7–10, 15–18, 0.8–0.88)`) แบบเดียวกับ `ProductPhotoViewer.vue` Lightbox (0 จุดเบลอหลงเหลือ)
  2. **หยุดแอนิเมชัน `infinite` ที่วิ่งค้างตลอดเวลา**: `.mini-shimmer` (`StockGrid.vue`, `HistoryModal.vue`), `.status-led.ok` / `.status-dot.online` / `.ds-overdue` (`style.css`), `.chat-live-pill .pulse-dot` (`ChatPanel.vue`), `.shimmer` (`Dashboard.vue`), `.cd-overdue`/`.cd-red` (`ShippingManager.vue`) เปลี่ยนเป็นสี/เรืองแสงนิ่ง โดยคงแอนิเมชันแบบ finite (`.new-order` 8 วิ, `ProductPhotoToast` 12 วิ) ไว้ครบ
  3. **Lenis On-Demand `rAF`** (`src/composables/useSmoothScroll.js`): เปลี่ยนค่าเริ่มต้นจาก `autoRaf: true` ➔ `autoRaf: false` พร้อม `attachOnDemandRaf()` ที่ปลุกเฉพาะตอน `virtual-scroll` / `scrollTo()`, รีเซ็ต `instance.time = 0` ตอน wake กันการกระตุกข้ามเฟรม, และหยุดที่ `0 FPS` ทันทีเมื่อนิ่ง (อัปเดต `src/__tests__/smoothScroll.test.js`)
  4. **เก็บงานเสริมลด CPU/GPU spike**: ถอด `MutationObserver(document.body, { subtree: true })` ใน `showOwnerItems` (`StockGrid.vue`, `HistoryModal.vue`) ใช้ `willClose` + `didDestroy` ของ SweetAlert2 แทน, ถอด `{ deep: true }` จาก `watch(stockData)` ใน `StockGrid.vue`, และลดรัศมี `box-shadow` ขนาด `80–100px` เหลือ `36–40px`
- **ผลตรวจ Automated**: เพิ่ม `src/__tests__/gpuCompositingGuards.test.js` (4 tests) + อัปเดต `smoothScroll.test.js` — `npx vitest run` **✓ 46/46 Test Files / 1,033/1,033 Tests** (`5.12s`), `npm run build` **✓ ผ่าน (`2.91s`, PWA precache 77 entries / 1861.05 KiB)**

## 🎯 ผลตรวจปรับปรุง Regex แชทสด 4–7 ธ.ค. (`in0SvwUf_aY`, `yx--YlVcMGg`, `O9bn2RIHE_A`) & AI Live Caption/SRT 4–7 ธ.ค. (2026-12-08)

- **ฝั่งแชทสด (`manowzab-v4` — 3 ไฟล์ CSV ใหม่รวม 82 แถว)**:
  1. `chatParserUtils.js`: ล้างสระ/วรรณยุกต์ไทยหลงติดหลังเลขอารบิก (`13ิ พี่กวาง` ➔ `SINGLE_BUY #13` `พี่กวาง`), เพิ่ม `(?:แค่|เฉพาะ)?` ใน `explicitBuyRegex` (`เอาแค่ 22` ➔ `SINGLE_BUY #22`), ตัดท้าย `เอาอยู่|รับอยู่|ยังเอา|ยังรับ` ใน `sanitizeAdminCustomerName` (`9 อิ๋ว เอาอยู่` ➔ `adm="อิ๋ว"`), เพิ่ม `ใส่` ใน `ADMIN_TRY_PROXY_NAME_REGEX` (`มะลิ ใส่38ให้ดูหน่อย` ➔ `TRY_ITEM #38`, `adm="มะลิ"`), เพิ่ม `สายเดี่ยว|แขนกุด|แขนสั้น|แขนยาว|จั๊มสูท|บอดี้สูท` ใน `GARMENT_DESC_SUFFIX_NOTE_REGEX` (`สายเดี่ยวสีดำ มะระ` ➔ `ADMIN_NOTE`, `adm="มะระ"`), เพิ่ม `ADMIN_NAME_FIRST_QUERY_NOTE_REGEX` (`มะลิ ทั้งหมดกี่บาท`, `มะลิ มีเดรสสายเดี่ยวอีกไหมสักตัว`, `มะลิ ขอดูที่มะลิเอฟไว้หน่อย 3ตัว`), และเพิ่มคำกันชื่อปลอม (`แค่`, `เฉพาะ`, `น่าจะ`, `เล็ก`, `ใหญ่`, `ปกติ`, `หน้าจอ`, `หมุนจอ`, `ตัวเท่าไร`, `แบบเดียวกัน`)
  2. `useChatProcessor.js`: กรอง `cleanName` ผ่าน `sanitizeAdminCustomerName(cleanName)` ใน fallback แอดมินจองรายการปกติ เพื่อไม่ให้ `"เอาแค่ 22"` สร้าง `proxyCustomerName: "แค่"`
  3. **ผลตรวจ Automated**: `npm test -- --run` **✓ 46/46 Test Files / 1,035/1,035 Tests**, `npm run build` **✓ ผ่าน (`3.05s`, PWA precache 77 entries)**
- **ฝั่ง AI (`live-product-capture-ai` — Live Caption 4–7 ธ.ค. + YouTube SRT 4–5 ธ.ค. + Regression 28 พ.ย.–2 ธ.ค.)**:
  1. `product_parser.py`: เพิ่ม `(?:ไปเลข|เลข|รหัส)\s*1\s*[-ถึง]\s*(?:40|50|60|70|80|90|100)(?!\d)` ใน `INTRO_SHIPPING_GUARD_REGEX` กันเกริ่น `"ไปเลข 1-50"`, รองรับ `อก 55 2` ➔ `อก 50 52`, `50 + 5 2`/`10 + 54` ➔ `อก`, และ `ยาว 3 4` ➔ `ยาว 34`
  2. `measurement_resolution.py`: บังคับช่วงอกเว้นวรรค (ไม่มี `-`/`ถึง`) ต้องห่างเลขคู่ `(b_max - b_min) % 2 == 0` เพื่อข้ามค่าเพี้ยน `"อก 40 45"` แล้วจับค่าแก้ `"อก 42 44"`
  3. `live_stream_detector.py`: เพิ่ม `is_new_item_only_in_raw` กัน `prev_trailing` ขโมยราคาตัวเก่ามาล็อกทับตัวใหม่ (`#43`/`#32`/`#45`), เพิ่ม `current_item < detected_item <= current_item + 2` ใน `is_natural_next` (`#42` 6 ธ.ค.), ขยาย `m_cue_pos` รองรับ `ต่อไป[^\d]{0,15}?<N>` (`#11` 5 ธ.ค.) และ `<N> นะอก` ขณะ `awaiting_price` (`#37` 1 ธ.ค. SRT), พร้อมเช็ก `pre_belongs_to_detected` และ `outgoing not in locked_prices`
  4. **ผลตรวจ Automated & Replay**: `compileall` 0 errors, `unittest` **✓ 169/169 Tests (`11.894s`)**, 4 ธ.ค. CC `49/49` & SRT `50/50` (49/49 ราคาตรงกัน 100%, `no_bust=[]`), 5 ธ.ค. ราคาตรงกัน 100% ทุกตัวที่ออกคู่ (`#11=80`, `#32=80 อก 50-52`, `#57 อก 54`), 6 ธ.ค. `49/50` (`no_bust=[]` 100%), 7 ธ.ค. **`51/51` (`miss=[]`, `no_bust=[]`, `#51 ยาว 34`)**, และไร้ regression บน 1–2 ธ.ค. (`1-12` `52/52 price=0`, `2-12` `50/50`) และ 28–29 พ.ย. (`28-11` `70/70 price=0`, `29-11` `50/50`)

## 🛡️ ผลตรวจยกระดับความปลอดภัย Regex และตัวประมวลผลแชทสด Waves 1–5 (2026-12-14)

- **แหล่งข้อมูลตรวจทาน**: แชทจริง 33 ไฟล์ (1,688 แถว รวมไลฟ์ 8 และ 13 ธ.ค. `chat_log_g0HuU-zTdCc.csv`, `chat_log_7cV4IEWWffM.csv`) + ผลทดสอบจริง 161 ข้อความและ Race Condition จาก `Manowzab-Chat-Review.md`
- **สิ่งที่แก้ไขครบทั้ง 5 Wave (`chatParserUtils.js`, `useChatProcessor.js`, `stock.js`, `smartAnswerUtils.js`, `bugAuditRegression.test.js`)**:
  1. **Wave 1 (Cancel Safety)**: รองรับ `#`/`รายการที่`/`ตัวที่`/`เบอร์`/`รหัส` และคำเชื่อม `และ`/`กับ`/`กะ` ในคำสั่งยกเลิก + ตัดรหัสซ้ำ (`[ADM] ยกเลิก 12 12` เลื่อนคิว `ข` แล้วหยุดไม่ลบต่อ), จำกัด `canAutoCancelLatest()` เฉพาะคำยกเลิกชัดเจนไร้ตัวเลข (`ยกเลิก 999`/`0` ไม่ลบ `#99`), กัน `ไม่ยกเลิก`/`เน็ตหลุด`/`โอนผ่านธนาคาร`/`ถ้าหลุดรับ 15`/`ไม่รับปลายทาง`/standalone `ผ่าน`/`ขอผ่าน`, และพักเคสขัดกัน `จอง 15 ไม่เอา 12`
  2. **Wave 2 (Shipping Safety)**: ตรวจคำถามส่งตรง (`ส่งวันนี้ไหม`/`ส่งพรุ่งนี้ไหม`/`โอนแล้วไหม`/`ส่งวันนี้หรือพรุ่งนี้`) และปฏิเสธ (`ไม่ส่งวันนี้`/`ยังไม่พร้อมส่ง`/`ยังไม่ได้ส่งเลย`/`ยังไม่ได้โอน`) ก่อนตั้งวันส่ง/ready, แยก `isHoldOnlyRequest()` + `HOLD_RELEASE_SHIP_REGEX` (`รวมที่ฝากไว้แล้วจัดส่งได้เลย`) + `isReadyToShipSignal()` (กัน `ยอดเยี่ยม`/`พร้อมดูแล้ว`/`ค่าส่ง 50 บาท`/`ส่งในไลท์ให้พี่ดู`/`ที่อยู่ราวด้านหลัง`/`ได้รับสินค้าแล้ว`), พาร์สวันส่งผ่าน `parseShippingDateFromMessage()` (`dd/mm`, `dd/mm/yyyy`, ปฏิเสธ `31 ก.พ.`, กัน `12 ชุด`/`12 คู่`/`ส่งแค่14ตัวก่อน`), คง `labelPrinted` เดิมเมื่อวันไม่เปลี่ยน + แจ้ง error เมื่อเขียนพัง, และ `extractCombinedBuyAndShip()` จองสินค้าก่อนตั้งส่ง (`รับ 15 ส่งเลยค่ะ`)
  3. **Wave 3 (Live Switch Race Guard)**: เพิ่ม `targetVideoId` ใน `stockStore.processOrder`/`processCancel`/`updateStockSize`, ส่ง `sessionVideoId` ทุกจุดใน `useChatProcessor.js` และหยุดทันทีเมื่อสลับไลฟ์กลางลูป Multi-Buy/Cancel
  4. **Wave 4–5 (Booking, Admin Guards, Smart Answer & Clock Pin)**: แปลง `(?<!กระ)เเ(?!(?:ลย|ป๋า))` ➔ `แ`, ขยาย `tryRegex` (`ใส่...ให้พี่ดู`) + แยก `isTryRequest()` + ขึ้นแท็บ `คำถาม`, แก้ `อก` ชน `เมื่อกี้`/`เสื้อกล้าม`/`พระเอก`/`คอกว้าง` และ `โล` ชน `โลด`, กัน `15 นาที`/`15 วัน`/`ยาว-28`/`ขอคิวต่อ`/`เอาเสื้อกล้าม` สร้างชื่อปลอม, รองรับ `รับ 12,15ค่ะ`/`12 15ค่ะ` + รายงานผลจริงตามสถานะ store, บังคับ `sanitizeAdminCustomerName` ทุก fallback แอดมิน (`22 ค่ะ`/`ส่งเลยค่ะ ขอบคุณค่ะ`/`เอาเเค่ ๒๒`), รองรับ `[ADM] อิ๋ว แถม`/`พี่กวาง ... ยังอยู่ไหม`/`18 ขอดูหน่อย มะระ`, กัน `สวัสดืค่ะ`, รองรับ Smart Answer หลายรหัส (`extractQueriedItemIds`: `17,18 อกเท่าไรคะ`), และตรึงเวลาใน `bugAuditRegression.test.js`
- **ผลตรวจ Automated**: เพิ่ม `src/__tests__/chatSafetyWaves.test.js` (97 tests บน Pinia `stockStore` + `useChatProcessor` จริง) — `npm test -- --run` **✓ 47/47 Test Files / 1,132/1,132 Tests** (`5.32s`), `npm run build` **✓ ผ่าน**

## 🔄 ผลตรวจอัปเกรดระบบแจ้งเตือนอัปเดต PWA (2026-12-14)

- **สิ่งที่แก้ไข (`UpdatePrompt.vue`, `useAppUpdate.js`, `pwaUpdateUtils.js`, `Header.vue`, `App.vue`, `style.css`, `src/pages/*.vue`, `vite.config.js`)**:
  1. ย้าย `<UpdatePrompt />` จากกล่องลอย `position: fixed; top: 80px` ที่บังช่องค้นหา `StockGrid` เป็น **แถบบางแทรกใน flex flow ใต้ Header** (ทั้งหน้าหลักและหน้าย่อย `/shipping/`, `/history/`, `/address/`, `/photos/`) คงกฎ 60fps (ไร้ `backdrop-filter: blur` และ `infinite` animation) และแก้คำสะกด `เวอร์ชัน`
  2. เพิ่ม `versionMetaPlugin()` ใน `vite.config.js` สร้างไฟล์ `version.json` (ไม่ถูก Workbox precache) เพื่อแสดงเลขเวอร์ชันปลายทาง `vX → vY` และสรุปสิ่งใหม่ 1 บรรทัด พร้อม `cleanupOutdatedCaches: true` โดยคง `navigateFallbackDenylist` และ `ignoreURLParametersMatching` ครบถ้วน
  3. สร้าง singleton composable `useAppUpdate.js`: เช็กอัปเดตอัตโนมัติทุก 15 นาที + ตอนสลับแท็บกลับ (`visibilitychange`) / เน็ตกลับ (`online`), ย่อเก็บเป็นปุ่ม `.header-update-pill` ข้างเลขเวอร์ชันบน `Header.vue` เมื่อกด `ไว้ทีหลัง` และเด้งแถบกลับมาอัตโนมัติเมื่อไลฟ์สดจบ (`isConnected: true -> false`), เตือนและถามยืนยันก่อนรีโหลดเมื่อกำลังเชื่อมต่อไลฟ์ (ถ้าไม่ได้ไลฟ์อัปเดตทันที), มี `controllerchange` + `3.5s` fallback reload กันค้างเมื่อเปิดหลายแท็บ, เพิ่มเมนู `ตรวจหาอัปเดต` และอัปเกรด `บังคับอัปเดต` (`forceClearAndReload`) ให้ unregister SW + ล้าง CacheStorage จริง
- **ผลตรวจ Automated**: เพิ่ม `src/__tests__/pwaUpdate.test.js` (11 tests) — `npm test -- --run` **✓ 48/48 Test Files / 1,143/1,143 Tests** (`5.16s`), `npm run build` **✓ ผ่าน (`2.61s`, ออก `dist/version.json` + PWA precache 77 entries)**

## 🤖 ผลตรวจอัปเกรดระบบ AI จับภาพสินค้า & จับราคา/ไซส์ Waves 1–3 (`live-product-capture-ai` v1.6.3, 2026-12-14)

- **แหล่งข้อมูลตรวจทาน**: ไลฟ์จริง 4 รอบใหม่ (8 ธ.ค. `g0HuU-zTdCc`, 9 ธ.ค. `kZNp6WbCiOM`, 12 ธ.ค. `e2msVQdLp8U`, 13 ธ.ค. `7cV4IEWWffM` รวม 220 รายการ) + Firebase Admin Feedback จริง 97 รายการ (`20` รายการหลัง 8 ธ.ค.)
- **Wave 1 — จับราคาและไซส์ (`product_parser.py`, `measurement_resolution.py`, `price_resolution.py`, `live_stream_detector.py`)**:
  1. แปลง `ตัวที่ <price> บาท` ➔ `ตัวนี้ <price> บาท` (ลบ fake `#60` ไลฟ์ 8 ธ.ค.), แปลง `(?<!คอ)ปก` หน้าเลขอก ➔ `อก` (แก้ `#44=฿50` 12 ธ.ค. โดยคง `คอปก`), รวมช่วงอก 4 หลัก `"อบ 5 4 5 6"` ➔ `"อก 54 56"`, จำกัด `customer_fit_prefix_regex` เป็น `คุณแม่(?:เรา|ที่)` + อนุญาตเมื่อมี `length_regex`, กัน `is_stepped_item_list`/`CUSTOMER_ROLLCALL_REGEX` ทิ้งบรรทัดมีสเปก, กัน ASR compound inflation (`"ตัวนี้ 80 17 180"` ➔ `80`, `"5 300 1"` ➔ `100`) + `is_correcting_inflated_price`, รองรับเลขโดดลำดับถัดไป (`23`, `35`, `3560`), รีเซ็ต `trailing_text = post_slice[-35:]` ตอนแยก mid-chunk cue (กัน `180` รั่วไป `#11`), และเพิ่ม `last_orphan_details` (กู้สเปก `#29` 12 ธ.ค.)
  2. **ผลรีเพลย์ 4 ไลฟ์จริงเต็มรูปแบบ**: 8 ธ.ค. **51/51 (`Gaps=0`, ลดจาก 11)**, 9 ธ.ค. **70/70 (`Gaps=0`)**, 12 ธ.ค. **50/50 (`Gaps=0`)**, 13 ธ.ค. **51/51 (`Gaps=0`, `No bust=0` ครบ 100%)**
- **Wave 2 — คัดเฟรมและ Telemetry (`smart_frame_selector.py`, `capture_telemetry.py`)**:
  1. เพิ่ม `PoseAnalysis.person_reason` / `"yolo_reason"` และยกเว้น `back_turned`/`back_turned_hair_white_tee` ออกจาก `YOLO_SUSPECT_FP`
  2. เพิ่มสาขา `is_empty_rack` รองด้วย Sobel vertical anisotropy (`wall_grey_ratio >= 0.72 & wall_gx < 11.0 & gx >= 68.0 & gx_gy_ratio >= 1.55 & strip_color_spread >= 7.5`) — ตรวจกับภาพจริงครบ 220 ตัว: จับราวว่างจริง **4/4 (100%)** (`9 ธ.ค. #18`, `13 ธ.ค. #20/#36/#50`) โดย **0/216 False Positives**
  3. ปรับน้ำหนักคัดเฟรมเน้นความคม/นิ่ง + โทษเบลอหนัก (`stability < 0.25 -> * 0.45`) + soft nudge `sim_prev` 0.82–0.86 (`* 0.84`) + Stage-A shortlist `4 top score + 4 top stability + 4 spread` (คง cap `<= 12`)
- **Wave 3 — Buffer, Stream Health & R2 Timing (`video_frame_buffer.py`, `r2_uploader.py`, `live_stream_detector.py`)**:
  1. อัปเกรด Ring Buffer โหมดสดเป็น `2.0 fps × 180s` พร้อม paired-neighbor sampling (`max_frames=160` -> 80 คู่ห่าง `0.5s`) และ Early-Item Anchor Snapshot (`_early_anchors`, สูงสุด 16 เฟรม) กันกรณีคุยต่อตัวนานเกิน 3 นาที
  2. แยก `"waiting_for_stream"` ก่อนรับเฟรมแรกออกจาก `"stream_reconnect"` (ไม่นับ reconnect หลอก + backoff 6–15s) และบันทึก `last_upload_ms` จริงของ R2 ลง `capture_telemetry.jsonl`
- **ผลตรวจ Automated**: เพิ่ม `tests/test_dec8_13_audit_upgrades.py` (9 tests) — `python -m compileall -q src scripts tests` **✓ 0 errors**, `python -m unittest discover -s tests -p "test_*.py"` **✓ 178/178 Tests ผ่าน**, และ `scripts/analyze_capture_logs.py --session "..._7cV4IEWWffM" --replay` **✓ Improved=7 (`#6, #18, #21, #22, #25, #29, #35`)**

## 🏝️ ผลตรวจเพิ่มระบบระบุค่าจัดส่งพื้นที่พิเศษรายบุคคล + แสดงบนใบปะหน้า (2026-12-15)

- **สิ่งที่พัฒนา (`flashSpecialAreas.js`, `flashSpecialAreasSync.js`, `specialShippingFeePrompt.js`, `ShippingLabelModal.vue`, `ShippingManager.vue`, `ShippingPage.vue`, `CustomerAddressModal.vue`, `LiveSummaryModal.vue`, `deliverySync.js`, `addressMergeUtils.js`)**:
  1. เพิ่มฟังก์ชันพาร์ส/ดึง/ฟอร์แมตค่าส่งรายบุคคล (`SPECIAL_SHIPPING_FEE_PRESETS = [70, 80, 90, 100, 120]`, `parseSpecialShippingFee`, `resolveCustomerSpecialShippingFee`, `formatSpecialAreaLabel`) และ `buildCustomerSpecialShippingFeeUpdates` / `saveCustomerSpecialShippingFee` บันทึกแบบ Atomic Multi-Path Update ลง `delivery_customers/{id}/specialShippingFee`, `address_book/{normKey}/specialShippingFee`, และเฉพาะที่อยู่ที่ใช้งานอยู่ใน `addresses[]` (พร้อม Optimistic Update + Rollback, แยกค่าส่งตามที่อยู่ไม่ปนกัน, กรองคีย์ RTDB ต้องห้าม, และรักษาค่าส่งข้ามการกู้คืน/รวมลูกค้าซ้ำ)
  2. บนใบปะหน้า (`ShippingLabelModal.vue`): เพิ่มแถบตั้งค่าส่งด่วน (`70/80/90/100/120฿` + ช่องกรอกกำหนดเอง + รีเซ็ตค่าเริ่มต้น) เหนือใบปะหน้าพื้นที่พิเศษทุกใบ, คลิกแก้ค่าส่งได้จากทั้งชิปรายชื่อและป้ายมุมล่างซ้าย, แสดงป้ายรายบุคคล `getCustomerSpecialAreaLabel(customer)` (ผ่าน `escapeHtml()`) ทั้งพรีวิว Landscape/Portrait, หน้าสั่งพิมพ์ Thermal Print และคอลัมน์ CSV `"พื้นที่พิเศษ"`
  3. หน้าจัดการส่งของ (`ShippingManager.vue`, `ShippingPage.vue`): แสดงปุ่มป้าย `🏝️ พื้นที่พิเศษ XX฿` คลิกเปิดหน้าต่าง `promptCustomerSpecialShippingFee` (ปลอด XSS, ล้าง listener ใน `willClose`, ไร้ inline `onclick`) เพื่อแก้ค่าส่งของลูกค้าคนนั้นได้ทันทีจากตาราง/การ์ด
  4. หน้าจัดการที่อยู่ (`CustomerAddressModal.vue`) และสรุปหลังไลฟ์ (`LiveSummaryModal.vue`): แสดงและให้แก้ไขค่าส่งพื้นที่พิเศษรายที่อยู่ (เปลี่ยนค่าส่งอัตโนมัติเมื่อสลับที่อยู่), และแสดงค่าส่งรายบุคคลจริงในกล่องแจ้งเตือนและข้อความคัดลอก `LiveSummaryModal.vue` โดยคงกฎเสียงอ่านหลังไลฟ์แบบบวกเพิ่มอย่างเดียว (ไม่อ่าน `"ค่าส่งตามป้าย เก้าสิบ บาท"`)
  5. หน้าสมุดที่อยู่ลูกค้า `/address/` (`AddressPage.vue`): เพิ่มตัวกรอง **`🏝️ พื้นที่พิเศษ`** (`specialArea`) และ **`⚠️ เช็กตำบลพื้นที่พิเศษ`** (`specialReview` แสดงเมื่อพบ), การ์ดสถิติ **`พื้นที่พิเศษ (Flash)`** คลิกกรองได้, ป้าย **`🏝️ พื้นที่พิเศษ XX฿`** บนคอลัมน์ที่อยู่คลิกตั้ง/แก้ค่าส่งรายบุคคลผ่าน `promptCustomerSpecialShippingFee` (ซิงค์ครบทั้ง `address_book` และ `delivery_customers`), ซิงค์ข้อมูล Flash อัตโนมัติแบบ silent ในพื้นหลัง, และเพิ่มคอลัมน์ `"พื้นที่พิเศษ"` ใน CSV ส่งออก
- **ผลตรวจ Automated**: เพิ่มเทสต์ใน `src/__tests__/flashSpecialAreas.test.js` ครอบคลุมพาร์สเลขไทย/อารบิก, แยกค่าส่งหลายที่อยู่, ฟอร์แมตป้ายใบปะหน้า, Atomic Multi-Path Update และ Source Invariant ครบทุกหน้า (รวม `AddressPage.vue` `specialArea`/`specialReview`/60fps guard) — `npm test` **✓ 48/48 Test Files / 1,148/1,148 Tests ผ่าน** (รวม `gpuCompositingGuards.test.js`, `addressParser.test.js`, `shippingAnnouncer.test.js`), `npm run build` **✓ ผ่าน**

## 🎯 ผลตรวจปรับปรุง Regex แชทสด 14–17 ธ.ค. (`rfaEjZxohHw`, `o5oJh22fxYM`, `Knkgi0NRFMk`) & AI จับราคา/ไซส์ Waves A–C (2026-12-18)

- **แหล่งข้อมูลตรวจทาน**: 13 ไฟล์ CSV (463 ข้อความ — เจาะลึก 3 ไลฟ์ใหม่ 14/16/17 ธ.ค. และย้ายทั้ง 13 ไฟล์เข้า `Logs\Chat\old` แล้ว, บันทึกรายงานไว้ที่ `docs/chat-regex-review-2026-12-18.md`) + 3 ไลฟ์ AI สดคู่ขนาน (153 รายการ)
- **Wave A–B — แชทสด (`chatParserUtils.js`, `useChatProcessor.js`)**:
  1. กันจองผิด P0: `negationGuardRegex` (`"52พี่ไม่ได้เอฟนะ"`, `"พี่ไม่ได้เอฟ 52"`), `questionRegex` (`"น้องนาว 17 กับ 35 แบบเหมือนกันไม่ค่ะ"`, `"19 ยืดใหม่คะ"`, `"สีส้มหรือคะผ้ายืดใหม่คะ"`), `sizeRangeWithFitContextRegex` (`"44-46 พี่ได้คะนาว"`), `holdRegex` + `SHIP_NOW_REGEX`/`READY_TO_SHIP_CONFIRM_REGEX` (`"ขอส่งหลังปีใหม่นะค่ะ"` / `"ของพี่หลังปีใหม่นาว"` = HOLD ห้าม auto-ship!)
  2. กู้การจอง/กันชื่อปลอม/ปรับความแม่น P1–P2: รองรับตัวคั่น `+` ใน Multi-Buy (`"38 และ42และ 48_7+15+19+27+32"` ➔ จองครบ 8 รายการ), รองรับ `"รับค่ะ///26ดูชัดๆๆ"` เป็น `SINGLE_BUY #26`, บล็อกชื่อปลอม `^(?:ไม่|และ|แต่|หรือ|กับ|กะ|ส่วน|รวม)` และ `ไม่เท`/`เสือคลุม`/`ตัวไหน`/`ยืดใหม่`/`หลังปีใหม่`/`รวม`/`ไปโล้ดดด`, เพิ่ม `ตัวไหน` และ `ป่ะ` ใน `questionRegex`, กัน `แอบดู` จาก `tryRegex`, รองรับ `รอง...ไห้ดู`, และเพิ่ม `ADMIN_TRY_DESC_SUFFIX_NAME_REGEX` (`"ขอดูฟรีไซส์ที่คู่กับสีเขียว ประนอม เปรมปรีดา"`)
  3. **ผลตรวจ Automated**: เพิ่มเทสต์ใน `chatLogRegression.test.js` และ `chatProcessorLogRegression.test.js` — `npm test -- --run` **✓ 48/48 Test Files / 1,150/1,150 Tests (`6.07s`)**, `npm run build` **✓ ผ่าน (`3.41s`, precache 78 entries)**
- **Wave C — AI จับราคา/ไซส์ (`product_parser.py`, `price_resolution.py`, `measurement_resolution.py`, `live_stream_detector.py`)**:
  1. แยก ASR หลอม `"รายการที่ 58 580"` ➔ `"รายการที่ 5 80"` (ลบ fake `#58` บนไลฟ์ 14 ธ.ค.), รองรับราคาซ้ำหลอมท้ายประโยค `<d><p> <p>` (`"760 60"` ➔ กู้ `#37 = ฿60` ไลฟ์ 16 ธ.ค.), และเพิ่ม `bust_fit_fallback_regex` (`"อกประมาณ 48 ใส่ได้ค่ะ"` กู้ `#52 = อก 48` ไลฟ์ 16 ธ.ค. โดยห้ามทับ `existing_bust`)
  2. **ผลตรวจ Automated & Replay**: `compileall` 0 errors, `unittest` **✓ 179/179 Tests ผ่าน**, รีเพลย์ 3 ไลฟ์จริง: 14 ธ.ค. **50/50 (`Gaps=0`, `NoPrice=0`, `NoBust=0`, `#58` หาย)**, 16 ธ.ค. **52/52 (`Gaps=0`, `NoPrice=0`, `#37=฿60`, `#52=อก 48`)**, 17 ธ.ค. **50/50 (`Gaps=0`, `NoPrice=0`)**

## 💰 ผลตรวจปรับโฉม Manowzab Live Price AI — ปิดจับรูปสินค้าเป็นค่าเริ่มต้น & UX ใช้งานง่ายขึ้น (2026-12-18)

- **สิ่งที่ปรับปรุง (`live-product-capture-ai`: `run_live_launcher.py`, `run_live_realtime.bat`, `tests/test_live_status_monitor.py`)**:
  1. ปิดโหมดแคปรูปสินค้าเป็นค่าเริ่มต้น (`capture_images_enabled = False`, `enable_image_capture = False` ทุกเมนู) เพื่อโฟกัสที่การจับราคาและไซส์ให้เบาเครื่องและแม่นยำสูงสุด โดยคงโค้ดแคปรูป v2 เดิมไว้ครบ 100% (เปิดใช้แบบ opt-in ได้ผ่าน `--capture-images` หรือพิมพ์ `c`/`r` ในเมนู)
  2. ปรับหน้าเมนูหลักเป็น Clean Dashboard พร้อมสี ANSI แสดงสถานะ Firebase, `activeVideo` บนเว็บ และ Chrome Live Caption ตั้งแต่หน้าแรก, ลดการกดยืนยันซ้ำในโหมด `[1]` (1-Enter Quick Start เมื่อใช้ `activeVideo`), รองรับวางลิงก์ YouTube / Video ID / วันที่ตรงหน้าเมนูหลักได้เลย, และเพิ่มตัวเลือกไลฟ์ล่าสุด 1–5 จาก `logs/known_videos.json` ในโหมดย้อนหลัง
  3. **ผลตรวจ Automated**: `compileall` 0 errors, `unittest` **✓ 180/180 Tests ผ่าน** (รวมเทสต์ใหม่ใน `test_live_status_monitor.py`)

## 🔍 ผลตรวจแชทสดย้อนหลังครบทั้ง 36 ไลฟ์ (1,787 ข้อความ) & ปิดช่องโหว่ Wave D (2026-12-18)

- **แหล่งข้อมูลตรวจทาน**: ตรวจย้อนหลังครบทั้ง **36 ไฟล์ CSV ใน `Logs\Chat\old` (1,787 ข้อความจริง)** ควบคู่กับการจำลองพฤติกรรมการพิมพ์ของลูกค้าทุกกลุ่ม
- **สิ่งที่แก้ไข (`src/utils/chatParserUtils.js`, `src/__tests__/chatSafetyWaves.test.js`)**:
  1. กันจองผิดจาก `อก` หลังสระวรรณยุกต์ `่`/`้` (`แม่อก 44 จ้าแต่ไว้ใส่นอน` ใน `29-7-69.csv`, `ปกติใส่อก 46 ค่ะ` ใน `chat_log_hs4P2zB9b08.csv`, `ตัวนี้อก 48 ค่ะ`) โดยยังคงไม่ตี `เอาตัวเมื่อกี้` เป็นคำถาม
  2. รองรับยกเลิกที่มีสรรพนามติดคำยกเลิกโดยไม่เว้นวรรค (`61พี่ไม่รับนะ` ใน `chat_log_xUFQZXjwIwo.csv`) เป็น `CANCEL_ITEM #61` โดยคง `12 พี่กวาง ยกเลิก` สำหรับแอดมินครบ 100%
  3. ปิดช่องโหว่คำถามพิมพ์เว้นวรรค/คำสุภาพครบ (`17 กับ 35 เหมือนกันไม่ คะ`, `19 ใส่ได้ไม่ คะ`, `ผ้ายืดใหม่นะคะ`, `ผ้ายืดใหม่ครับ`), คำถามลงท้าย `เปล่า` (`19 มีกระเป๋าเปล่า`), คำถามตัวเลือก `หรือ` (`19 คอวีหรือคอกลม`, `สีขาวหรือสีครีมคะ`), `ที่ไหน` (`น้ำตกที่ไหน`), และปฏิเสธมีคำสุภาพคั่น (`ไม่ใช่ค่ะ 12` ➔ `NEGATION`)
  4. ปิดช่องโหว่ Auto-Learn ชื่อปลอมใน `extractCustomerSelfName()` เมื่อมีเลขนำหน้าคำถาม (`19 ยืดไม่ คะ`, `19 ว่างไม่ คะ`, `19 ยืดเปล่า`, `19 ผ้าบางไม่ คะ`) โดยเช็ก `questionRegex` + `numberWithQuestionRegex` + `negationGuardRegex` ก่อนดึงชื่อทุกครั้ง
- **ผลตรวจ Automated**: เพิ่มชุดทดสอบ Wave D ใน `src/__tests__/chatSafetyWaves.test.js` (+20 tests) — `npx vitest run` **✓ 48/48 Test Files / 1,170/1,170 Tests ผ่าน**

## 📸 ผลตรวจเปิดการจับรูปสินค้า 3:4 เป็นค่าเริ่มต้นบน Live Price AI Clean Dashboard (2026-12-19)

- **สิ่งที่ปรับปรุง (`live-product-capture-ai`: `run_live_launcher.py`, `run_live_realtime.bat`, `tests/test_live_status_monitor.py`)**:
  1. เปิดโหมดแคปรูปสินค้า 3:4 แบบ Crash-Isolated เป็นค่าเริ่มต้น (`capture_images_enabled = True`, `enable_image_capture = True` ในทุกโหมด — ปิดชั่วคราวได้ทันทีด้วยปุ่ม `c` หรือแฟล็ก `--no-capture-images`)
  2. คงหน้า Clean Dashboard 1-Enter Quick Start, การวางลิงก์/วันที่ตรงหน้าเมนูหลัก และ Recent Lives 1–5 Picker พร้อมเพิ่มบรรทัดแสดงสถานะ **Cloudflare R2** และทิปปุ่มลัด `c` / `r` บนหน้าแรก
  3. **ผลตรวจ Automated**: `compileall` 0 errors, `.venv` `unittest` **✓ ผ่านครบทั้งหมด** (`test_live_status_monitor.py` 6/6 ผ่านรวม `test_launcher_defaults_image_capture_on_and_supports_direct_url_and_toggle`)

## ตรวจการแก้ไขข้อมูลข้ามไลฟ์และของฝาก (18 ธ.ค. 2569)

1. รัน `npm test`, `npm run test:transcriber`, `npm run benchmark:performance`, `npm run build` และ `npm run build:gh`
2. ใช้ Auth และ Realtime Database Emulator โปรเจกต์ demo-manowzab-review เท่านั้นกับ `npm run test:firebase` ตรวจคิวระหว่างแก้ราคา ลูกค้าชื่อซ้ำ ของฝาก 95 วัน ไลฟ์ 45 วัน การแก้ค่าส่งเมื่อที่อยู่ต่างลำดับ CSV 250 และ 3,100 แถว และยอด 0 → 120 → 0 ภายใน 5 วินาที
3. จำลองสลับกระดานขณะมีแชทเก่ารอเข้าคิวและตรวจว่ากระดานใหม่ไม่มีข้อความหรือรายการจากไลฟ์เก่า ตรวจการลองซ้ำโดยไม่ทำคำสั่งยกเลิกซ้ำ
4. แยกผลตรวจจำลองจากการทดสอบจริงบนมือถือและเครื่องพิมพ์ โดยเฉพาะการยกเลิกการพิมพ์ เปลี่ยนที่อยู่ระหว่างพิมพ์ และทดสอบผลอัปเดต PWA บนโดเมนที่ใช้งานร่วมกัน

## 🎀 ผลตรวจเพิ่มหน้าแบนเนอร์รายละเอียดไลฟ์สดพื้นหลังโปร่งใสสำหรับ CameraFi Live (`/banner/`, 2026-12-20)

- **สิ่งที่พัฒนา (`banner/index.html`, `src/banner-main.js`, `src/assets/banner.css`, `src/assets/banner-frame.webp`, `src/utils/bannerDateUtils.js`, `src/assets/line-qr-manowzab.png`, `vite.config.js`, `src/__tests__/bannerOverlay.test.js`)**:
  1. สร้างหน้า Multi-Page Standalone (`/banner/`) ไร้การล็อกอินและไม่โหลด Firebase/Vue (`banner.js` ~2.9 kB, `banner-frame.webp` ~72 kB ตัดพื้นหลังโปร่งใส RGBA จากกราฟิก Nano Banana) เพื่อเปิดใน CameraFi Live Android WebView ได้ทันที พร้อมพื้นหลังโปร่งใส 100% (`background: transparent !important`), ไร้ `backdrop-filter: blur`, และไร้แอนิเมชัน `infinite`
  2. อาร์ตบอร์ด `1000×703` ล็อกตำแหน่งเป๊ะพร้อม `fitTextToSlot()` กันล้นทุกเดือน: แถว 1 กรอบปฏิทินชมพูแสดงวันที่ไทย พ.ศ. เปลี่ยนอัตโนมัติตามเวลาประเทศไทย (`Asia/Bangkok`, อัปเดตทุก 15 วินาทีรองรับข้ามเที่ยงคืน, ไม่มีป้ายคำว่าวันที่, ตัวใหญ่เกือบเต็มช่อง), แถว 2 กรอบเสื้อแขนพอง+ไอคอนโทรแสดง `095-155-5706` ขนาดใหญ่เต็มช่อง, แถว 3 กรอบชุดกระโปรง+ไอคอน LINE แสดง `@ManowZab` สีดำล้วน (รวม `@`) ขนาดใหญ่ + QR Code แอดไลน์จริงขนาดใหญ่สแกนง่าย ปรับสเกลอัตโนมัติตามกรอบ Web Overlay ทุกขนาด และรองรับ `?date=`, `?preview=dark|checker`
  3. ปกป้องเส้นทาง `/banner/` ใน `vite.config.js` (`rollupOptions.input.banner`, `workbox.navigateFallbackDenylist`, `ignoreURLParametersMatching`, และรวม `webp` ใน `globPatterns`)
- **ผลตรวจ Automated & Browser**: `npm test` **✓ 56/56 Test Files / 1,225/1,225 Tests ผ่าน**, `npm run build:gh` **✓ ผ่าน**, และตรวจสอบภาพจริงในเบราว์เซอร์ (`http://localhost:4181/manowzab-v4/banner/?preview=dark`) ยืนยันกรอบสติกเกอร์ Nano Banana โปร่งใสไร้ขอบฟ้า, วันที่ `20 ธันวาคม 2569` ไร้ป้าย `วันที่`, เบอร์โทร, `@ManowZab` สีดำล้วน และ QR Code จริงครบ 0 console errors

## ⏱️ ผลตรวจแก้ไข Toast แจ้งรูปสินค้าค้างที่ `1วิ` (`ProductPhotoToast.vue`, 2026-12-20)

- **สาเหตุที่พบ**: ใน `startCountdownForToast()` เดิม `setInterval` (250ms) และ `setTimeout` (12,000ms) แข่งกันปิดเมื่อครบเวลา — เมื่อ `setInterval` ทริกเกอร์ก่อนที่ `left <= 0` มันเรียก `clearToastTimers(itemId)` ซึ่งไปยกเลิก `closeTimer` โดยไม่เรียก `dismissToast(itemId)` ทำให้การ์ดค้างหน้าจออยู่ที่ `1วิ` ตลอดไปพร้อมแถบโหลดว่างเปล่า; รวมถึงกรณี `isHovered` ค้างเมื่อเปิด Lightbox หรือสลับหน้าต่าง (`blur`) และแท็บถูก throttle ขณะพับหน้าต่าง
- **สิ่งที่แก้ไข (`src/utils/productImageUtils.js`, `src/components/ProductPhotoToast.vue`, `src/__tests__/productImageUtils.test.js`)**:
  1. สร้าง `createPhotoToastCountdown()` ที่การันตีว่าไม่ว่า `setTimeout`, `setInterval` หรือ `syncActive()` ตัวใดถึงกำหนดก่อน จะล้าง timer ทั้งคู่และเรียก `onExpire(itemId)` (`dismissToast`) เพียงครั้งเดียวเป๊ะ
  2. ล้าง `toast.isHovered = false` เมื่อเปิด Lightbox (`openLightbox`), เมื่อหน้าต่างหลุดโฟกัส (`window blur`), หรือเมาส์ออกนอกหน้า (`document mouseleave`), และซิงค์ปิด Toast ที่หมดอายุทันทีเมื่อกลับมาเปิดแท็บ (`document visibilitychange`), พร้อมกัน orphan `copyResetTimers` หลังปิด Toast
- **ผลตรวจ Automated**: เพิ่ม Regression Tests จำลองเคส `setInterval` แซง `setTimeout` ที่ `12005ms`, pause/resume, และ `syncActive()` — `npm test` **✓ 56/56 Test Files / 1,227/1,227 Tests ผ่าน**, `npm run build` **✓ ผ่าน (2.47s)**

## 📱 ผลตรวจแก้เบอร์โทรบนแบนเนอร์ไลฟ์สด (`/banner/`) เป็นลิงก์สีน้ำเงินมีเส้นใต้บน iOS (2026-12-23)

- **สาเหตุ**: iOS Safari / `WKWebView` (ในแอปไลฟ์สดบน iPhone) ตรวจจับตัวเลข `095-155-5706` อัตโนมัติแล้วหุ้มเป็น `<a href="tel:...">` สีน้ำเงินมีเส้นใต้
- **สิ่งที่แก้ไข (`banner/index.html`, `src/assets/banner.css`, `src/banner-main.js`, `src/__tests__/bannerOverlay.test.js`)**:
  1. เพิ่ม `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />` ใน `banner/index.html`
  2. เพิ่มกฎ CSS ล้างสีและเส้นใต้ลิงก์อัตโนมัติ (`.mz-sticker-board a`, `a[href^="tel"]`, `a[x-apple-data-detectors]` ➔ `color: inherit !important; text-decoration: none !important; pointer-events: none !important`)
  3. แยกตัวเลข `#banner-phone` เป็น `<span>` ย่อยตามเครื่องหมาย `-` ใน `src/banner-main.js` เพื่อกัน `WKWebView` native phone detector ไม่ให้หุ้มแท็ก `<a>` ซ้ำ
  4. ขยายและเพิ่มคอนทราสต์ QR Code LINE บนแถวที่ 3 (`banner/index.html`, `src/assets/banner.css`, `src/banner-main.js`, `src/assets/line-qr-manowzab.png`): ขยายจาก `132×132` ➔ ป้ายสติกเกอร์ขอบมิ้นต์+ขาว `210×210` (รูป QR `196×196` พื้นที่ใหญ่ขึ้น `2.2×`) และปรับสีจุด QR จากเขียวอ่อน `#12CA5D` ➔ เขียวมรกตเข้ม `#0A381B` บนพื้นขาว `#FFFFFF` (คงพิกัดจุด QR เดิม 100%) เพื่อกันการบีบอัดภาพ H.264 4:2:0 ของ YouTube Live และสแกนผ่านจอมือถือได้ง่ายขึ้น
- **ผลตรวจ Automated**: `bannerOverlay.test.js` + `benchmark.test.js` + Full Vitest suite (61/61 files, 1,257 tests) **✓ ผ่านครบ** และ `npm run build` **✓ ผ่าน**

## 📸 ผลตรวจแก้ระบบจับภาพไลฟ์แนวตั้ง 1080p (`live-product-capture-ai v1.7.2`, 2026-12-28)

- **ปัญหาที่วิเคราะห์จากไลฟ์สด 27 ธ.ค. 69 (`GACOlp6MsQY`, แจ้งปัญหา 17 รายการ / 70 ตัว)**:
  1. ราวว่างแนวตั้ง (`#27, #48, #50, #70`) เล็ดลอดเพราะเสาไม้บังตรงกลางราวและราวแขวนด้านหลังมีสี/เส้นตั้งเยอะ
  2. แม่ค้าใส่เสื้อยืดแขนสั้นยืนเขียนป้ายหน้ากล้อง (`#7, #39, #42, #65, #68`) ทำให้ `skin_ratio` ต่ำกว่าเกณฑ์เสื้อกล้าม และเฟรมคนยืนนิ่งแย่งที่ใน Stage-B shortlist หมด
  3. รูปซ้ำตัวเก่าข้ามรายการ (`#22` ซ้ำ `#21`, `#32` ซ้ำ `#30`) และขยับเบลอ (`#14, #17, #59, #63`)
- **สิ่งที่แก้ไข (`smart_frame_selector.py`, `video_frame_buffer.py`, `tests/test_recap_reconciliation_and_reid.py`, `src/version.py`)**:
  1. เพิ่ม `vertical_empty_wood_stand` ใน `is_empty_rack` (ยืนยัน 4/4 TP, 0/116 FP บนชุดภาพจริง 24 + 27 ธ.ค.)
  2. แก้ `YoloPoseAnalyzer` ทั้ง 2 ด้าน: ข้ามสติกเกอร์บนแบนเนอร์, แยก `real_front_face` จากหูหลอกบนไม้แขวน (`0/102` FP), และเพิ่ม `vertical_clothed_seller` (`5/5` TP)
  3. เพิ่ม Stage-B Occlusion Starvation Rescue Sweep + ผ่อนคลาย `is_steady_closeup` สำหรับเสื้อตัวใหญ่นิ่ง
  4. เพิ่ม Catalog-Aware Semantic Duplicate Suppression (`recent_catalog_fps` `#N-1..#N-5` + `reid_encoder`) และ Duplicate-Starvation Rescue ที่เทียบกับ `catalog_refs` ตรงๆ พร้อม `has_distinct_clean` ไร้ dead-zone (`m_hyb < 0.76 & m_sem < 0.84`)
- **ผลตรวจ Automated & Repair**:
  - `python -m unittest discover -s tests -q`: **✓ 180/180 Tests ผ่าน (OK, skipped=1)**
  - ซ่อมรูปจริงทั้ง 16 รายการของ 27 ธ.ค. 69 + ตรวจด้วยตาครบทุกใบ + อัปขึ้น R2/Firebase (`21/21` รายการจองไม่ถูกกระทบ) + เคลียร์ `capture_feedback` ครบ `17/17` รายการ

## 👑 ผลตรวจป้ายบทบาทเครื่อง (`Host`/`จอรอง`) & หน้าต่างโควตาแบบรวม YouTube API + TTS (2026-12-30)

- **สิ่งที่พัฒนา (`src/utils/youtubeQuota.js`, `src/stores/system.js`, `src/services/YouTubeLiveChat.js`, `src/composables/useYouTube.js`, `src/App.vue`, `src/components/TtsQuotaModal.vue`, `src/components/Header.vue`, `src/assets/style.css`, `src/__tests__/youtubeQuota.test.js`)**:
  1. แทนที่ป้ายกุญแจ `🔑 1` บน Header ด้วยป้ายบทบาทเครื่อง `.role-indicator` (`👑 Host` เมื่อเป็นเครื่องหลัก, `👁️ จอรอง` เมื่อมีเครื่องอื่นเป็น Host, `🖥️ จอรอง` เมื่อรอเชื่อมต่อ — อ้างอิง `systemStore.activeHostId` แบบเรียลไทม์), ต่อสาย `claimHost()` (เขียน `system/hostId` + `onDisconnect().remove()`), `releaseHost()` (atomic `runTransaction` + `cancel()`), ป๊อปอัปยืนยันก่อนแย่ง Host ใน `Header.vue`, และ Auto-Stop polling บนเครื่องเก่าทันทีผ่าน `hostTakeoverEvent` ใน `useYouTube.js` พร้อมคลิกเปิดแท็บ YouTube Quota ได้ทันที
  2. เพิ่มระบบติดตามโควตา YouTube Data API v3 รายวัน (`10,000 units/วัน`, รีเซ็ตอัตโนมัติ 00:00 เวลา Pacific = 14:00/15:00 น. เวลาไทย): นับ `liveChat` (`5` units/ครั้ง), `videos` (`1`), `channels` (`1`), ซิงค์ข้ามเครื่องแบบ atomic `runTransaction` ทุก 5 วิลง `settings/youtubeUsage/{YYYY-MM-DD}` พร้อมประมาณการเวลาไลฟ์ที่เหลือ
  3. ออกแบบ `TtsQuotaModal.vue` ใหม่เป็น **`โควตา API & เสียงอ่าน`** รองรับ 3 แท็บ (`ภาพรวม`, `YouTube`, `เสียง TTS`), การ์ดสรุปคู่, แยกจำนวนครั้งเรียก API, ปรับเทียบ/รีเซ็ตตัวเลขได้ทั้งสองฝั่ง และคงการทำงานครบทั้ง Cloud build และ Free build (ไร้ `backdrop-filter: blur` และไร้แอนิเมชัน `infinite`)
  4. อัปเกรดแคปซูลโควตาบน Header (`.btn-tts-quota`) และเมนู `⚡ เครื่องมือ` ให้แสดงทั้ง YouTube % และ TTS % คู่กันในปุ่มเดียว
- **ผลตรวจ Automated**: `npm test` **✓ 63/63 Test Files / 1,282/1,282 Tests ผ่าน** (รวม `youtubeQuota.test.js` 9 tests, `ttsQuota.test.js`, `gpuCompositingGuards.test.js`), `npm run build` **✓ ผ่าน (2.98s, PWA 90 precache entries)** — *หมายเหตุ: การตรวจสอบตัวเลขเรียกจริงกับ YouTube Live API สดรอการคืนสิทธิ์โปรเจกต์ `MyChatApp` จาก Google*

## 🎨 ผลตรวจปรับโฉม UI ธีม Manowzab Lime Dark Command System (`v26.12.18`, 2026-12-30)

- **สิ่งที่ปรับปรุง (`style.css`, `Header.vue`, `StockItemCard.vue`, `StockGrid.vue`, `ChatPanel.vue`, `ChatMessageRow.vue`, `chatDisplayUtils.js`, `NoteBanner.vue`, `Dashboard.vue`, `AuthGate.vue`, `TtsQuotaModal.vue`, `LiveSummaryModal.vue`, `ShippingManager.vue`, `HistoryModal.vue`, `ProductPhotoGallery.vue`, `ShippingLabelModal.vue`, `AddressPage.vue`)**:
  1. ปรับระบบ Design Tokens กลางเป็น **Manowzab Lime Dark Command System** (`#0B0F17` Deep Obsidian, `#111827` Slate Panels, Brand Lime `#A3E635`/`#84CC16`, Lemon Gold `#FACC15`, Sky Cyan `#38BDF8`) พร้อมเพิ่มป้ายแบรนด์ `มะนาวแซ่บ` บน Header และปุ่ม `CONNECT` สีเขียวมะนาวคมชัด
  2. ปรับโฉมการ์ดสต็อก 100 ช่อง (`StockItemCard.vue`) แยก 4 สถานะชัดเจนไม่ล้าตา: **จองแล้ว** (พื้นเขียวเข้ม Forest-Lime + แถบซ้ายสีเขียวมะนาว 3px + เลข Monospace + คิวสีส้มอำพัน + ราคาสีเหลืองเลมอน), **ออเดอร์ใหม่** (ไฮไลต์เหลือง-มะนาว 8 วินาที), **ว่าง** (พื้นมืดเส้นประ), **ยกเลิก** (แดง Coral ชัดเจนไม่ปนกับการ์ดขายแล้ว พร้อมเปลี่ยน `cancel-flash-sweep` เป็น finite 7 รอบ), และแยก **`● รอที่อยู่`** ลงบรรทัดล่างสุดไม่ให้เบียดไซส์ตกขอบ
  3. ปรับโฉมแผงแชทสด (`ChatPanel.vue`, `ChatMessageRow.vue`, `chatDisplayUtils.js`) แยกสี 6 เจตนาชัดเจน (จองสีเขียวมะนาว, ถาม/Smart Answer สีฟ้าพร้อมปุ่มลัดสีเขียวมะนาว, แจ้งส่งพื้นหลังไล่เฉดสีม่วงเข้มทั้งใบและลบกรอบม่วงทึบเก่า, แอดมินสีเหลืองเลมอน, ยกเลิกสีแดง Coral), Note Banner, AuthGate, Modals และหน้าย่อยทุกหน้า (`/shipping/`, `/history/`, `/photos/`, `/address/`) โดยคงกฎ 60fps ไร้ `backdrop-filter: blur` และไร้ `infinite` animation
- **ผลตรวจ Automated**: `npm test` **✓ 63/63 Test Files / 1,283/1,283 Tests ผ่าน** (รวม `gpuCompositingGuards.test.js` 4/4 และ `stockNewOrderAnimation.test.js` 5/5), `npm run build` **✓ ผ่าน (PWA 90 precache entries)**

## 📋 ผลตรวจเพิ่มโหมดกระดานสำรองไม่ใช้ YouTube API & แถบคีย์ด่วนแอดมิน (2026-12-30)

- **สิ่งที่พัฒนา (`src/utils/manualLiveMode.js`, `src/components/Header.vue`, `src/components/ChatPanel.vue`, `src/__tests__/manualLiveMode.test.js`)**:
  1. **Manual Board Mode (`เปิดกระดานสำรอง (ไม่ใช้ YT API)` & `จบไลฟ์`)**: เพิ่มทั้งในเมนู `⚡ เครื่องมือ` และปุ่มทางลัด **`📋 เปิดกระดานโหมดสำรอง`** ในหน้าต่างแจ้งเตือนเมื่อกด `CONNECT` แล้ว YouTube API ตอบกลับ Error (เช่น `403 PERMISSION_DENIED` ระหว่างรอผลอุทธรณ์) — รับลิงก์ YouTube Live หรือรหัสไลฟ์ (`sanitizeManualVideoId`), ซิงค์ `system/activeVideo` + `system/activeVideoTitle` + `system/isLiveFinished = false` ข้ามทุกเครื่อง (จอแม่ค้า + AI แคปรูป), บันทึก `history/{videoId}` แบบ non-destructive (`buildManualHistoryPatch`), เพิ่มปุ่ม **`🏁 จบไลฟ์ (อ่านรายชื่อส่ง & สรุปยอด)`** (`finishManualLive`) สำหรับตั้ง `system/isLiveFinished = true` และปลุกประกาศรายชื่อจัดส่งอัตโนมัติบนทุกเครื่อง, ป้องกัน XSS ด้วย `escapeHtml()`, และออกเสียงยืนยันผ่าน `queueAudio()`
  2. **Docked Admin Quick Command Bar + Customer Autocomplete (`.chat-quick-cmd-bar` ใน `ChatPanel.vue`, `src/utils/quickCommandAutocomplete.js`)**: ช่องพิมพ์คีย์ด่วนติดขอบล่างช่องแชทสด (ขยับ `.new-msg-btn` ขึ้น `bottom: 66px` กันบังทั้ง Desktop & Mobile) พร้อม Autocomplete ค้นหาจากชื่อเล่นและ `@handle` (รองรับคีย์บอร์ด `↑/↓/Tab/Enter/Esc`) ส่งคำสั่งผ่าน `buildAdminCommandChatItem` ➔ `useChatProcessor().processMessage()` ครบทั้ง 9 กฎ Regex, `runTransaction` สต็อก, ซิงค์ลง Firebase `chats/{videoId}` และออกเสียง TTS/SFX บนเครื่องแม่ค้าอัตโนมัติ (60fps GPU-Safe: ไร้ `backdrop-filter: blur` และไร้แอนิเมชัน `infinite`)
  3. **Chrome Extension MV3 Live Chat Bridge + Cross-Profile Local Relay (`chrome-extension-chat-bridge/* v1.2.0`, `youtube-meta-reader.js`, `relay-server.mjs`, `start-chat-bridge-relay.bat`, `src/utils/chatBridgeUtils.js`, `src/App.vue`, `src/stores/system.js`, `src/stores/nickname.js`)**: อ่านแชทสดจาก YouTube Live Chat และ YouTube Studio (`youtube-main-hook.js` ดึง `UC...` Channel ID + `timestampUsec` ด้วย `subtree: false` พร้อม retry & auto-reattach, `youtube-chat-reader.js` ดึง `@handle`/ข้อความ/อีโมจิ/ป้ายแอดมิน พร้อม Zero-DOM mutation ในโหมด `Auto`/`พัก`, Idle Gate, และ **Video ID Lock (`isStreamMismatched`)**), อ่าน **ชื่อไลฟ์จริง + จำนวนคนดูพร้อมกัน (`youtube-meta-reader.js`, 10s poll ไร้ MutationObserver ผ่าน `POST /meta`)** ซิงค์ลง `system/activeVideoTitle`, `system/viewerStats`, `history/{vid}/peakViewers` เฉพาะตอนที่ YouTube API หลักไม่ได้เชื่อมต่อ (คง YouTube API เป็นระบบหลัก 100%), ปิดการทำงานบนหน้าย่อย (`/shipping/`, `/photos/` ฯลฯ), ส่งแบบ **Atomic Ordered Batch (`YT_CHAT_BATCH` / `POST /chat-batch`)** 100% FIFO และเพิ่ม `@handle` reverse-lookup แบบ case-insensitive ใน `nicknameStore`
- **ผลตรวจ Automated**: `node --check` ผ่านทั้ง 7 ไฟล์ Extension/Relay, `npm test` **✓ 66/66 Test Files / 1,305/1,305 Tests ผ่าน** (รวม `chatBridgeE2E.test.js`, `chatBridgeAndAutocomplete.test.js` 12/12, และ `gpuCompositingGuards.test.js` 4/4), `npm run build` **✓ ผ่าน**
