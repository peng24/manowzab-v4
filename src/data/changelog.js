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
    version: '5.9.8',
    date: '2026-11-30',
    changes: {
      improved: [
        'อัปเดต **Regex แชทสดจอง/ส่งของ/ถามคำถาม/จำชื่อลูกค้า** จากไฟล์แชทเมื่อวาน (`chat_log__rRO4IY6D5Q.csv`, 45 แถว) โดยคงของเดิมไว้ครบถ้วน (`chatParserUtils.js`, `useChatProcessor.js`, `smartAnswerUtils.js`) — รองรับคำสั่งส่งพิมพ์ผิด `สง่เเลยคะ` (`ส(?:่ง|ง่)เ+ลย`) และ `ส่งคะ`/`ส่งนะคะ` ให้จัดรอบส่งอัตโนมัติได้ครบ, รองรับการจอง `39ด้วยนะ`/`39ด้วย`/`12นะ`, รองรับคำถามพิมพ์ผิด `อะไหร`/`ไฃร้` (`"สีม่วงเบอร์อะไหรค่ะเอาค่ะ"`), และให้ Smart Answer ดึงรหัสจาก `"50นาวพุงได้ไหมคะ"` อัตโนมัติ',
      ],
      fixed: [
        'บล็อกคำพิมพ์ผิด `"ใด้จ้า"` และ `"สง่เเลยคะ"` ไม่ให้ระบบ auto-learn จำผิดเป็นชื่อลูกค้าใน `nicknames/` พร้อมชุดทดสอบป้องกันซ้ำ 990 เทสต์ (42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.7',
    date: '2026-11-30',
    changes: {
      improved: [
        'ปรับระบบ **ตรวจจับจบไลฟ์ให้เร็วขึ้นและสม่ำเสมอขึ้น** (`YouTubeLiveChat.js`, `useYouTube.js`) — เมื่อระบบดึงแชทพบสัญญาณ `data.offlineAt` (หลังประมวลผลแชทชุดสุดท้าย) หรือ `403 liveChatEnded` / `404 liveChatNotFound` จะไม่หมุน API Key เสียโควตาและสั่งเช็กสถานะไลฟ์จบทันที (`triggerFastStreamEndCheck` สูงสุด 3 รอบห่าง 5 วินาที) แทนการรอครบ 60 วินาที ลดเวลารอก่อนอ่านสรุปหลังจบไลฟ์เหลือประมาณ 15–25 วินาทีโดยไม่เพิ่ม Quota ระหว่างไลฟ์ (988 เทสต์ / 42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.6',
    date: '2026-11-29',
    changes: {
      fixed: [
        'แก้บั๊ก **อ่านสรุปท้ายไลฟ์ซ้ำ 2 รอบ** (`useYouTube.js`, `Header.vue`, `deliverySync.js`) — ถอดตัวตั้งเวลาซ้ำใน `useYouTube.js` เหลือจุดทริกเกอร์เดียวผ่าน `Header.vue` ที่ฟัง `system/isLiveFinished`, และเปลี่ยนตัวกันซ้ำจาก 15 วินาทีใน RAM เป็นแบบ **ครั้งเดียวต่อ 1 ไลฟ์ (`_announcedVideoIds` + `localStorage` + `_isAnnouncingShipping` lock)** ป้องกันการอ่านซ้ำแม้เกิน 15 วินาที รีเฟรชหน้า หรือเปิดหลายแท็บ โดยไม่นับสิทธิ์ขณะปิดเสียงและยังคงกดฟังซ้ำเองจากหน้าต่างสรุปไลฟ์ได้ปกติ (985 เทสต์ / 42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.5',
    date: '2026-11-28',
    changes: {
      added: [
        'เพิ่มระบบ **อ่านสรุปยอดขายรวมท้ายไลฟ์เป็นบาทต่อจากรายชื่อผู้ให้จัดส่ง** (`deliverySync.js`) — เมื่อไลฟ์จบ (`announceShippingCustomers`) ระบบจะดึงยอดขายรวมล่าสุดจาก `stock/{videoId}` (นับเฉพาะสินค้าที่มีเจ้าของและราคา `> 0` รองรับ Firebase sparse array + fallback จาก `history/{videoId}`) แปลงเป็นคำอ่านจำนวนนับภาษาไทยผ่าน `numberToThaiWords` แบบไร้จุลภาค และอ่านสรุปต่อจากรายชื่อจัดส่งทันที (รวมถึงกรณีรอบนั้นไม่มีผู้แจ้งจัดส่งแต่ไลฟ์มียอดขาย)',
      ],
      improved: [
        'อัปเดตหน้าต่าง **สรุปผลการขายประจำไลฟ์ (`LiveSummaryModal.vue`)** ให้แสดงยอดขายรวม (`฿... บาท` พร้อมสัดส่วนชิ้นที่ระบุราคา), เพิ่มยอดขายรวมในข้อความคัดลอก (`copySummaryText`), และปรับปุ่มอ่านเสียงเป็น **อ่านรายชื่อจัดส่ง + สรุปยอด** พร้อมชุดทดสอบครบ 983 เทสต์ (42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.4',
    date: '2026-11-28',
    changes: {
      fixed: [
        'แก้ระบบ **ซิงค์ช่องเปลี่ยนจำนวนรายการสินค้าทุกเครื่อง 100%** (`stock.js`, `App.vue`, `StockGrid.vue`, `HistoryModal.vue`) — เพิ่มการบันทึกทันทีเมื่อกด `Enter` / `blur` / `change`, ซิงค์ค่ากลาง `settings/defaultStockSize` ควบคู่ `settings/{videoId}/stockSize` แบบ Atomic เพื่อให้ทุกเครื่องตรงกันแม้เปลี่ยนก่อนต่อไลฟ์หรือเปิดไลฟ์ใหม่, รอ `await` ยืนยันผลจริงก่อนขึ้นแจ้งเตือน และคืนค่าเดิมอัตโนมัติเมื่อกรอกไม่ถูกต้องหรือเน็ตหลุด (เพิ่มเทสต์ซิงค์ข้ามเครื่องครบ 978 เทสต์)',
      ],
      improved: [
        'ปรับป้าย **ยอดขายรวม** (`ยอด: ฿...`) ในหน้าหลักและหน้าประวัติ (`StockGrid.vue`, `HistoryModal.vue`) ให้เป็นสีทองสดชัดเจน (`#fbbf24` / `#fde047`) และถอดกรอบ/พื้นหลังออกทั้งหมดให้ดูโปร่งสบายตา',
      ],
    },
  },
  {
    version: '5.9.3',
    date: '2026-11-28',
    changes: {
      fixed: [
        'เพิ่ม **เกราะป้องกันบัญชีแอดมิน (Admin Identity Guard — Layer 6)** ใน `useChatProcessor.js`, `ChatPanel.vue`, และ `CustomerQuickEditModal.vue` ป้องกันชื่อลูกค้าหลุดมาสวมทับชื่อแอดมิน (`@Manowzab`) และป้องกันไม่ให้ป้ายที่อยู่/OA/โอนของลูกค้าแสดงบนข้อความแอดมินปกติ',
        'บล็อกการเปิด/บันทึก Modal แก้ข้อมูลลูกค้าทับบัญชีแอดมิน (แชทที่แอดมินจองแทนลูกค้ายังคงคลิกแก้ชื่อลูกค้าเป้าหมายได้ตามปกติ) พร้อมชุดทดสอบป้องกันซ้ำครบ 974 เทสต์ (42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.2',
    date: '2026-11-28',
    changes: {
      improved: [
        'อัปเกรด **Regex แชทสดจอง/ยกเลิก/ถาม/จำชื่อลูกค้า** จากการวิเคราะห์ไฟล์แชทล่าสุด (`chat_log_FI0KkbQ-DZE.csv`) และแชทเก่ารวม **25 ไฟล์ (1,446 แถว)** (`chatParserUtils.js`, `useChatProcessor.js`) — รองรับการจองและยกเลิกหลายรหัสด้วยขีด/ทับ เช่น `"11-14"`, `"6/7"`, `"รับ 11-14"`, `"ยกเลิก 11-14"` พร้อมอ่านเสียง TTS *"รายการที่ ... ทั้งหมด ... รายการ"* ครบถ้วน',
        'ใช้ `isSizeRangeText()` ร่วมกันระหว่าง parser และ processor เพื่อแยกช่วงรอบอกจริง (`32–65` ห่าง `<= 6` เช่น `"52-54"`, `"42/44"`, `"อก 42-44"`) ออกจากรหัสสินค้าหลายตัว พร้อมกันวันที่ล้วน (`"27/11/69"`) และเบอร์โทรขึ้นต้น `0` (`"081-234-5678"`), รองรับคำถามพิมพ์ผิด `"ห่นเทาไร่"` และคำขอลอง `"นาวใส่41"`',
      ],
      fixed: [
        'บล็อกคำสนทนา/ปัญหาเน็ต/คำสั้นจากไลฟ์ 27 พ.ย. (`"ห่นเทาไร่"`, `"ให้หลานสาวคะ"`, `"เน็ตเสีย"`, `"ทา"`) ไม่ให้ระบบ auto-learn จำผิดเป็นชื่อลูกค้าใน `nicknames/` พร้อมชุดทดสอบป้องกันซ้ำ 974 เทสต์ (42 ไฟล์)',
      ],
    },
  },
  {
    version: '5.9.1',
    date: '2026-11-28',
    changes: {
      fixed: [
        'แก้บั๊ก **ลบรายชื่อบางคนในสมุดที่อยู่ลูกค้าไม่ได้** (`AddressPage.vue`, `addressMergeUtils.js`) — เดิมระบบลบเฉพาะ `address_book` แต่คงรายการใน `delivery_customers` ไว้และดัน `updatedAt` ขึ้นแถวบนสุด ทำให้ลบแล้วไม่หาย; ตอนนี้เพิ่ม `inspectCustomerDeleteState()` และ `buildCustomerDeletePlan()` ให้ลบได้ทั้ง `address_book` และ `delivery_customers` แบบ Atomic เมื่อไม่มีสินค้าค้างจัดส่ง/วันนัดส่ง (แถวหายออกจากตารางทันที) พร้อมปุ่มเลือกลบทั้งหมดหรือลบเฉพาะที่อยู่สำหรับลูกค้าที่มีประวัติ VIP, ป้องกันการลบถาวรเมื่อมีสินค้าค้างส่งพร้อมปุ่มลัด `🔀 ไปรวมกับชื่ออื่น`, และกรองคีย์ Firebase ทุกตัวด้วย `isValidFirebaseKey`',
      ],
    },
  },
  {
    version: '5.9.0',
    date: '2026-11-28',
    changes: {
      added: [
        'ระบบตรวจสอบและรวมชื่อลูกค้าซ้ำใน **สมุดที่อยู่ลูกค้า** (`addressMergeUtils.js`, `AddressMergeModal.vue`, `AddressPage.vue`) — ตรวจจับลูกค้าที่ซ้ำทั้งกรณีต่างชื่อแต่คนเดียวกันและชื่อเดียวกันแต่มีหลายไอดีแยกกัน (`UC...` + `manual-...`/`cust_...`) พร้อมแสดง **ไอดี (UID/YouTube Channel ID)**, **เบอร์โทร**, และ **ที่อยู่/ผู้รับ** เปรียบเทียบแบบเห็นชัดเจน',
        'หน้าต่างรวมชื่อซ้ำ 2 โหมด: **พบซ้ำอัตโนมัติ** (กรองตามความมั่นใจ + ป้ายเตือนสีแดงเมื่อพบ YouTube ID/เบอร์/ที่อยู่ต่างกัน ป้องกันรวมผิดคน) และ **เลือกคู่รวมเอง (Manual Merge)** พร้อมปุ่มสลับชื่อหลัก/รอง และปุ่มลัด `รวมชื่อซ้ำ` + แท็บกรอง `🔀 พบซ้ำ` บนหน้าสมุดที่อยู่',
      ],
      improved: [
        'การรวมข้อมูลทำงานแบบ **Atomic Multi-Path Update** เดียว — รักษาทุกที่อยู่ที่ไม่ซ้ำไว้ครบใน `addresses[]`, เลือก YouTube Channel ID แท้ (`UC...`) เป็นไอดีหลักอัตโนมัติ, รวมยอดค้างส่ง/ยอดซื้อสะสม/วันส่งที่เร็วสุดครบ 100%, อัปเดต `nicknames/` เฉพาะคีย์ YouTube จริงตามกฎความปลอดภัย, และซิงค์ชื่อเจ้าของบนกระดานไลฟ์ปัจจุบันให้ตรงกัน',
      ],
    },
  },
  {
    version: '5.8.6',
    date: '2026-11-28',
    changes: {
      added: [
        'ระบบป้องกันชื่อเล่นซ้ำระหว่างลูกค้าคนละบัญชี (`customerIdentityGuard.js` — `findDuplicateNicknameOwner` & `suggestUniqueNickname`) ครบทุกจุดตั้งชื่อ (`CustomerQuickEditModal.vue`, `PhoneticManager.vue`, `Dashboard.vue`, และ auto-learn ใน `useChatProcessor.js`) — แจ้งเตือนสีแดงทันทีเมื่อชื่อซ้ำกับลูกค้าอื่น, บล็อกการบันทึกชื่อซ้ำข้ามบัญชี YouTube, และมีปุ่มคลิก 1 ทีแนะนำชื่อไม่ซ้ำอัตโนมัติ (เช่น `"พี่นก 2"`)',
        'เกราะป้องกันชื่อและที่อยู่ลูกค้า 5 ชั้น ป้องกันการส่งของผิดคน (`CustomerQuickEditModal.vue`, `nickname.js`) — เตือนทันทีและขอคำยืนยันเมื่อเปลี่ยนชื่อไปชนลูกค้าเดิมในสมุดที่อยู่/รายการจัดส่ง (`detectCrossCustomerCollision`), บล็อกไม่ให้นำที่อยู่เดิมของลูกค้าคนหนึ่งไปเขียนทับอีกคน และจำกัดการแก้สต็อกของข้อความจองแทนเฉพาะ `uid` ของข้อความนั้น',
      ],
      fixed: [
        'ล็อกคีย์ `nicknames/` ให้บันทึกได้เฉพาะบัญชี YouTube จริง (`UC...` และ `@handle`) เท่านั้น — ห้ามเขียน `nicknames/` จากข้อความจองแทน (`isProxyEdit`), คีย์ชั่วคราว (`proxy-*`, `manual*`, `name:*`), หรือชื่อไทยธรรมดา รวมถึงบล็อกใน `Dashboard.vue` และ `PhoneticManager.vue` พร้อมคง Read-Side Isolation ใน `nickname.js`',
      ],
    },
  },
  {
    version: '5.8.5',
    date: '2026-11-27',
    changes: {
      fixed: [
        'แก้สาเหตุที่แอนิเมชันจองใหม่ไม่ทำงาน 3 จุดพร้อมกัน — (1) เพิ่ม `normalizeStockSnapshot()` ใน `stock.js` แปลง Firebase RTDB sparse array (`[null, item1, ...]`) เป็น object สะอาด ป้องกันตัวจับออเดอร์ใหม่ใน `StockGrid.vue` พังที่ช่อง 0, (2) ปลด `content-visibility: visible` ขณะการ์ดเป็น `.new-order`/`.cancelled-blink` และกัน `.highlight:not(.new-order)` ไม่ให้ตัดวงแหวน/ป้ายลอย/ทับสไตล์, และ (3) เอา wildcard `* { animation-duration: 0.01ms !important }` ใน `style.css` ออกเพื่อให้แอนิเมชันจองใหม่ทำงานได้แม้บนเครื่อง Windows ที่ปิด Animation effects (`MinAnimate=0`)',
      ],
      improved: [
        'อัปเกรดแอนิเมชันสินค้าจองใหม่ใน `StockItemCard.vue` (60fps GPU-only ตลอด 8 วินาที) — เพิ่มแฟลชแสงทองตอนเข้า (`.new-order-flash`), วงแหวนแสงทองคู่ 2 ชั้นไล่จังหวะ (`::before`/`::after`), เด้ง Spring Pop, ป้ายลอย `● ใหม่` สีทองแชมเปญ, แสงชิมเมอร์ปาดผ่าน 4 รอบ, ชื่อลูกค้าเด้งชัด และแถบนับถอยหลังสีทองด้านล่างการ์ด',
      ],
    },
  },
  {
    version: '5.8.4',
    date: '2026-11-27',
    changes: {
      improved: [
        'ยกระดับแอนิเมชันสินค้าที่จองใหม่บนการ์ดสต็อกให้สวยเด่นและดูง่ายจากระยะไกล (`StockItemCard.vue`, 60fps GPU-Only) — เพิ่มโทนไฮไลต์ Ruby-Gold ขอบทอง `2px`, ป้ายลอย `● ใหม่` มุมบนไม่บังเบอร์/ชื่อ/ราคา, จังหวะเด้ง Spring Pop + ชื่อลูกค้าเด้งชัด, วงแหวนแสงทอง + แสงชิมเมอร์ 4 รอบ และแถบเวลานับถอยหลัง 8 วินาที (`scaleX`) พร้อมรองรับ `prefers-reduced-motion` และคงเลขเบอร์ไร้พื้นหลัง',
      ],
      fixed: [
        'แก้จุดที่ทำให้ออเดอร์แรกของไลฟ์ใหม่ไม่แสดงแอนิเมชันจองใหม่ (`StockGrid.vue`) — ตั้งค่า `hydratedVideoId` ทันทีเมื่อโหลดกระดานไลฟ์ว่างเสร็จ (`loadedVideoId === activeVid`) เพื่อให้ออเดอร์แรกเด้งไฮไลต์ครบถ้วน',
      ],
    },
  },
  {
    version: '5.8.3',
    date: '2026-11-27',
    changes: {
      fixed: [
        'แก้บั๊กพิมพ์จองให้ลูกค้าชื่อหนึ่งแล้วเด้งเป็นชื่อลูกค้าอีกคน (เช่น พิมพ์ "กุ้ง" แต่ขึ้น "พี่กวาง") — ป้องกัน `CustomerQuickEditModal.vue` และ `ChatPanel.vue` (`editProxyCustomer` ส่ง `isProxyEdit: true`) ไม่ให้เขียนคีย์ `nicknames/<ชื่อที่พิมพ์>` ทับชื่อลูกค้าทั้งระบบเมื่อแก้ไขข้อความจองแทน',
        'ป้องกัน `nicknameStore.getNickname()` / `hasNickname()` สำหรับคีย์จองมือและจองแทน (`manual-*`, `proxy-*`, `multi-proxy-*`, `admin-proxy-*`, `manual`) ไม่ให้ fallback ไปดึงชื่อเล่นเก่าจากชื่อธรรมดามาทับชื่อที่แอดมินพิมพ์เอง (คงการแปลชื่อสำหรับ YouTube Channel ID และ `@handle` ครบ 100%) และเลิกใช้คีย์กลาง `"manual"` ใน `StockGrid.vue` / `HistoryModal.vue`',
      ],
    },
  },
  {
    version: '5.8.2',
    date: '2026-11-26',
    changes: {
      fixed: [
        'กวาดล้างบั๊กและยกระดับความแม่นยำระบบ AI ตรวจจับราคาและไซส์คู่หู (`live-product-capture-ai` v1.5.6) ครบทั้ง 47 ไฟล์ (3 ระยะ) — กันคำผสมไทย (`ลายดอก`, `แขนยาว`, `เดรสยาว`, `ชอบ`, `กระสอบ`, `บอก`, `ส่งออก`) ไม่ให้ตัดราคา/สร้างสเปกหลอก, คงรหัส 3 หลัก (`#100–#300`), แก้ `"สี่สิบ หนึ่งร้อย"` ไม่ให้รวมเป็น `41100`, ล้าง `trailing_text` ทุกจุด early return และแยกสเปกข้ามรายการ',
        'เสริมความปลอดภัยและความเสถียรฝั่ง AI (`firebase_sync`, `session_resolver`, `live_status_monitor`, `database`, `chrome_caption_reader`, `capture_coordinator`, Launchers & Batch) — validate `video_id`/`item_num` + `redact_secrets` + retry HTTP 401, พาร์ส `ytInitialPlayerResponse` ด้วย `raw_decode` ไม่หลงจับ sidebar, เปิด SQLite WAL + คงราคาที่แก้เอง (`updated_by_user=1`), รองรับ `.vtt` + กันไฟล์ซับชนกันในวันเดียวกัน, กัน `ChromeCaptionReader` ไม่ให้จับหน้าต่างที่มี `" - "`, และเพิ่มชุดทดสอบ `test_full_audit_wave123.py` (ผ่านครบ 123/123 tests)',
      ],
    },
  },
  {
    version: '5.8.1',
    date: '2026-11-26',
    changes: {
      fixed: [
        'แก้ Error `Auto Cleanup Error: Index not defined` บน path `/history` — เพิ่ม `".indexOn": ["timestamp"]` ใน `database.rules.json` พร้อมเพิ่ม Fallback อัตโนมัติใน `useAutoCleanup.js` ให้สลับมาอ่านและกรองฝั่ง client ทันทีหากยังไม่ได้ deploy index rules บน Firebase Console',
        'ลดข้อความแจ้งเตือนซ้ำ `⚠️ WARN Duplicate message` ในคอนโซล (`chat.js`) — ข้ามข้อความ `LCC...` ที่เคยเห็นแล้วทันทีใน `onChildAdded` และปรับ log การกันซ้ำใน `addMessage()` เป็น `logger.debug` โดยยังคงป้องกันข้อความซ้ำ 100%',
      ],
    },
  },
  {
    version: '5.8.0',
    date: '2026-11-26',
    changes: {
      added: [
        'หน้าโหลดพรีเมียม 🍋 Splash Screen (`AuthSplash.vue`) ครอบระหว่างรอตรวจสิทธิ์ Firebase Auth ครบทั้ง 4 หน้าหลัก/หน้าย่อย — แอดมินที่ล็อกอินอยู่แล้วจะไม่เห็นหน้า Login แวบขึ้นมาอีก พร้อม `preconnect` ไป Firebase Auth และลบดีเลย์เทียมใน `AuthGate.vue` ให้เข้าเว็บไวขึ้นทันที',
        'แสดงไซส์สินค้าแบบกระชับไร้กรอบบนการ์ดสต็อก (`stockSizeUtils.js`, `StockItemCard.vue`, `StockGrid.vue`, `HistoryModal.vue`) — โชว์เช่น `อก54`, `อก52-54`, `2XL` แถวล่างคู่ป้ายราคา พร้อม Tooltip สเปกเต็ม ช่องแก้ไขไซส์ใน Queue Modal และค้นหาสินค้าตามไซส์ได้ทันที',
      ],
      improved: [
        'ปรับโฉมหน้าประวัติการจองให้ใช้งานง่ายและเป็นมิตรมากขึ้น (`HistoryModal.vue`, `HistoryPage.vue`) — ขยาย Modal 1320px, แถบข้าง 280px โทน Champagne Gold พร้อมตัวนับไลฟ์/ยอดขาย และ Mobile Drawer, ปุ่ม "เปิดไลฟ์ล่าสุด" 1 คลิก, ชิป KPI คลิกกรองได้, Segmented Control (กระดาน/รายการ/แชท) และแสดงที่มาเป็นภาษาไทย',
        'ยกระดับแอนิเมชันและ CSS ทั้งระบบให้ลื่นไหล 60fps — เปลี่ยน infinite keyframes ทั้งหมด (`style.css`, `StockItemCard.vue`, `ChatPanel.vue`, `ShippingManager.vue`, `ShippingPage.vue`, `AuthGate.vue`, `Dashboard.vue`, `ChangelogModal.vue`, `NoteBanner.vue`) เป็น GPU compositor (`transform`/`opacity`), ลบ double `backdrop-filter` และ `filter: blur` ขนาดใหญ่, รองรับ `prefers-reduced-motion` ทุกหน้า และกด `Esc` ปิด Modal ได้ครบทุกหน้าต่าง',
      ],
      fixed: [
        'กวาดล้างบั๊กระดับระบบครบทั้ง 79 ไฟล์ (Wave 1–3) — รวมศูนย์ `configureSwal` (`swalConfig.js`) แก้ SweetAlert2 v11 Toast mixin, รวมศูนย์ `thaiDateUtils.js` แปลง พ.ศ. 2 หลัก (`69 ➔ 2026`) และกัน day-31/UTC rollover, รวมศูนย์ `useCustomerStore` ใน `AddressPage.vue`/`ShippingPage.vue` ปิดบั๊ก `delivery_customers/undefined`, แก้ Owner-Replace UID ใน `StockGrid.vue`/`HistoryModal.vue`, ปิด XSS (`titleText` + event delegation), แก้ ReDoS `multiBuyRegex`, ปิด root Firebase write/delete guards, แก้ `PhoneticManager.vue` เข้าคิว `queueAudio()` และแก้ race/memory leak ทั่วทั้ง stores/composables (ผ่านครบ 38 ไฟล์ / 942 tests)',
      ],
    },
  },
  {
    version: '5.7.9',
    date: '2026-11-26',
    changes: {
      improved: [
        'ยกระดับความแม่นยำระบบตรวจจับแชทจากไลฟ์จริง (`chatParserUtils.js`) — รองรับคำเชื่อมจองหลายรายการ `และ`/`เเละ`/`กับ`/`กะ` (เช่น `"รับ12เเละ13"` ➔ `[12, 13]`), แยกคำถามไซส์พิมพ์ผิด `"สีเำหลัง64พี่ใส่ได้ไหคะ"` เป็น `QUESTION`, กัน `"พี่ขอดูไปเรื่อยๆก่อนค่ะ"` และ `"พรุ่งนี้ส่งรูปให้พี่ดูด้วย"` ไม่ให้เด้งผิดแท็บ, และกรองวลีสนทนา (`"พึ่งเข้ามา"`, `"นี่ค่ะ"`, `"ของพี่จ่ายวันนี้หมดเลยแต่ฝากไว้ก่อนค่ะ"`) ออกจากระบบจำชื่อลูกค้า',
        'อัปเกรดระบบ AI จับราคาคู่หู (`live-product-capture-ai` v1.5.5) — เพิ่ม **Start-at-Item-1 Gate** รอ `"รายการที่ 1"` ก่อนเริ่มล็อกราคา (กันเสียงเกริ่นเปิดร้าน `"20 100 บาท"` / `"20 ถึง 100 บาท"` / `"รายการที่ 19"` ไม่ให้ขึ้น `#20 = ฿100` เป็นอันแรก พร้อมปลดล็อกกลางไลฟ์อัตโนมัติ), กันราคาที่ล็อกแล้วโดนทับเป็น `฿180` จาก `trailing_text` เก่า/ASR compound, แก้บั๊กสเปกความยาวบล็อกรายการถัดไป (`#29`, `#31`, `#52`, `#54`), และกันรายการเลขเรียงช่วง 3 ตัว (`"พิมพ์ให้หน่อย 15 20 25"`)',
      ],
    },
  },
  {
    version: '5.7.8',
    date: '2026-11-24',
    changes: {
      fixed: [
        'เสริมความปลอดภัยข้อมูล Firebase & สต็อก — ป้องกันการลบหรือเขียน `stock/` เมื่อ `currentVideoId` ว่าง, capture `videoId` ก่อน `await`, รอโหลดสต็อก (`loadedVideoId`) ก่อน reconcile ยอดลูกค้าเพื่อไม่ให้ทับยอดเป็น 0, รวม concurrent proxy booking (`_pendingProxyUids`) ป้องกันลูกค้าแตกแถว, และรองรับ Firebase sparse array (`stock.js`, `useDeliveryReconciliation.js`, `deliverySync.js`)',
        'แก้ไขบั๊กหน้าประวัติย้อนหลัง ใบปะหน้า และสมุดที่อยู่ — แก้ `HistoryModal.vue` (`initCustomerListeners` + ใช้ store กลางไร้ listener ซ้ำ), แก้ `ShippingLabelModal.vue` ไม่ให้ล้างตัวเลือกรายบุคคลและเพิ่ม `escapeHtml()` ป้องกัน Print XSS, แก้ `AddressPage.vue` ส่ง props ครบให้ import modal และลบลูกค้าแบบ Non-destructive เฉพาะฟิลด์ที่อยู่, แก้ `ShippingPage.vue` แท็บส่งแล้ว (`done`) และแก้คอลัมน์สลับใน `Dashboard.vue`',
        'แก้ไขบั๊กระบบแชท แบล็กลิสต์ เสียง และไลฟ์ไซเคิล — ตรวจแบนครบทั้ง Channel ID / `realName` / `displayName` + `sanitizeDbKey`, กันชื่อเล่นแอดมินทับชื่อลูกค้า proxy, กันแอดมินยกเลิกไม่ให้ตกเป็น wildcard `null`, แก้ `multiBuyRegex` (`"เอา 12 15 มะระ"`), แก้ `isDateMismatch` (`"วันที่ 3 ส.ค. 15"` / `"รอบ 2 เอา 15"`), ปกป้องเบอร์โทรที่มี `555` ใน TTS (`thaiNumberWords.js`), แก้ `YouTubeLiveChat` `pollGeneration` & token reset และกัน `useOfflineQueue` ไม่ลบคิวเมื่อไม่มี processor',
        'ยกระดับ AI จับราคา (`live-product-capture-ai` v1.5.1) — กันรีเซ็ตยอดขายเป็น 0 เมื่ออ่าน snapshot พลาดหรือ GET error, ค้นหาวันที่ย้อนหลังครบทั้ง 12 เดือนด้วยขอบเขต `(?<!\\d)`, ล้าง `recent_texts` เมื่อเปลี่ยนรายการไม่ให้ทิ้งคำพูดราคาซ้ำ (`"ราคา 60 บาทค่ะ"`), กัน `"ตั้งแต่ 20 เป็นจนถึง 100"`, รองรับรหัส 3 หลัก `100-120`, กัน `"อก 42 60 บาท"` และกัน Chrome Live Caption ไม่ให้จับแท็บเบราว์เซอร์หลัก',
      ],
    },
  },
  {
    version: '5.7.7',
    date: '2026-11-23',
    changes: {
      fixed: [
        'คืนจังหวะและน้ำเสียงภาษาไทยธรรมชาติของ Chirp 3: HD กลับเหมือนเดิม — ถอดเครื่องหมายจุลภาค `, ` ออกจาก `formatSpeechText()`, `formatMultiBuyTtsMessage()` และ `sanitize()` (`TextToSpeech.js`, `thaiNumberWords.js`) เปลี่ยนมาใช้เว้นวรรคภาษาไทยล้วน เพื่อไม่ให้ Chirp 3: HD เพี้ยนโทนเสียง',
        'แก้บั๊กอ่านคำว่า `"จุด"` ครบทุกกรณี — ล้างทั้งจุดไข่ปลา (`...`/`…`) และจุดเดี่ยวที่ไม่ใช่ทศนิยมทั้งหมดทั้งในชื่อลูกค้าและข้อความ (เช่น `"คุณสมใจ."`, `"คุณแม่.นาว"`, `"รับค่ะ."`, `"25. ค่ะ"`, `"@nicha.123"`) พร้อมคงการอ่านเลขทศนิยมจริง (`38.5` ➔ `"สามสิบแปดจุดห้า"`)',
        'ปรับความเข้ากันได้กับ AI จับราคาตัวล่าสุด (`live-product-capture-ai` v1.5.0) — คงทั้ง `price` และ `details` (สเปกอก/ยาว/สี) ไว้ใน `stock.js` เมื่อเจ้าของคนเดียวยกเลิกการจอง และแก้ `get_stock_snapshot()` ฝั่ง AI ให้รองรับโครงสร้าง Array จาก Firebase RTDB',
      ],
    },
  },
  {
    version: '5.7.6',
    date: '2026-11-23',
    changes: {
      removed: [
        'ถอดระบบปรับอารมณ์เสียง TTS (`ttsEmotion.js`, Web Audio `playbackRate`/EQ/SFX ดัดแปลง) ออกและคืนค่าเสียงอ่าน TTS + เสียง SFX + ปุ่มทดสอบเสียงกลับเป็นแบบปรกติเดิมทุกประการ (คงการแก้ไขตัดจุดไข่ปลา `...` ➔ `, ` เพื่อไม่ให้ Chirp 3: HD อ่านคำว่า "จุด" ไว้ครบถ้วน)',
      ],
    },
  },
];
