# 🍋 Manowzab LINE OA Auto-Reply & Rich Menu (Cloudflare Workers)

ระบบตอบกลับอัตโนมัติ LINE OA และ Rich Menu สำหรับร้านไลฟ์สดเสื้อมือสอง **มะนาวแซ่บ**

- **ฟรี 100% ไม่เสียโควตาบรอดแคสต์**: ใช้ LINE Messaging API **Reply Token** (`/v2/bot/message/reply`) เท่านั้น ไม่มี Push/Broadcast
- **ซิงค์ช่อง YouTube (`@Manowzab`) อัตโนมัติทุก 3 นาที (Cloudflare Cron)**:
  - กำลังไลฟ์สด -> แสดงป้าย `🔴 กำลังไลฟ์สด` + ลิงก์และรูปปก YouTube จริงอัตโนมัติ
  - หลังไลฟ์จบ -> สลับเป็นป้าย `📼 ไลฟ์ล่าสุดจบแล้ว (ดูย้อนหลังได้)` บนคลิปไลฟ์ล่าสุดให้อัตโนมัติ
  - ปุ่ม **เอฟย้อนหลัง / ฝากของ** -> ส่งการ์ด Flex Carousel รวมไลฟ์ย้อนหลังล่าสุด 5 คลิป + วิธีพิมพ์สั่งซื้อ
- **แยกอัตโนมัติระหว่างลูกค้าใหม่ vs ลูกค้าเก่า**: จับ `follow` event (แอดเพื่อนใหม่) ใน KV — ลูกค้าเก่าที่พิมพ์คุยในแชท (เช่น `"โอนแล้วค่ะ"`, `"ฝากของไว้ก่อน"`) บอทจะเงียบสนิทไม่ส่งกติกาแทรก ส่วนลูกค้าใหม่จะได้รับกติกาอัตโนมัติ 1 ครั้ง และปุ่ม Rich Menu ยังกดได้ทุกคนเสมอ
- **Deploy ฟรีบน Cloudflare Workers + Cloudflare KV**
- **หน้าเว็บ Admin บนมือถือ**: แม่ค้าสลับโหมดอัตโนมัติ/งดไลฟ์, ใส่เวลารอบถัดไป/ประกาศ หรือกรอกลิงก์ Facebook/TikTok เองได้ทันที

---

## คีย์เวิร์ดที่ระบบรองรับอัตโนมัติ

| กลุ่มคีย์เวิร์ด | คีย์เวิร์ด / ปุ่ม Rich Menu | คำตอบที่ส่งกลับลูกค้า (ฟรี) |
|---|---|---|
| **ดูไลฟ์สด** | `ไลฟ์`, `ไลฟ์สด`, `ดูไลฟ์`, `ขอลิงก์`, `เข้าชมไลฟ์สด` | **Flex Message** แสดงสถานะปัจจุบัน + รูปปก + เวลารอบถัดไป + ปุ่มกดเปิดลิงก์ไลฟ์ล่าสุด |
| **ค่าส่ง & กติกา** | `ค่าส่ง`, `โอน`, `ปลายทาง`, `กติกา`, `ค่าส่ง & กติกา` | โอนเงินค่าส่ง 40 บาท เก็บเงินปลายทาง 50 บาท ฝากของได้ อยากให้ส่งตอนไหนทักบอกแม่ค้าได้เลย |
| **เอฟย้อนหลัง / ฝากของ** | `เอฟย้อนหลัง`, `ย้อนหลัง`, `ฝากของ`, `เอฟย้อนหลัง / ฝากของ` | แนะนำวิธีพิมพ์วันที่ไลฟ์พร้อมหมายเลขสินค้าส่งในแชท |

---

## ขั้นตอนที่ 1: เตรียม LINE Developers Console & LINE Official Account Manager

