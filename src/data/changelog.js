/**
 * Changelog Data — Manowzab Command Center
 *
 * รูปแบบมาตรฐานตาม Keep a Changelog (https://keepachangelog.com/)
 * หมวดหมู่:
 *   added    — ✨ ฟีเจอร์ใหม่
 *   fixed    — 🐛 แก้ไขบั๊ก
 *   improved — ⚡ ปรับปรุงของเดิม
 *   removed  — 🗑️ ถอดฟีเจอร์ออก
 *
 * เรียงลำดับ: ใหม่ → เก่า
 *
 * 📌 กฎการดูแลรักษา (Pruning Policy):
 *   - เก็บเฉพาะเวอร์ชันล่าสุดประมาณ 15–20 เวอร์ชันเท่านั้น
 *   - ทุกครั้งที่มีเวอร์ชันใหม่ ให้ตรวจสอบและนำเวอร์ชันเก่าออก เพื่อไม่ให้ไฟล์และ Bundle ใหญ่เกินไป
 */

export const changelog = [
  {
    version: '26.12.15',
    date: '2026-12-30',
    changes: {
      improved: [
        'ปรับระบบเชื่อมต่อ **YouTube Data API v3** ให้ใช้ **1 โปรเจกต์หลักเดียว (`MyChatApp`)** ตามกฎ YouTube API Services Policy (เลิกวนคีย์ข้ามหลายโปรเจกต์) พร้อมปรับจูนระยะดึงแชทสดอัตโนมัติใน `YouTubeLiveChat.js` + `constants.js` เป็นขั้นต่ำ **6 วินาที** (และผ่อนเป็น **8 วินาที** เมื่อแชทเงียบติดกัน 2 รอบ กลับมา 6 วินาทีทันทีที่มีแชทใหม่) เพื่อให้ไลฟ์ 2 ชั่วโมงใช้เพียง ~4,800–6,000 units อยู่ในโควตาฟรี 10,000 units/วัน สบายๆ (ผ่านครบ **62 ไฟล์ / 1,273 tests**)',
      ],
    },
  },
  {
    version: '26.12.14',
    date: '2026-12-27',
    changes: {
      improved: [
        'เสริมเกราะ **Zero Dropped Live Chat** (`src/composables/useChatProcessor.js`) — บังคับ `await` หน้า `sendMessageToFirebase()` ครบทุกเส้นทางแชทแอดมิน (`admin-ban`, `admin-unban`, `admin-stopword`, `admin-yesterday-note`, `admin-note`) เพื่อให้ระบบ Retry ลองส่งซ้ำอัตโนมัติหากเน็ตสะดุด พร้อมเพิ่ม Unit Test คุมครบทุกประเภทข้อความ (**62 ไฟล์ / 1,272 tests**)',
      ],
    },
  },
  {
    version: '26.12.13',
    date: '2026-12-27',
    changes: {
      fixed: [
        'แก้บั๊ก **คำสั่งแอดมินแจ้งส่งของแทนลูกค้า (เช่น `"สมฤทธิ์ ส่งเลย"`) หายจากช่องแชทสดและไม่ตั้งรอบส่ง** (`src/composables/useChatProcessor.js`) — รวมคีย์ `UC...` และ `@handle` ของลูกค้ารายเดียวกันใน `nameToUidMap` ไม่ให้ตีเป็นชื่อซ้ำ (`null`), และแม้เจอชื่อซ้ำ 2 บัญชีจริงก็ข้ามเฉพาะการตั้งวันส่งอัตโนมัติโดย **ไม่กลืนข้อความแชทสด** (ผ่านครบ **62 ไฟล์ / 1,271 tests**)',
      ],
    },
  },
  {
    version: '26.12.12',
    date: '2026-12-25',
    changes: {
      fixed: [
        'แก้การ์ด **Smart Answer ค้นจากลักษณะเสื้อ** (`smartAnswerUtils.js`) เมื่อเจ้าของสินค้าเป็น **ลูกค้าคนเดียวกันกับคนในแชท/โน้ต** (เช่น `มะระ`) ให้แสดง **`✅ มะระได้แล้ว`** และป้ายสีเขียวแทน `❌` สีแดง (ยังคงแสดง `❌` เฉพาะตอนเป็นคนอื่นจอง — ผ่านครบ **62 ไฟล์ / 1,269 tests**)',
      ],
    },
  },
  {
    version: '26.12.11',
    date: '2026-12-25',
    changes: {
      improved: [
        'ตั้งชื่อไฟล์ดาวน์โหลดรูปสินค้า `.jpg` เป็นรูปแบบ **`manowzab_<วันที่ พ.ศ.>_<รหัส>.jpg`** (เช่น `manowzab_24-12-69_22.jpg`) โดยดึงวันที่ตรงตามรอบไลฟ์นั้นอัตโนมัติครบทุกจุด (`productImageUtils.js`, `ProductPhotoGallery.vue`, `ProductPhotoToast.vue`, `ProductPhotoViewer.vue`, `StockGrid.vue`, `HistoryModal.vue` — ผ่านครบ **62 ไฟล์ / 1,268 tests**)',
      ],
    },
  },
  {
    version: '26.12.10',
    date: '2026-12-25',
    changes: {
      improved: [
        'อัปเกรดปุ่ม **บันทึก** รูปสินค้าให้ดาวน์โหลดเป็นไฟล์ **`.jpg`** ทันที (แปลง WebP ➔ JPEG อัตโนมัติด้วย `downloadProductImageAsJpg` ไม่เปิดแท็บใหม่และไม่ติดนามสกุล `.webp`) ครบทุกหน้าจอทั้งแกลเลอรี `/photos/`, ป๊อปอัปรูปสด, และหน้าดูรายละเอียด/ประวัติย้อนหลัง (`productImageUtils.js`, `ProductPhotoGallery.vue`, `ProductPhotoToast.vue`, `ProductPhotoViewer.vue`)',
        'แยกสีและจัดกลุ่ม **แท็กสี/ลาย/ทรง/เนื้อผ้า** ในหน้าแกลเลอรีรูปสินค้า (`/photos/`) ด้วย `getVisualTagMeta()` (`visualTagSearchUtils.js`) — แท็กสีมีจุดสีจริงตรงตามสีเสื้อ (14 สี) และจัดกลุ่มเรียง `สี ➔ ลาย ➔ ทรง ➔ เนื้อผ้า` แยกโทนสีชัดเจน (Rose/Fuchsia/Violet/Cyan/Teal/Indigo/Amber) อ่านและกรองได้ทันที',
        'ปรับจูน **Manowzab Live Price AI (`v1.7.1`)** (`smart_frame_selector.py`) จากฟีดแบ็กไลฟ์จริง 24 ธ.ค. — เพิ่ม **Stage-B Occlusion Neighbor Rescue** กู้เฟรมนิ่ง `±1 วิ` ข้างเคียงเมื่อตัวเต็งโดนคนเดินเฉียด, เพิ่มเกราะ **Cross-Item Revisit Guard + Usable Pass-1 Protection** กันเสื้อคนละตัวช่วงวนทวน (`#10/#24`) ไม่ให้ทับรูปเดิมที่คมชัดอยู่แล้ว, และปรับเพดานความคม `sharpness_score` (`lap=48`) ให้เสื้อชูมือเปล่า (`#27`) เลือกเฟรมกลางคมชัดไร้แขนบัง (ผ่านครบ AI `179/179` tests + Web `62 ไฟล์ / 1,268 tests`)',
      ],
    },
  },
  {
    version: '26.12.9',
    date: '2026-12-25',
    changes: {
      added: [
        'อัปเกรด **Manowzab Live Price AI (`v1.7.0`) Zero-Shot Visual Attribute Auto-Tagging** (`garment_reid.py`, `src/data/fashion_tag_bank.npz` 59.5 KB / 42 แท็กไทย สี/ลาย/ทรง/เนื้อผ้า) — ใช้เวกเตอร์ 768 มิติของ `Marqo-FashionSigLIP` ที่มีอยู่แล้วเดาแท็กเสื้อผ้าอัตโนมัติใน `0.05 ms/ตัว` (แม่น 9/9 บนเสื้อจริง 24 ธ.ค.) และซิงค์เงียบลง `stock/{videoId}/{item}/visualTags` โดยไม่โหลดโมเดลเพิ่ม',
        'เพิ่ม **Smart Answer หมวด 6 ค้นเสื้อจากคำอธิบายลูกค้า/แอดมิน (`visual-search`)** (`visualTagSearchUtils.js`, `smartAnswerUtils.js`) — แชทถามโดยไม่ใส่รหัส เช่น `"ตัวฉลุดำอก44ยังอยู่ไหมค่ะ"` หรือ `"มะระ เอาสีแดง 20บาท"` เด้งการ์ดแนะนำตัวที่ตรงที่สุดพร้อมสถานะ `ว่าง/จองแล้ว` และปุ่มกดกระโดดไปดูการ์ดทันทีแบบ Display-Only (ปลอดภัย ไม่จองแทนอัตโนมัติ)',
        'อัปเกรดหน้า **แกลเลอรีรูปสินค้า (`/photos/`)** (`ProductPhotoGallery.vue`, `productImageUtils.js`) — เพิ่มปุ่มกรอง **`✨ ว่าง`**, แถบกรองแท็กสี/ลายอัตโนมัติจากไลฟ์นั้น, ชิปแท็กบนการ์ดรูป, ค้นหาหลายคำผสมไทย (เช่น `"ฉลุ ดำ"`, `"ว่าง ลายดอก แดง"`), และคง `visualTags` ไว้ไม่หายเมื่อลูกค้ายกเลิกออเดอร์ (ผ่านครบ AI `177/177` tests + Web `62 ไฟล์ / 1,266 tests`)',
      ],
    },
  },
  {
    version: '26.12.8',
    date: '2026-12-25',
    changes: {
      improved: [
        'อัปเกรด **Manowzab Live Price AI (`v1.6.9`)** สลับโมเดลจำหน้าตาเสื้อผ้าเป็น **`Marqo-FashionSigLIP INT8 ONNX`** (768 มิติ, เทรนเพื่อแฟชั่น 1M+ ชุด — ผลเทส 50 ตัวจริง **Top-1 50/50 (100%)**, **AUC `0.9999`**, ช่องว่างแยกเสื้อเหมือน/ต่าง `0.600`, และ 44 คู่รูปจริงรอบแรก-รอบทวนไม่หลุดแม้แต่คู่เดียว) พร้อม auto-fallback กลับ DINOv2/HSV อัตโนมัติ',
        'ปลดล็อกรองรับ **ไลฟ์สดและย้อนหลัง 1080p แนวตั้ง (`1080×1920`)** เต็มระบบ (`video_frame_buffer.py`, `smart_frame_selector.py`) — ย่อเฉพาะตอนคำนวณคะแนนที่ `720px` เพื่อคงเกณฑ์ราวว่าง/ความคม/YOLO แม่น 100% และครอปการ์ด `600×800` จากต้นฉบับ 1080p คมชัดขึ้น + คัดเฟรมเร็วขึ้น **25%** (ผ่านครบ AI `176/176` tests + รีเพลย์ E2E ไลฟ์ 24 ธ.ค. จริง `50/50` 0 รายการผี + Web `61 ไฟล์ / 1,260 tests`)',
      ],
    },
  },
  {
    version: '26.12.7',
    date: '2026-12-25',
    changes: {
      added: [
        'อัปเกรด **Manowzab Live Price AI (`v1.6.8`) ระบบทวนสินค้าอัจฉริยะ 4 เสาหลัก (Recap Reconciliation + DINOv2-Small INT8 ONNX Garment Re-ID)** — ซิงค์รายการที่ลูกค้าจองแล้วจาก Firebase แบบ Real-Time เพื่อล็อกราคา/สเปก/รูปของตัวที่จองแล้วและข้ามตัวจองไปหาตัวว่างถัดไปอัตโนมัติ, ตรวจสอบราคา-ไซส์เทียบระหว่างรอบแรกกับรอบทวนด้วย **Multi-Pass Evidence Scoring + Voting** (แยกลดราคาจริงออกจากซับเพี้ยน และซ่อมสเปกรอบแรกที่ความมั่นใจต่ำด้วยรอบทวนที่ชัดกว่า), เพิ่ม **Cross-Modal Visual Gate** ใช้ภาพช่วยเช็กซับก่อนแก้ราคา/ไซส์, และเสริม **DINOv2-Small INT8 ONNX** (`garment_reid.py`, 24.4 MB, crash-isolated) แยกเสื้อตัวเดียวกันที่แขวนเอียงออกจากเสื้อคนละตัวได้แม่นยำกว่าเดิมมาก (ผ่านครบ AI `175/175` tests + Web `61 ไฟล์ / 1,260 tests`)',
      ],
    },
  },
  {
    version: '26.12.6',
    date: '2026-12-25',
    changes: {
      fixed: [
        'แก้บั๊ก **Manowzab Live Price AI (`v1.6.7`) สร้างรายการผีทะลุถึง `#70` ระหว่างวนรีแคปของเดิม** (จากไลฟ์ 24 ธ.ค. ที่ขายจริง 50 ตัวแต่เกิดลูกโซ่ `#56 → #70 → #66` จนแคปรูปเกินและขยายกระดานเป็น 70 ช่อง) — ขยาย `_merge_cued_spaced_code` แปลง `"รายการที่ 5 6 4 8 5 10 ยาว 28"` เป็น `#5 (อก 48-50 ยาว 28)` แทน `#56`, ห้ามเชื่อมข้ามท่อน `"รายการที่ 7"` + `"0 บาท"` และขยาย guard `"รายการที่ <ราคา> บาท"` ตรวจทั้ง `norm_text`/`norm_combined` (กัน `#70`), เพิ่ม `_merge_stuttered_spaced_code_price` แปลง `"4 6 6 60"` เป็น `46 60` (กัน `#66`), เพิ่มเกราะ `is_in_recap_phase` บล็อกกระโดดเกิน `max_item_seen + 3` ช่วงวนรีแคป, พร้อมอุดเคสโบนัส 18/23 ธ.ค. (`"รอบ + 54 ค่ะ"` → `รอบอก 54`, `"55 บาท f"` ไม่เปิด `#55`) — รีเพลย์จริง 18/23/24 ธ.ค. ครบ **50/50** ทุกรอบ 0 รายการผี (AI `167/167` tests + Web `61 ไฟล์ / 1,260 tests`)',
      ],
    },
  },
  {
    version: '26.12.5',
    date: '2026-12-24',
    changes: {
      added: [
        'เพิ่มความสามารถ **ลบชื่อเล่นที่ตั้งผิด** ในหน้าแก้ไขข้อมูลลูกค้า (`CustomerQuickEditModal.vue`, `chat.js`) — กดปุ่ม **`🗑️ ลบชื่อเล่น`** หรือลบช่องชื่อเล่นให้ว่างแล้วกดบันทึก ระบบจะลบชื่อเล่นใน Firebase (`nicknames/`), อัปเดตแถวแชทใน `chats/{videoId}` + รายการสินค้า/คิว + หน้าจัดส่งกลับเป็นชื่อจริง YouTube ทันทีโดยไม่สร้างรายการว่างในสมุดที่อยู่ (ผ่านครบ **61 ไฟล์ / 1,260 tests**)',
      ],
    },
  },
  {
    version: '26.12.4',
    date: '2026-12-24',
    changes: {
      fixed: [
        'แก้บั๊ก **จับชื่อเล่นลูกค้าปลอมอัตโนมัติ** จากข้อความแชทสด (เช่น `"ติดตามแล้วค่ะ"` → `"ติดตามแล้ว"`, `"งาม"`, `"คนงาม"`, `"เลอออค่าาา"`, `"เลอเริ่ด"`, `"ใหญ่ไปจ้า"`, `"ยาวไปจ้า"`) โดยเพิ่มเกราะเชิงโครงสร้างภาษาไทย `SELF_NAME_STRUCTURAL_BLOCK_REGEX` (กันคำลงท้าย `แล้ว`, คำคุณศัพท์ไซส์+`ไป`, ลากเสียงซ้ำ `>= 3` ตัว) และกลุ่มคำติดตาม/ชม/บอกลา โดยยังคงจับชื่อจริงครบ 100% (`chatParserUtils.js`)',
        'แก้คำพิมพ์ผิดยกเลิก `"ยกเลิ17"` (ตกตัว `ก`) ที่เดิมเผลอตีความเป็นจอง `#17` ซ้ำ ให้ยกเลิกรหัสถูกต้อง (`CANCEL_ITEM`), และแยกคำถามส่งของลงท้าย `"ยังคะ"` (`"น้องนาวส่งเสื้อให้พี่ยังคะ"`) เป็น `QUESTION` (`shipping-inquiry`) ไม่ให้เผลอติดสถานะส่งของ (`chatParserUtils.js`)',
      ],
      improved: [
        'รองรับโน้ตแอดมินพร้อมคำลงท้ายสุภาพ (`"วาสนา แก้วใหญ่ รับค่ะ"`) ใน `ADMIN_SHORT_NOTE_REGEX` และเพิ่มเคสทดสอบย้อนหลังไลฟ์ 22–23 ธ.ค. ครบ **61 ไฟล์ / 1,259 tests**',
      ],
    },
  },
  {
    version: '26.12.3',
    date: '2026-12-23',
    changes: {
      improved: [
        'ขยายและเพิ่มคอนทราสต์ **QR Code แอดไลน์บนหน้าแบนเนอร์ไลฟ์สด (`/banner/`)** ให้สแกนผ่านสตรีม YouTube Live บนมือถือได้ง่ายขึ้นโดยยังคงดีไซน์สติกเกอร์สวยเข้าชุด — ขยายจาก `132×132` เป็นป้ายสติกเกอร์ขอบมิ้นต์+ขาว `210×210` (ตัว QR `196×196` ใหญ่ขึ้น `2.2 เท่า`), ปรับสีจุด QR เป็นเขียวมรกตเข้ม `#0A381B` บนพื้นขาวบริสุทธิ์สู้การบีบอัดภาพไลฟ์สด (`H.264 4:2:0`), และจัดสมดุลข้อความ `@ManowZab` ให้อยู่กึ่งกลางพอดี (`banner/index.html`, `src/assets/banner.css`, `src/banner-main.js`, `src/assets/line-qr-manowzab.png`)',
      ],
    },
  },
  {
    version: '26.12.2',
    date: '2026-12-23',
    changes: {
      fixed: [
        'แก้เบอร์โทร `095-155-5706` บนหน้าแบนเนอร์ไลฟ์สด (`/banner/`) ที่ถูก iOS / แอปไลฟ์สดบน iPhone แปลงเป็นลิงก์สีน้ำเงินมีเส้นใต้ — เพิ่ม `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">`, กฎ CSS ล้างสี/เส้นใต้ `a[href^="tel"]`/`a[x-apple-data-detectors]` และแยก `<span>` ภายใน `#banner-phone` กัน `WKWebView` ครบ 3 ชั้น (`banner/index.html`, `src/assets/banner.css`, `src/banner-main.js`)',
      ],
    },
  },
  {
    version: '26.12.1',
    date: '2026-12-23',
    changes: {
      improved: [
        'จัดระเบียบโครงสร้างโค้ด **เฟส 2–4** แยกไฟล์ใหญ่ให้ดูแลง่ายและทดสอบได้ครบทุกส่วนโดยคงการทำงานเดิม 100%:',
        'แยกตัวสร้าง HTML/CSS สลิปพิมพ์ความร้อนจาก `ShippingLabelModal.vue` (`3,371` → `3,035` บรรทัด) ออกเป็นฟังก์ชันกลาง `src/utils/labelHtmlBuilder.js` (คงฟอนต์ `Sarabun`/`Kanit`, `escapeHtml`, พื้นที่พิเศษ พร้อม Unit Test ใหม่)',
        'แยกองค์ประกอบหน้าประวัติใน `HistoryModal.vue` (`5,161` → `3,939` บรรทัด) ออกเป็น `HistorySessionSidebar.vue`, `HistoryListTab.vue` และ `HistoryChatTab.vue`',
        'แยกตัวช่วยแถวแชทและแถวข้อความใน `ChatPanel.vue` (`3,564` → `2,299` บรรทัด) ออกเป็น `src/utils/chatRowUtils.js` และ `src/components/chat/ChatMessageRow.vue` โดยคง `v-memo` 13 keys, `#chat-viewport`, การเลื่อนแชท, Admin Proxy Guard และความลื่น 60fps GPU-Safe ครบ 100%',
      ],
    },
  },
  {
    version: '26.12.0',
    date: '2026-12-22',
    changes: {
      improved: [
        'เปลี่ยนระบบเลขเวอร์ชันเป็น **CalVer สไตล์ปี-เดือน (`YY.M.PATCH`)** แบบ iOS (`26.12.0` = ปี 2026 เดือน 12 ครั้งที่ 0, ขึ้นปีใหม่เป็น `27.1.0`) เพื่อดูความสดใหม่ของแต่ละเครื่องได้ทันที โดยยังคงรองรับการเทียบเวอร์ชันและแจ้งอัปเดต PWA อัตโนมัติจาก `v5.20.4` เดิมได้ครบ 100% (`package.json`, `package-lock.json`, `pwaUpdate.test.js`)',
      ],
    },
  },
  {
    version: '5.20.4',
    date: '2026-12-22',
    changes: {
      improved: [
        'ประหยัดโควต้าฟรีทุกส่วน: **LINE OA Worker** จำกัดการยิง Cron เช็ก YouTube นอกเวลาไลฟ์ (01:00–16:59 น.) เหลือทุก 30 นาที (ช่วง 17:00–01:00 น. หรือตอนกำลังไลฟ์ยังเช็กทุก 3 นาทีเหมือนเดิม) ลดการใช้ YouTube API และ Cloudflare KV ลง ~60%',
        'ประหยัด **Firebase Bandwidth (10 GB/เดือน)** (`src/utils/historyCleanup.js`, `src/composables/useAutoCleanup.js`, `src/config/constants.js`) — ล้างเฉพาะแชทเก่า (`chats/`, `voice_chats/`) ที่เกิน **45 วัน** อัตโนมัติ (ยังคงยอดขาย สต็อก และประวัติไว้ครบ 90 วัน และไม่แตะออเดอร์ค้างส่ง)',
        'ลดความถี่ดึงยอดผู้ติดตาม (`SUBSCRIBER_POLL_INTERVAL_MS`) จาก 45 วินาทีเป็น **120 วินาที** ลดการเรียก YouTube Data API ลงกว่าครึ่งระหว่างไลฟ์',
      ],
    },
  },
  {
    version: '5.20.3',
    date: '2026-12-22',
    changes: {
      fixed: [
        'แก้บั๊ก **จำนวนคนดูไลฟ์สดไม่แสดง / ขึ้น 0** (`src/utils/viewerStatsUtils.js`, `src/composables/useYouTube.js`, `src/stores/system.js`, `src/App.vue`) — แก้ race condition ตอนกด CONNECT, ซิงค์ยอดคนดูสด/คนดูสูงสุด (`peakViewers`)/ยอดดูรวม (`viewCount`) ขึ้น Firebase `system/viewerStats` และ `history/{videoId}` ทุกเครื่อง และดึงยอดดูรวมจาก YouTube API อัตโนมัติสำหรับไลฟ์ล่าสุดที่จบแล้ว',
        'แก้บั๊ก **จำนวนรายการสินค้าเด้งเป็น 70 เอง** (`src/stores/stock.js`, `src/composables/useChatProcessor.js`, `src/composables/useHistory.js`, `HistoryModal.vue`, `LiveSummaryModal.vue` และฝั่ง `live-product-capture-ai/src/services/session_resolver.py`) — แยกการขยายสต็อกอัตโนมัติ (`updateDefault: false`) ไม่ให้เขียนทับค่าเริ่มต้น, ไม่ทับ `lastStockSize` เมื่อเปิดดูไลฟ์เก่า และให้ระบบจำค่าเดิมที่แม่ค้าใส่ไว้ทุกครั้ง',
      ],
      improved: [
        'ปรับดีไซน์ **ป้ายจำนวนคนดูไลฟ์สด** (`Header.vue`, `style.css`) เป็นทรงแคปซูล (`pill`) เข้าชุดกับแถบสถานะ แยกสีชัดเจนระหว่างโหมดไลฟ์สด (เขียวมรกต + ยอดสูงสุดสีทอง), โหมดไลฟ์จบแล้ว/ย้อนหลัง (ฟ้า-คราม แสดงสูงสุดและยอดดูรวม), และโหมดรอเชื่อมต่อ (`—`) โดยคงความลื่น 60fps ไร้ `infinite` animation / ไร้ `blur`',
      ],
    },
  },
  {
    version: '5.20.2',
    date: '2026-12-22',
    changes: {
      added: [
        'เพิ่มป้าย **`VIP`** สีเข้าชุดตามระดับ (Lv.4 Gold VIP สีทอง, Lv.5 Royal VIP สีน้ำเงินไพลิน, Lv.6 Diamond VIP สีม่วง-ฟ้าคริสตัล) คู่กับเหรียญ 3D ใน `CustomerTierBadge.vue` แสดงอัตโนมัติบนหน้าแชทสด, แชทย้อนหลัง, รายการจัดส่ง, สมุดที่อยู่, Dashboard, สรุปท้ายไลฟ์ และ Modal แก้คิว (ซ่อนเฉพาะการ์ดสต็อกช่องเล็ก `size="sm"` เพื่อไม่ให้เบียดชื่อ และคงความลื่น GPU 60fps ไร้ `infinite` animation / ไร้ `blur`)',
      ],
    },
  },
  {
    version: '5.20.1',
    date: '2026-12-22',
    changes: {
      fixed: [
        'แก้บั๊ก **แถบแจ้งเตือนอัปเดต PWA ต้องกด "อัปเดตเลย" ซ้ำ 2 รอบ** (`src/composables/useAppUpdate.js`) — ขยายเวลาคอยเมื่อ Service Worker ใหม่กำลังติดตั้ง (`UPDATE_INSTALLING_FALLBACK_MS = 12000ms`) เพื่อไม่ให้รีโหลดตัดกลางคัน และถอด Service Worker เก่า (`unregisterStaleServiceWorkers`) พร้อมล้างแคชเมื่อ `version.json` อัปเดตเร็วกว่า `sw.js` ทำให้กดอัปเดตครั้งเดียวได้เวอร์ชันใหม่ทันที 100% (ผ่านครบ 12/12 tests)',
      ],
    },
  },
  {
    version: '5.20.0',
    date: '2026-12-22',
    changes: {
      added: [
        'สร้างระบบ **LINE OA Auto-Reply, Rich Menu และรับเอฟจาก LINE เข้าแชทสด YouTube อัตโนมัติ** บน **Cloudflare Workers + Cloudflare KV** (`line-oa-worker/`) — ใช้ Reply Token ฟรี 100%, ซิงค์ไลฟ์สด/ย้อนหลัง `@Manowzab` อัตโนมัติผ่าน YouTube Data API v3 พร้อมโหมดประหยัด KV Writes, แยกลูกค้าใหม่/ลูกค้าเก่าด้วย `follow` event, หน้า `/admin` บนมือถือพร้อมอัปโหลดรูปปกงดไลฟ์จากเครื่อง, และระบบจับคู่ชื่อลูกค้า LINE พร้อม Autocomplete 340 รายชื่อจาก Firebase',
      ],
      improved: [
        'อัปเกรดหน้าแก้ไขที่อยู่เมื่อคลิกชื่อลูกค้าจากแชท (`CustomerQuickEditModal.vue`) ให้เปิดหน้าต่างจัดการที่อยู่ **`CustomerAddressModal`** ตัวเดียวกับหน้ารายการจัดส่ง — รองรับ **วางข้อความที่อยู่ด่วน (แยกข้อมูลอัตโนมัติ)**, จัดการหลายที่อยู่, รูปแบบการชำระเงิน/ช่องทางติดต่อ, และค่าส่งพื้นที่พิเศษ',
        'รวมศูนย์ฟังก์ชันกลางแก้คิว (`buildEditableQueue`, `createManualQueueEntry`, `reorderQueueList`, `normalizeEditedQueue` ใน `src/utils/itemEdit.js`) และคำนวณยอดขาย (`stockTotals.js`) ระหว่าง `StockGrid.vue` กับ `HistoryModal.vue` ให้ใช้กฎเดียวกัน 100% พร้อมอัปเกรด **GitHub Actions CI** (`.github/workflows/verify.yml`) ให้รันตรวจสอบทุกครั้งที่ push ขึ้น `main` รวมทั้ง `line-oa-worker` (ผ่านครบ 58 ไฟล์ / 1,239 tests)',
      ],
    },
  },
  {
    version: '5.19.0',
    date: '2026-12-21',
    changes: {
      added: [
        'อัปเกรดเป็น **เหรียญระดับลูกค้า 3D 6 ขั้นจาก Nano Banana** (`src/assets/tiers/tier-*.webp` โปร่งใส RGBA ขนาดเบา ~4–5 KB/รูป + `CustomerTierBadge.vue` + `customerTierUtils.js`) สื่อลำดับขั้นชัดเจนในเสี้ยววินาที: **Lv.1 ลูกค้าใหม่ (หน่ออ่อนเขียว `฿0`) ➔ Lv.2 Bronze (โล่ทองแดง `฿1–฿999`) ➔ Lv.3 Silver (โล่ปีกเงิน `฿1,000–฿2,999`) ➔ Lv.4 Gold VIP (ตราทองคำ `฿3,000–฿9,999`) ➔ Lv.5 Royal VIP (มงกุฎไพลิน `฿10,000–฿19,999`) ➔ Lv.6 Diamond VIP (เพชรคริสตัล `฿20,000+`)** พร้อมปรับสีป้ายยอดซื้อให้เข้าชุดทุกขั้นและรองรับ Auto-Sync ยอดซื้อจริงแบบ Real-Time จาก SalesPilot `v1.5.15`',
      ],
      improved: [
        'ปรับหัวการ์ดแชทสดและแชทย้อนหลัง (`ChatPanel.vue`, `HistoryModal.vue`) เป็น **เลย์เอาต์ 2 แถวคลีนๆ** — แถวบนแสดงเหรียญ+ชื่อลูกค้าเต็มๆ ไร้จุดกลม `●` และจัดเวลา+ปุ่มกรองชิดขวา ส่วนแถวล่างแสดงป้ายสถานะ `[฿...] [📍] [OA/Line] [โอน/COD]` เพื่อไม่ให้ชื่อลูกค้าโดนตัดเหลือ 3–4 ตัวอักษร',
      ],
      fixed: [
        'แก้ข้อความ **แอดมินเอฟแทนลูกค้า (`ชื่อลูกค้า (โดย แอดมิน)`)** ใน `ChatPanel.vue` และ `HistoryModal.vue` ให้แสดงเหรียญระดับของลูกค้าเป้าหมายด้านหน้าชื่อเหมือนลูกค้าปกติ โดยยังคงข้ามข้อความแอดมินปกติ (ผ่านครบ 57 ไฟล์ / 1,233 tests)',
      ],
    },
  },
];
