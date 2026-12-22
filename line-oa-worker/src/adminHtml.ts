export function renderAdminHtml(shopName = 'มะนาวแซ่บ'): string {
  const safeShopName = shopName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>จัดการ LINE OA — ร้าน${safeShopName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Kanit:wght@500;600;700&family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --lime: #65a30d;
      --lime-soft: #ecfccb;
      --amber: #d97706;
      --amber-soft: #fef3c7;
      --red: #dc2626;
      --red-soft: #fee2e2;
      --slate: #475569;
      --slate-soft: #f1f5f9;
      --radius: 20px;
    }

    * { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100dvh;
      font-family: 'Sarabun', system-ui, -apple-system, sans-serif;
      background: linear-gradient(180deg, #fefce8 0%, #f7fee7 45%, #f8fafc 100%);
      color: var(--text);
      padding: 16px 14px 44px;
    }

    h1, h2, h3 { font-family: 'Kanit', 'Sarabun', sans-serif; }

    .container { max-width: 520px; margin: 0 auto; }

    .brand-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .brand-title { display: flex; align-items: center; gap: 10px; }

    .brand-logo {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: linear-gradient(135deg, #facc15, #84cc16);
      display: grid;
      place-items: center;
      font-size: 24px;
      box-shadow: 0 6px 16px rgba(101, 163, 13, 0.25);
      flex-shrink: 0;
    }

    .brand-title h1 { margin: 0; font-size: 1.25rem; line-height: 1.15; }
    .brand-title p { margin: 2px 0 0; font-size: 0.85rem; color: var(--muted); }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
      margin-bottom: 14px;
    }

    .hidden { display: none !important; }

    label {
      display: block;
      font-weight: 700;
      font-size: 1rem;
      margin-bottom: 8px;
      color: #1e293b;
    }

    .hint { font-size: 0.84rem; color: var(--muted); margin-top: 5px; line-height: 1.4; }

    input[type="text"],
    input[type="url"],
    input[type="password"],
    textarea {
      width: 100%;
      padding: 14px 15px;
      border: 1.5px solid #cbd5e1;
      border-radius: 14px;
      font-size: 1.05rem;
      font-family: inherit;
      background: #ffffff;
      color: var(--text);
    }

    input:focus, textarea:focus {
      outline: none;
      border-color: var(--lime);
      box-shadow: 0 0 0 3px rgba(132, 204, 22, 0.22);
    }

    textarea { min-height: 86px; resize: vertical; }
    .field { margin-bottom: 16px; }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: none;
      border-radius: 14px;
      padding: 14px 18px;
      font-family: 'Kanit', 'Sarabun', sans-serif;
      font-size: 1.05rem;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.12s ease, opacity 0.15s ease;
    }

    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    .btn-primary {
      width: 100%;
      background: linear-gradient(135deg, #65a30d, #4d7c0f);
      color: #ffffff;
      padding: 16px 18px;
      font-size: 1.12rem;
      box-shadow: 0 8px 20px rgba(77, 124, 15, 0.28);
    }

    .btn-ghost {
      background: var(--slate-soft);
      color: var(--slate);
      padding: 9px 13px;
      font-size: 0.88rem;
      border-radius: 11px;
    }

    /* Big 2-mode toggle */
    .mode-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }

    .mode-btn {
      border: 2.5px solid var(--border);
      background: #ffffff;
      border-radius: 18px;
      padding: 18px 10px;
      text-align: center;
      cursor: pointer;
      font-family: 'Kanit', 'Sarabun', sans-serif;
      color: #334155;
      transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.12s ease;
    }

    .mode-btn:active { transform: scale(0.98); }
    .mode-btn .emoji { display: block; font-size: 2rem; margin-bottom: 6px; }
    .mode-btn .title { display: block; font-size: 1.08rem; font-weight: 700; }
    .mode-btn .sub { display: block; font-size: 0.78rem; color: var(--muted); margin-top: 3px; font-family: 'Sarabun', sans-serif; }

    .mode-btn.active.normal {
      border-color: #65a30d;
      background: #f7fee7;
      color: #365314;
      box-shadow: 0 6px 18px rgba(101, 163, 13, 0.18);
    }

    .mode-btn.active.dayoff {
      border-color: #dc2626;
      background: #fef2f2;
      color: #991b1b;
      box-shadow: 0 6px 18px rgba(220, 38, 38, 0.16);
    }

    /* Quick preset chips */
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }

    .chip {
      border: 1.5px solid #d9f99d;
      background: #f7fee7;
      color: #365314;
      border-radius: 999px;
      padding: 8px 13px;
      font-size: 0.88rem;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
    }

    .chip:active { transform: scale(0.97); }
    .chip.neutral {
      border-color: #e2e8f0;
      background: #f8fafc;
      color: #475569;
    }

    .yt-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #f7fee7;
      border: 1.5px solid #bef264;
      border-radius: 16px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }

    .yt-strip-text { font-size: 0.9rem; line-height: 1.35; }
    .yt-strip-text strong { display: block; font-size: 0.96rem; }

    details.advanced {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px 18px;
      margin-bottom: 14px;
    }

    details.advanced summary {
      font-family: 'Kanit', 'Sarabun', sans-serif;
      font-weight: 600;
      font-size: 0.96rem;
      color: var(--slate);
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    details.advanced summary::-webkit-details-marker { display: none; }
    details.advanced[open] summary { margin-bottom: 14px; }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }

    .switch {
      position: relative;
      display: inline-block;
      width: 52px;
      height: 28px;
      flex-shrink: 0;
    }
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider {
      position: absolute;
      cursor: pointer;
      inset: 0;
      background: #cbd5e1;
      border-radius: 999px;
      transition: background-color 0.2s ease;
    }
    .slider::before {
      content: "";
      position: absolute;
      height: 22px;
      width: 22px;
      left: 3px;
      bottom: 3px;
      background: #ffffff;
      border-radius: 50%;
      transition: transform 0.2s ease;
    }
    .switch input:checked + .slider { background: #65a30d; }
    .switch input:checked + .slider::before { transform: translateX(24px); }

    .flex-preview {
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      overflow: hidden;
      background: #ffffff;
    }

    .flex-preview-hero {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
      background: #fef9c3;
    }

    .flex-preview-body { padding: 15px; }
    .flex-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 99px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #ffffff;
    }
    .flex-headline { margin: 10px 0 0; font-size: 1.02rem; font-weight: 700; color: #0f172a; line-height: 1.35; }
    .flex-schedule {
      margin-top: 10px;
      padding: 9px 11px;
      border-radius: 10px;
      background: #fef9c3;
      color: #713f12;
      font-size: 0.88rem;
      font-weight: 700;
    }
    .flex-announcement { margin: 10px 0 0; font-size: 0.92rem; color: #334155; white-space: pre-line; line-height: 1.45; }
    .flex-cta {
      margin-top: 14px;
      width: 100%;
      padding: 12px;
      border-radius: 10px;
      color: #ffffff;
      text-align: center;
      font-family: 'Kanit', 'Sarabun', sans-serif;
      font-weight: 600;
      font-size: 0.98rem;
    }

    .toast {
      position: fixed;
      left: 50%;
      bottom: 20px;
      transform: translateX(-50%) translateY(20px);
      background: #0f172a;
      color: #ffffff;
      padding: 13px 20px;
      border-radius: 14px;
      font-size: 0.96rem;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
      z-index: 50;
      max-width: calc(100vw - 28px);
      text-align: center;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    .toast.error { background: #b91c1c; }
    .toast.success { background: #15803d; }

    .meta-footer { text-align: center; font-size: 0.82rem; color: var(--muted); margin-top: 10px; }

    .webhook-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--surface-soft);
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 0.78rem;
      word-break: break-all;
    }

    .customer-row {
      border: 1.5px solid #e2e8f0;
      border-radius: 14px;
      padding: 12px;
      margin-top: 10px;
      background: #ffffff;
    }
    .customer-row.mapped { border-color: #bef264; background: #fcfff5; }
    .customer-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }
    .customer-name { font-weight: 700; font-size: 0.98rem; color: #0f172a; }
    .customer-badge {
      font-size: 0.74rem;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    .customer-badge.ok { background: #dcfce7; color: #166534; }
    .customer-badge.wait { background: #fef3c7; color: #92400e; }
    .customer-msg { font-size: 0.82rem; color: var(--muted); margin-bottom: 8px; }
    .customer-edit { display: flex; gap: 8px; align-items: center; }
    .customer-input-wrap { position: relative; flex: 1; }
    .customer-edit input { padding: 10px 12px; font-size: 0.95rem; width: 100%; }
    .customer-edit button { padding: 10px 14px; font-size: 0.9rem; border-radius: 12px; flex-shrink: 0; }
    .btn-del {
      background: #fee2e2;
      color: #b91c1c;
      border: none;
      border-radius: 10px;
      padding: 5px 10px;
      font-size: 0.78rem;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .btn-del:active { transform: scale(0.96); }
    .ac-list {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% + 4px);
      background: #ffffff;
      border: 1.5px solid #84cc16;
      border-radius: 12px;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.14);
      z-index: 30;
      max-height: 210px;
      overflow-y: auto;
    }
    .ac-item {
      padding: 11px 13px;
      font-size: 0.96rem;
      font-weight: 600;
      color: #0f172a;
      border-bottom: 1px solid #f1f5f9;
      cursor: pointer;
    }
    .ac-item:last-child { border-bottom: none; }
    .ac-item:active, .ac-item:hover { background: #f7fee7; color: #365314; }
    .chip.active-filter { background: #65a30d; color: #ffffff; border-color: #65a30d; }
  </style>
</head>
<body>
  <div class="container">
    <header class="brand-header">
      <div class="brand-title">
        <div class="brand-logo" aria-hidden="true">🍋</div>
        <div>
          <h1>LINE OA ร้าน${safeShopName}</h1>
          <p>ซิงค์ YouTube อัตโนมัติ • แตะง่ายใน 5 วิ</p>
        </div>
      </div>
      <button id="logoutBtn" class="btn btn-ghost hidden" type="button">ออก</button>
    </header>

    <!-- Login Card -->
    <section id="loginView" class="card">
      <h2 style="margin: 0 0 6px; font-size: 1.2rem;">เข้าสู่ระบบแม่ค้า</h2>
      <p class="hint" style="margin: 0 0 16px;">กรอกรหัส PIN เพื่อจัดการสถานะไลฟ์สด</p>
      <form id="loginForm">
        <div class="field">
          <label for="pinInput">รหัส PIN</label>
          <input id="pinInput" type="password" inputmode="numeric" autocomplete="current-password" placeholder="กรอกรหัส PIN..." required />
        </div>
        <button id="loginSubmit" class="btn btn-primary" type="submit">เข้าสู่ระบบ</button>
      </form>
    </section>

    <!-- Main Admin Dashboard -->
    <main id="adminView" class="hidden">
      <!-- Compact YouTube Live Status Strip -->
      <div class="yt-strip">
        <div id="ytStatusBox" class="yt-strip-text">
          <strong>กำลังเช็กช่อง @Manowzab...</strong>
        </div>
        <button id="syncYtBtn" type="button" class="btn btn-ghost" style="background: #ffffff; border: 1px solid #bef264; color: #365314; flex-shrink: 0;">
          🔄 รีเฟรช
        </button>
      </div>

      <!-- Simple Main Card -->
      <form id="configForm" class="card">
        <label>วันนี้ไลฟ์ไหม?</label>
        <div class="mode-grid">
          <button type="button" id="modeNormalBtn" class="mode-btn normal">
            <span class="emoji">✅</span>
            <span class="title">ไลฟ์ปกติ (อัตโนมัติ)</span>
            <span class="sub">ดึงลิงก์จาก YouTube เอง</span>
          </button>
          <button type="button" id="modeOffBtn" class="mode-btn dayoff">
            <span class="emoji">🌙</span>
            <span class="title">วันนี้งดไลฟ์</span>
            <span class="sub">แจ้งลูกค้าว่าหยุดวันนี้</span>
          </button>
        </div>

        <div class="field">
          <label for="scheduleInput">รอบไลฟ์ถัดไป (เลือกกดได้เลย)</label>
          <input id="scheduleInput" type="text" maxlength="160" placeholder="เช่น พรุ่งนี้ 19:00 น. (ไม่กรอกก็ได้)" />
          <div class="chips">
            <button type="button" class="chip" data-schedule="วันนี้ 19:00 น.">วันนี้ 19:00 น.</button>
            <button type="button" class="chip" data-schedule="พรุ่งนี้ 19:00 น.">พรุ่งนี้ 19:00 น.</button>
            <button type="button" class="chip" data-schedule="พรุ่งนี้ 20:00 น.">พรุ่งนี้ 20:00 น.</button>
            <button type="button" class="chip neutral" data-schedule="">ล้าง</button>
          </div>
        </div>

        <div id="announcementWrap" class="field">
          <label for="announcementInput">ข้อความแจ้งงดไลฟ์ (เลือกกดได้เลย)</label>
          <textarea id="announcementInput" maxlength="400" placeholder="พิมพ์ข้อความแจ้งลูกค้า..."></textarea>
          <div class="chips">
            <button type="button" class="chip" data-ann="วันนี้งดไลฟ์ 1 วันนะคะ เจอกันรอบหน้าค่า 🍋">งดไลฟ์ 1 วัน</button>
            <button type="button" class="chip" data-ann="วันนี้ติดธุระ งดไลฟ์นะคะ ยังกดดูย้อนหลังและเอฟได้เหมือนเดิมค่า 🛍️">ติดธุระ / เอฟย้อนหลังได้</button>
            <button type="button" class="chip" data-ann="วันนี้พัก 1 วันนะคะ ฝากของไว้ก่อนได้เลยค่า 📦">พัก 1 วัน</button>
          </div>

          <div style="margin-top: 14px; padding: 12px 14px; background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 14px;">
            <label style="margin-bottom: 6px; font-size: 0.94rem;">🖼️ รูปปกวันงดไลฟ์ (อัปโหลดจากมือถือได้เลย)</label>
            <input id="dayOffFileInput" type="file" accept="image/*" class="hidden" />
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button id="uploadDayOffBtn" type="button" class="btn btn-ghost" style="background: #ecfccb; color: #365314; border: 1px solid #bef264;">
                📷 เลือกรูปจากเครื่อง
              </button>
              <button id="resetDayOffBtn" type="button" class="btn btn-ghost">
                🔄 ใช้รูปงดไลฟ์เริ่มต้น
              </button>
            </div>
            <p id="dayOffCoverHint" class="hint" style="margin: 6px 0 0;">ใช้รูป "วันนี้งดไลฟ์นะคะ" เริ่มต้น — เลือกรูปเองได้และดูตัวอย่างด้านล่างทันที</p>
          </div>
        </div>

        <div class="toggle-row" style="margin-top: 4px; margin-bottom: 16px; padding: 12px 14px; background: #f8fafc; border-radius: 14px; border: 1px solid #e2e8f0;">
          <div>
            <strong style="font-size: 0.96rem;">🛒 รับเอฟจาก LINE เข้าแชท YouTube</strong>
            <div id="ytChatStatusHint" class="hint" style="margin: 2px 0 0;">ลูกค้าพิมพ์ "รับ 15" ใน LINE ➔ โพสต์เข้าแชทไลฟ์สดอัตโนมัติ</div>
          </div>
          <label class="switch" aria-label="เปิดรับเอฟจาก LINE เข้าแชท YouTube">
            <input id="lineCfToggle" type="checkbox" checked />
            <span class="slider"></span>
          </label>
        </div>

        <button id="saveBtn" class="btn btn-primary" type="submit">💾 บันทึกทันที</button>
        <p id="updatedAtText" class="meta-footer"></p>
      </form>

      <!-- LINE Customer Nickname Pairing Card -->
      <section class="card">
        <div class="toggle-row" style="margin-bottom: 8px;">
          <div>
            <h2 style="margin: 0; font-size: 1.05rem;">👥 จับคู่ชื่อลูกค้า LINE</h2>
            <p class="hint" style="margin: 2px 0 0;">เฉพาะลูกค้าที่จับคู่ชื่อแล้วเท่านั้นที่จะส่งจองเข้าแชท YouTube อัตโนมัติ</p>
          </div>
          <button id="refreshCustomersBtn" type="button" class="btn btn-ghost">🔄 โหลด</button>
        </div>

        <input id="customerSearchInput" type="text" placeholder="🔍 ค้นหาชื่อ LINE หรือชื่อเล่น..." style="padding: 11px 13px; font-size: 0.95rem;" />

        <div class="chips" style="margin-top: 10px;">
          <button type="button" class="chip active-filter" data-cfilter="all">ทั้งหมด (<span id="countAll">0</span>)</button>
          <button type="button" class="chip neutral" data-cfilter="unmapped">รอจับคู่ (<span id="countUnmapped">0</span>)</button>
          <button type="button" class="chip neutral" data-cfilter="mapped">จับคู่แล้ว (<span id="countMapped">0</span>)</button>
        </div>

        <div id="customersList"></div>
      </section>

      <!-- Live Preview -->
      <section class="card">
        <h2 style="margin: 0 0 12px; font-size: 1.02rem;">ตัวอย่างการ์ดที่ลูกค้าจะเห็นใน LINE</h2>
        <div class="flex-preview">
          <img id="previewHero" class="flex-preview-hero" alt="รูปปก Flex Message" />
          <div class="flex-preview-body">
            <span id="previewBadge" class="flex-badge"></span>
            <p id="previewHeadline" class="flex-headline"></p>
            <div id="previewSchedule" class="flex-schedule hidden"></div>
            <p id="previewAnnouncement" class="flex-announcement hidden"></p>
            <div id="previewCta" class="flex-cta"></div>
          </div>
        </div>
      </section>

      <!-- Collapsible Advanced Settings -->
      <details class="advanced">
        <summary>
          <span>⚙️ ตั้งค่าเพิ่มเติม (Facebook / TikTok / รูปปก / Webhook)</span>
          <span>▾</span>
        </summary>

        <div class="toggle-row">
          <div>
            <strong style="font-size: 0.94rem;">ซิงค์จาก YouTube อัตโนมัติ</strong>
            <div class="hint" style="margin: 0;">ปิดเฉพาะวันที่จะไลฟ์ผ่าน Facebook / TikTok</div>
          </div>
          <label class="switch">
            <input id="autoYouTubeToggle" type="checkbox" checked />
            <span class="slider"></span>
          </label>
        </div>

        <div class="field">
          <label for="liveUrlInput" style="font-size: 0.92rem;">ลิงก์ไลฟ์สดแบบกรอกเอง (กรณี Facebook / TikTok)</label>
          <input id="liveUrlInput" type="url" placeholder="https://..." />
        </div>

        <div class="field">
          <label for="coverUrlInput" style="font-size: 0.92rem;">ลิงก์รูปปก Flex Message (HTTPS)</label>
          <input id="coverUrlInput" type="url" placeholder="https://..." />
        </div>

        <label style="font-size: 0.88rem; margin-bottom: 6px;">LINE Webhook URL</label>
        <div class="webhook-box">
          <code id="webhookUrlCode"></code>
          <button id="copyWebhookBtn" type="button" class="btn btn-ghost">คัดลอก</button>
        </div>
      </details>
    </main>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const SHOP_NAME = ${JSON.stringify(shopName)};
    const loginView = document.getElementById('loginView');
    const adminView = document.getElementById('adminView');
    const logoutBtn = document.getElementById('logoutBtn');
    const loginForm = document.getElementById('loginForm');
    const pinInput = document.getElementById('pinInput');
    const configForm = document.getElementById('configForm');
    const modeNormalBtn = document.getElementById('modeNormalBtn');
    const modeOffBtn = document.getElementById('modeOffBtn');
    const announcementWrap = document.getElementById('announcementWrap');
    const autoYouTubeToggle = document.getElementById('autoYouTubeToggle');
    const lineCfToggle = document.getElementById('lineCfToggle');
    const ytChatStatusHint = document.getElementById('ytChatStatusHint');
    const ytStatusBox = document.getElementById('ytStatusBox');
    const liveUrlInput = document.getElementById('liveUrlInput');
    const scheduleInput = document.getElementById('scheduleInput');
    const announcementInput = document.getElementById('announcementInput');
    const coverUrlInput = document.getElementById('coverUrlInput');
    const dayOffFileInput = document.getElementById('dayOffFileInput');
    const uploadDayOffBtn = document.getElementById('uploadDayOffBtn');
    const resetDayOffBtn = document.getElementById('resetDayOffBtn');
    const dayOffCoverHint = document.getElementById('dayOffCoverHint');
    const updatedAtText = document.getElementById('updatedAtText');
    const webhookUrlCode = document.getElementById('webhookUrlCode');
    const customersListEl = document.getElementById('customersList');
    const customerSearchInput = document.getElementById('customerSearchInput');

    let currentStatus = 'upcoming';
    let defaultCoverUrl = '';
    let defaultDayOffCoverUrl = location.origin + '/media/dayoff-default.jpg';
    let dayOffCoverUrl = '';
    let youtubeState = null;
    let allCustomers = [];
    let allNicknames = [];
    let customerFilter = 'all';
    let toastTimer = null;

    function showToast(msg, type = '') {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.className = 'toast show ' + type;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.className = 'toast'; }, 2600);
    }

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function setSimpleMode(isDayOff) {
      currentStatus = isDayOff ? 'off' : (autoYouTubeToggle.checked ? 'upcoming' : (liveUrlInput.value.trim() ? 'live' : 'upcoming'));
      modeNormalBtn.classList.toggle('active', !isDayOff);
      modeOffBtn.classList.toggle('active', isDayOff);
      announcementWrap.classList.toggle('hidden', !isDayOff && autoYouTubeToggle.checked);
      if (isDayOff && !announcementInput.value.trim()) {
        announcementInput.value = 'วันนี้งดไลฟ์ 1 วันนะคะ เจอกันรอบหน้าค่า 🍋';
      }
      renderPreview();
    }

    function renderYouTubeStatusBox() {
      if (!youtubeState) {
        ytStatusBox.innerHTML = '<strong>YouTube @Manowzab</strong><span>กดรีเฟรชเพื่อเช็กสถานะล่าสุด</span>';
        return;
      }
      const checked = new Date(youtubeState.checkedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      const replaysCount = (youtubeState.recentReplays || []).length;
      if (youtubeState.isLive && youtubeState.liveVideo) {
        ytStatusBox.innerHTML =
          '<strong style="color:#dc2626;">🔴 กำลังไลฟ์สดบน YouTube!</strong>' +
          '<span>เช็กเมื่อ ' + checked + ' • ย้อนหลัง ' + replaysCount + ' คลิป</span>';
      } else {
        ytStatusBox.innerHTML =
          '<strong style="color:#365314;">📼 พร้อมส่งคลิปย้อนหลังล่าสุด (' + replaysCount + ' คลิป)</strong>' +
          '<span>อัปเดตอัตโนมัติเมื่อ ' + checked + '</span>';
      }
    }

    function renderPreview() {
      const autoOn = autoYouTubeToggle.checked;
      const isOff = currentStatus === 'off';
      const schedule = scheduleInput.value.trim();
      const announcement = announcementInput.value.trim();
      const manualUrl = liveUrlInput.value.trim();
      const manualCover = coverUrlInput.value.trim() || defaultCoverUrl;

      const latestReplay = youtubeState && youtubeState.recentReplays && youtubeState.recentReplays[0];
      const isAutoLive = autoOn && !isOff && youtubeState && youtubeState.isLive && youtubeState.liveVideo;
      const isAutoReplay = autoOn && !isOff && !isAutoLive && latestReplay;

      const hero = document.getElementById('previewHero');
      const badge = document.getElementById('previewBadge');
      const headline = document.getElementById('previewHeadline');
      const cta = document.getElementById('previewCta');
      const annEl = document.getElementById('previewAnnouncement');

      let subText = announcement;

      if (isOff) {
        hero.src = dayOffCoverUrl || defaultDayOffCoverUrl;
        badge.textContent = '🌙 วันนี้งดไลฟ์นะคะ';
        badge.style.background = '#475569';
        headline.textContent = 'แจ้งข่าวจากร้าน' + SHOP_NAME;
        cta.textContent = (manualUrl || latestReplay) ? 'ดูไลฟ์ย้อนหลังล่าสุด ▶️' : 'ไม่มีปุ่มลิงก์';
        cta.style.background = (manualUrl || latestReplay) ? '#475569' : '#94a3b8';
      } else if (isAutoLive) {
        hero.src = youtubeState.liveVideo.thumbnailUrl;
        badge.textContent = '● กำลังไลฟ์สดอยู่ตอนนี้!';
        badge.style.background = '#dc2626';
        headline.textContent = youtubeState.liveVideo.title;
        subText = '';
        cta.textContent = 'เข้าชมไลฟ์สดเลย 🎬';
        cta.style.background = '#65a30d';
      } else if (isAutoReplay) {
        hero.src = latestReplay.thumbnailUrl;
        badge.textContent = '📼 ไลฟ์ล่าสุดจบแล้ว (ดูย้อนหลังได้)';
        badge.style.background = '#d97706';
        headline.textContent = latestReplay.title;
        subText = 'ยังเอฟย้อนหลังได้นะคะ พิมพ์วันที่ไลฟ์ + เบอร์สินค้าส่งในแชทได้เลยค่า 🍋';
        cta.textContent = 'ดูไลฟ์ย้อนหลังล่าสุด ▶️';
        cta.style.background = '#d97706';
      } else {
        hero.src = manualCover || (location.origin + '/media/live-default.jpg');
        badge.textContent = manualUrl ? '● กำลังไลฟ์สดอยู่ตอนนี้!' : '⏰ แจ้งเวลารอบถัดไป';
        badge.style.background = manualUrl ? '#dc2626' : '#d97706';
        headline.textContent = manualUrl ? ('ร้าน' + SHOP_NAME + ' เปิดไลฟ์แล้วค่า 🔥') : 'เตรียมตัวเจอกันรอบหน้า! 🍋';
        cta.textContent = manualUrl ? 'เข้าชมไลฟ์สดเลย 🎬' : 'เปิดช่องไลฟ์สดล่าสุด';
        cta.style.background = manualUrl ? '#65a30d' : '#ca8a04';
      }

      const scheduleEl = document.getElementById('previewSchedule');
      if (schedule) {
        scheduleEl.textContent = (isAutoLive ? '📌 รอบไลฟ์: ' : '🗓️ รอบถัดไป: ') + schedule;
        scheduleEl.classList.remove('hidden');
      } else {
        scheduleEl.classList.add('hidden');
      }

      if (subText) {
        annEl.textContent = subText;
        annEl.classList.remove('hidden');
      } else {
        annEl.classList.add('hidden');
      }
    }

    function updateDayOffCoverHint() {
      dayOffCoverHint.textContent = dayOffCoverUrl
        ? '✅ ใช้รูปปกงดไลฟ์ที่คุณอัปโหลดเอง (กด "บันทึกทันที" เพื่อใช้งานจริง)'
        : 'ใช้รูป "วันนี้งดไลฟ์นะคะ" เริ่มต้น — เลือกรูปเองได้และดูตัวอย่างด้านล่างทันที';
    }

    function applyDataToForm(cfg, webhookUrl, yt, ytChatReady, defaultDayOffUrl) {
      youtubeState = yt || youtubeState;
      defaultCoverUrl = cfg.coverImageUrl || '';
      if (defaultDayOffUrl) defaultDayOffCoverUrl = defaultDayOffUrl;
      dayOffCoverUrl = cfg.dayOffCoverUrl || '';
      updateDayOffCoverHint();
      autoYouTubeToggle.checked = cfg.autoYouTube !== false;
      lineCfToggle.checked = cfg.lineCfToYouTubeEnabled !== false;
      if (typeof ytChatReady === 'boolean') {
        ytChatStatusHint.textContent = ytChatReady
          ? '✅ เชื่อมต่อบัญชีแอดมิน YouTube แล้ว (ทำงานเฉพาะตอนไลฟ์สด)'
          : '⚠️ ยังไม่ได้เชื่อมต่อ YouTube OAuth (รัน npm run youtube:auth ก่อน)';
      }
      liveUrlInput.value = cfg.liveUrl || '';
      scheduleInput.value = cfg.scheduleText || '';
      announcementInput.value = cfg.announcement || '';
      coverUrlInput.value = cfg.coverImageUrl || '';
      webhookUrlCode.textContent = webhookUrl || (location.origin + '/webhook');
      if (cfg.updatedAt && !cfg.updatedAt.startsWith('1970')) {
        updatedAtText.textContent = 'บันทึกล่าสุด: ' + new Date(cfg.updatedAt).toLocaleString('th-TH');
      } else {
        updatedAtText.textContent = 'ระบบกำลังทำงานอัตโนมัติจาก YouTube (@Manowzab)';
      }
      renderYouTubeStatusBox();
      setSimpleMode(cfg.status === 'off');
    }

    async function loadSession() {
      try {
        const res = await fetch('/api/config', { credentials: 'same-origin' });
        if (res.ok) {
          const data = await res.json();
          loginView.classList.add('hidden');
          adminView.classList.remove('hidden');
          logoutBtn.classList.remove('hidden');
          applyDataToForm(data.config, data.webhookUrl, data.youtubeState, data.youtubeChatReady, data.defaultDayOffCoverUrl);
          loadCustomers();
          return;
        }
      } catch (_) {}
      loginView.classList.remove('hidden');
      adminView.classList.add('hidden');
      logoutBtn.classList.add('hidden');
    }

    async function saveConfigNow() {
      const btn = document.getElementById('saveBtn');
      btn.disabled = true;
      btn.textContent = 'กำลังบันทึก...';
      try {
        const isOff = currentStatus === 'off';
        const statusToSave = isOff
          ? 'off'
          : (autoYouTubeToggle.checked ? 'upcoming' : (liveUrlInput.value.trim() ? 'live' : 'upcoming'));

        const res = await fetch('/api/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            autoYouTube: autoYouTubeToggle.checked,
            lineCfToYouTubeEnabled: lineCfToggle.checked,
            status: statusToSave,
            liveUrl: liveUrlInput.value.trim(),
            scheduleText: scheduleInput.value.trim(),
            announcement: announcementInput.value.trim(),
            coverImageUrl: coverUrlInput.value.trim(),
            dayOffCoverUrl: dayOffCoverUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) await loadSession();
          showToast(data.error || 'บันทึกไม่สำเร็จ', 'error');
          return;
        }
        applyDataToForm(data.config, webhookUrlCode.textContent, youtubeState);
        showToast('✅ บันทึกเรียบร้อย! อัปเดตใน LINE ทันที', 'success');
      } catch (_) {
        showToast('เชื่อมต่อไม่สำเร็จ', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '💾 บันทึกทันที';
      }
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('loginSubmit');
      btn.disabled = true;
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ pin: pinInput.value }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'รหัส PIN ไม่ถูกต้อง', 'error');
          return;
        }
        pinInput.value = '';
        showToast('เข้าสู่ระบบแล้ว', 'success');
        await loadSession();
      } catch (_) {
        showToast('เชื่อมต่อไม่สำเร็จ', 'error');
      } finally {
        btn.disabled = false;
      }
    });

    logoutBtn.addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      showToast('ออกจากระบบแล้ว');
      await loadSession();
    });

    document.getElementById('syncYtBtn').addEventListener('click', async () => {
      const btn = document.getElementById('syncYtBtn');
      btn.disabled = true;
      btn.textContent = 'กำลังเช็ก...';
      try {
        const res = await fetch('/api/sync-youtube', { method: 'POST', credentials: 'same-origin' });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'รีเฟรชไม่สำเร็จ', 'error');
          return;
        }
        youtubeState = data.youtubeState;
        renderYouTubeStatusBox();
        renderPreview();
        showToast('✅ อัปเดตจาก YouTube แล้ว!', 'success');
      } catch (_) {
        showToast('เชื่อมต่อไม่สำเร็จ', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '🔄 รีเฟรช';
      }
    });

    modeNormalBtn.addEventListener('click', () => setSimpleMode(false));
    modeOffBtn.addEventListener('click', () => setSimpleMode(true));

    document.querySelectorAll('[data-schedule]').forEach((chip) => {
      chip.addEventListener('click', () => {
        scheduleInput.value = chip.dataset.schedule || '';
        renderPreview();
      });
    });

    document.querySelectorAll('[data-ann]').forEach((chip) => {
      chip.addEventListener('click', () => {
        announcementInput.value = chip.dataset.ann || '';
        renderPreview();
      });
    });

    configForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveConfigNow();
    });

    autoYouTubeToggle.addEventListener('change', () => setSimpleMode(currentStatus === 'off'));
    [liveUrlInput, scheduleInput, announcementInput, coverUrlInput].forEach((el) => {
      el.addEventListener('input', renderPreview);
    });

    document.getElementById('copyWebhookBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(webhookUrlCode.textContent);
        showToast('คัดลอก Webhook URL แล้ว', 'success');
      } catch (_) {}
    });

    async function loadCustomers() {
      try {
        const res = await fetch('/api/customers', { credentials: 'same-origin' });
        if (!res.ok) return;
        const data = await res.json();
        allCustomers = Array.isArray(data.customers) ? data.customers : [];
        allNicknames = Array.isArray(data.nicknames) ? data.nicknames : [];
        renderCustomers();
      } catch (_) {}
    }

    function getMatchingNicknames(query) {
      const q = (query || '').trim().toLowerCase();
      if (!q || allNicknames.length === 0) return [];
      const starts = [];
      const contains = [];
      for (const name of allNicknames) {
        const lower = name.toLowerCase();
        if (lower.startsWith(q)) starts.push(name);
        else if (lower.includes(q)) contains.push(name);
      }
      return starts.concat(contains).slice(0, 8);
    }

    function renderCustomers() {
      const q = (customerSearchInput.value || '').trim().toLowerCase();
      const mappedCount = allCustomers.filter((c) => Boolean(c.mappedNickname)).length;
      const unmappedCount = allCustomers.length - mappedCount;
      document.getElementById('countAll').textContent = String(allCustomers.length);
      document.getElementById('countMapped').textContent = String(mappedCount);
      document.getElementById('countUnmapped').textContent = String(unmappedCount);

      const filtered = allCustomers.filter((c) => {
        if (customerFilter === 'mapped' && !c.mappedNickname) return false;
        if (customerFilter === 'unmapped' && c.mappedNickname) return false;
        if (q) {
          const hay = ((c.lineDisplayName || '') + ' ' + (c.mappedNickname || '') + ' ' + (c.lastMessage || '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        customersListEl.innerHTML =
          '<p class="hint" style="text-align:center; padding: 14px 0 4px;">' +
          (allCustomers.length === 0
            ? 'ยังไม่มีลูกค้าทักเข้า LINE OA — พอลูกค้าทักมา รายชื่อจะขึ้นตรงนี้ให้จับคู่อัตโนมัติค่ะ'
            : 'ไม่พบรายชื่อที่ค้นหา') +
          '</p>';
        return;
      }

      customersListEl.innerHTML = filtered.map((c) => {
        const isMapped = Boolean(c.mappedNickname);
        return (
          '<div class="customer-row ' + (isMapped ? 'mapped' : '') + '">' +
            '<div class="customer-top">' +
              '<span class="customer-name">LINE: ' + escapeHtml(c.lineDisplayName) + '</span>' +
              '<div style="display:flex; align-items:center; gap:6px;">' +
                '<span class="customer-badge ' + (isMapped ? 'ok' : 'wait') + '">' +
                  (isMapped ? '✅ จับคู่แล้ว' : '⏳ ยังไม่จับคู่') +
                '</span>' +
                '<button type="button" class="btn-del" data-uid-del="' + escapeHtml(c.userId) + '" data-uname="' + escapeHtml(c.lineDisplayName) + '">🗑️ ลบ</button>' +
              '</div>' +
            '</div>' +
            (c.lastMessage ? '<div class="customer-msg">ข้อความล่าสุด: "' + escapeHtml(c.lastMessage) + '"</div>' : '') +
            '<div class="customer-edit">' +
              '<div class="customer-input-wrap">' +
                '<input type="text" autocomplete="off" data-uid-input="' + escapeHtml(c.userId) + '" value="' + escapeHtml(c.mappedNickname || '') + '" placeholder="พิมพ์ชื่อเล่นใน manowzab-v4..." />' +
                '<div class="ac-list hidden" data-uid-ac="' + escapeHtml(c.userId) + '"></div>' +
              '</div>' +
              '<button type="button" class="btn btn-primary" style="width:auto;" data-uid-save="' + escapeHtml(c.userId) + '">บันทึก</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      // Wire autocomplete for every customer nickname input
      customersListEl.querySelectorAll('[data-uid-input]').forEach((input) => {
        const uid = input.dataset.uidInput;
        const acBox = customersListEl.querySelector('[data-uid-ac="' + CSS.escape(uid) + '"]');
        if (!acBox) return;

        const showMatches = () => {
          const matches = getMatchingNicknames(input.value);
          if (matches.length === 0) {
            acBox.classList.add('hidden');
            acBox.innerHTML = '';
            return;
          }
          acBox.innerHTML = matches
            .map((name) => '<div class="ac-item" data-ac-val="' + escapeHtml(name) + '">' + escapeHtml(name) + '</div>')
            .join('');
          acBox.classList.remove('hidden');

          acBox.querySelectorAll('.ac-item').forEach((item) => {
            item.addEventListener('pointerdown', (ev) => {
              ev.preventDefault();
              input.value = item.dataset.acVal || '';
              acBox.classList.add('hidden');
            });
          });
        };

        input.addEventListener('input', showMatches);
        input.addEventListener('focus', showMatches);
        input.addEventListener('blur', () => {
          setTimeout(() => acBox.classList.add('hidden'), 150);
        });
      });

      // Wire save buttons
      customersListEl.querySelectorAll('[data-uid-save]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const uid = btn.dataset.uidSave;
          const input = customersListEl.querySelector('[data-uid-input="' + CSS.escape(uid) + '"]');
          const mappedNickname = input ? input.value.trim() : '';
          btn.disabled = true;
          btn.textContent = '...';
          try {
            const res = await fetch('/api/customers', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ userId: uid, mappedNickname }),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data.error || 'บันทึกไม่สำเร็จ', 'error');
              return;
            }
            const idx = allCustomers.findIndex((x) => x.userId === uid);
            if (idx !== -1) allCustomers[idx] = data.customer;
            if (data.customer.mappedNickname && !allNicknames.includes(data.customer.mappedNickname)) {
              allNicknames.push(data.customer.mappedNickname);
            }
            renderCustomers();
            showToast(
              data.customer.mappedNickname
                ? '✅ จับคู่ชื่อ "' + data.customer.mappedNickname + '" แล้ว!'
                : 'ยกเลิกการจับคู่แล้ว (จะไม่ส่งเข้าไลฟ์อัตโนมัติ)',
              'success',
            );
          } catch (_) {
            showToast('เชื่อมต่อไม่สำเร็จ', 'error');
          } finally {
            btn.disabled = false;
            btn.textContent = 'บันทึก';
          }
        });
      });

      // Wire delete buttons
      customersListEl.querySelectorAll('[data-uid-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const uid = btn.dataset.uidDel;
          const uname = btn.dataset.uname || 'ลูกค้านี้';
          if (!confirm('ลบ "' + uname + '" ออกจากรายการจับคู่?\\n(ระบบจะไม่ส่งจองให้คนนี้ในไลฟ์สด)')) {
            return;
          }
          btn.disabled = true;
          try {
            const res = await fetch('/api/customers?userId=' + encodeURIComponent(uid), {
              method: 'DELETE',
              credentials: 'same-origin',
            });
            if (!res.ok) {
              showToast('ลบไม่สำเร็จ', 'error');
              return;
            }
            allCustomers = allCustomers.filter((x) => x.userId !== uid);
            renderCustomers();
            showToast('🗑️ ลบรายชื่อออกแล้ว', 'success');
          } catch (_) {
            showToast('เชื่อมต่อไม่สำเร็จ', 'error');
          }
        });
      });
    }

    document.getElementById('refreshCustomersBtn').addEventListener('click', async () => {
      await loadCustomers();
      showToast('โหลดรายชื่อลูกค้าล่าสุดแล้ว');
    });

    customerSearchInput.addEventListener('input', renderCustomers);

    document.querySelectorAll('[data-cfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        customerFilter = btn.dataset.cfilter || 'all';
        document.querySelectorAll('[data-cfilter]').forEach((b) => {
          b.classList.toggle('active-filter', b === btn);
          b.classList.toggle('neutral', b !== btn);
        });
        renderCustomers();
      });
    });

    async function resizeImageToJpegBlob(file) {
      const bitmap = await createImageBitmap(file);
      const maxW = 1200;
      const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx2d = canvas.getContext('2d');
      ctx2d.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('แปลงรูปไม่สำเร็จ'))),
          'image/jpeg',
          0.86,
        );
      });
    }

    uploadDayOffBtn.addEventListener('click', () => dayOffFileInput.click());

    dayOffFileInput.addEventListener('change', async () => {
      const file = dayOffFileInput.files && dayOffFileInput.files[0];
      if (!file) return;
      uploadDayOffBtn.disabled = true;
      uploadDayOffBtn.textContent = 'กำลังอัปโหลด...';
      try {
        const jpegBlob = await resizeImageToJpegBlob(file);
        const res = await fetch('/api/upload-cover', {
          method: 'POST',
          headers: { 'Content-Type': 'image/jpeg' },
          credentials: 'same-origin',
          body: jpegBlob,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          showToast(data.error || 'อัปโหลดรูปไม่สำเร็จ', 'error');
          return;
        }
        dayOffCoverUrl = data.url;
        updateDayOffCoverHint();
        renderPreview();
        showToast('✅ อัปโหลดรูปปกแล้ว! ดูตัวอย่างด้านล่างแล้วกด "บันทึกทันที"', 'success');
      } catch (_) {
        showToast('ไม่สามารถอ่านหรืออัปโหลดรูปนี้ได้', 'error');
      } finally {
        dayOffFileInput.value = '';
        uploadDayOffBtn.disabled = false;
        uploadDayOffBtn.textContent = '📷 เลือกรูปจากเครื่อง';
      }
    });

    resetDayOffBtn.addEventListener('click', () => {
      dayOffCoverUrl = '';
      updateDayOffCoverHint();
      renderPreview();
      showToast('สลับกลับไปใช้รูปงดไลฟ์เริ่มต้นแล้ว (กดบันทึกเพื่อยืนยัน)');
    });

    loadSession();
  </script>
</body>
</html>`;
}