### 1.1 รับค่า Channel Secret และ Channel Access Token
1. เข้า [LINE Developers Console](https://developers.line.biz/console/) เลือก Provider และ Channel (ประเภท **Messaging API**) ของร้านมะนาวแซ่บ
2. แท็บ **Basic settings** -> คัดลอก **Channel secret**
3. แท็บ **Messaging API** -> เลื่อนลงไปที่ **Channel access token (long-lived)** -> กด **Issue** แล้วคัดลอก Token เก็บไว้

### 1.2 ปิด Auto-response เดิมของ LINE (สำคัญมาก!)
เพื่อไม่ให้ระบบตอบกลับเดิมของ LINE ตีกับ Webhook ของเรา:
1. เข้า [LINE Official Account Manager](https://manager.line.biz/) เลือกร้านมะนาวแซ่บ
2. ไปที่ **Settings (ตั้งค่า)** -> **Response settings (การตั้งค่าการตอบกลับ)**
3. ตั้งค่าดังนี้:
   - **Response mode**: เลือก **Chat** (เพื่อให้แม่ค้าคุยกับลูกค้าเองได้ตามปกติ และให้ Webhook ช่วยตอบเฉพาะคีย์เวิร์ด)
   - **Auto-response messages (ข้อความตอบกลับอัตโนมัติ)**: **ปิด (Disabled)**
   - **Webhooks**: **เปิด (Enabled)**

---

## ขั้นตอนที่ 2: Deploy ขึ้น Cloudflare Workers (ทีละขั้น)

### 2.1 ติดตั้งแพ็กเกจและล็อกอิน Cloudflare
```bash
cd line-oa-worker
npm install
npx wrangler login
```

### 2.2 สร้าง Cloudflare KV Namespace
```bash
npx wrangler kv namespace create MANOWZAB_KV
```
คัดลอกค่า `id` ที่ได้ไปแทนที่ `"REPLACE_WITH_YOUR_KV_NAMESPACE_ID"` ในไฟล์ `wrangler.jsonc`

### 2.3 ตั้งค่า Secrets บน Cloudflare Workers (ปลอดภัย ไม่เก็บในโค้ด)
```bash
npx wrangler secret put LINE_CHANNEL_SECRET
npx wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
npx wrangler secret put ADMIN_PIN
npx wrangler secret put SESSION_SECRET
```
> **เคล็ดลับ**: สำหรับ `SESSION_SECRET` สร้างสตริงสุ่มได้ด้วย:
> `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### 2.4 Deploy ขึ้นใช้งานจริง
```bash
npm run deploy
```
เมื่อสำเร็จ Wrangler จะแสดง URL ของ Worker เช่น:
`https://manowzab-line-oa.<your-subdomain>.workers.dev`

- **หน้า Admin สำหรับแม่ค้า**: `https://manowzab-line-oa.<your-subdomain>.workers.dev/admin`
- **Webhook URL สำหรับ LINE**: `https://manowzab-line-oa.<your-subdomain>.workers.dev/webhook`

### 2.5 วาง Webhook URL ใน LINE Developers Console
1. กลับไปที่ [LINE Developers Console](https://developers.line.biz/console/) -> แท็บ **Messaging API**
2. ช่อง **Webhook URL** วาง:
   `https://manowzab-line-oa.<your-subdomain>.workers.dev/webhook`
3. กด **Update** แล้วกดปุ่ม **Verify** (ต้องขึ้น **Success**)
4. เปิดสวิตช์ **Use webhook** เป็น **ON**

---

## ขั้นตอนที่ 3: สร้างและตั้งค่า Rich Menu อัตโนมัติ (2500×843 px, 3 ปุ่ม)

1. คัดลอก `.env.example` เป็น `.env` แล้วใส่ค่า `LINE_CHANNEL_ACCESS_TOKEN`
2. (เลือกได้) สร้างภาพ Rich Menu ใหม่หากต้องการปรับข้อความ:
   ```bash
   npm run rich-menu:image
   ```
   ไฟล์ภาพจะอยู่ที่ `assets/rich-menu.png` (ขนาด 2500×843 px)
3. อัปโหลดและตั้งเป็น Default Rich Menu ผ่าน LINE API อัตโนมัติ:
   ```bash
   npm run rich-menu:setup
   ```
4. เปิดแชท LINE OA ของร้าน จะเห็น Rich Menu 3 ปุ่มพร้อมใช้งานทันที!

---

## การทดสอบและรันในเครื่อง (Local Dev)

```bash
# คัดลอก .env.example เป็น .dev.vars แล้วใส่ค่าทดสอบ
npm run test        # รัน Automated Unit & Integration Tests
npm run typecheck   # ตรวจ TypeScript
npm run dev         # รัน Worker บนเครื่อง (http://localhost:8787/admin)
```

---

## ขั้นตอนเสริม: เชื่อมต่อบัญชีแอดมิน YouTube (รับเอฟจาก LINE ส่งเข้าแชทสด YouTube อัตโนมัติ)

1. เข้า [Google Cloud Console](https://console.cloud.google.com/) -> เปิดใช้ **YouTube Data API v3**
2. เมนู **OAuth consent screen** -> กด **Publish App** (สถานะ `In production`) เพื่อให้ Refresh Token ไม่หมดอายุทุก 7 วัน
3. เมนู **Credentials** -> สร้าง **OAuth 2.0 Client ID** (ประเภท Web application, ใส่ Authorized redirect URI: `http://localhost:8799/callback`)
4. นำ `YOUTUBE_CLIENT_ID` และ `YOUTUBE_CLIENT_SECRET` ใส่ลงในไฟล์ `.env` แล้วรัน:
   ```bash
   npm run youtube:auth
   ```
5. เปิดลิงก์ที่ขึ้นใน Terminal -> ล็อกอินด้วยบัญชีแอดมิน YouTube -> นำ `YOUTUBE_REFRESH_TOKEN` ที่ได้ใส่ลง `.env` แล้วอัปโหลด Secrets ขึ้น Cloudflare:
   ```bash
   npx wrangler secret bulk .env
   ```
6. เปิดหน้า `/admin` จะเห็นสถานะ **`✅ เชื่อมต่อบัญชีแอดมิน YouTube แล้ว`** และเปิด/ปิดสวิตช์รับเอฟได้ตลอดเวลา!
