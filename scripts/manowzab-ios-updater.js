// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: cloud-download-alt;

/**
 * 🍋 Manowzab Widget Installer / Auto-Updater (วางบน iPhone ครั้งเดียว)
 *
 * - กดรันเพื่อโหลด/อัปเดต Manowzab.js เวอร์ชันล่าสุดจาก GitHub อัตโนมัติ (ไม่ต้องก๊อปวางโค้ดยาว)
 * - คงไฟล์ความลับ manowzab-widget.config.json ไว้ในเครื่องอย่างปลอดภัย (ไม่ทับของเดิม)
 * - หากยังไม่มีไฟล์ manowzab-widget.config.json จะมีหน้าต่างให้กรอกสร้างไฟล์อัตโนมัติใน 10 วินาที
 */

const SCRIPT_NAME = "Manowzab";
const CONFIG_FILE = "manowzab-widget.config.json";
const SOURCE_URL =
  "https://raw.githubusercontent.com/peng24/manowzab-v4/main/scripts/manowzab-ios-widget.js";

function getFileManager() {
  try {
    return FileManager.iCloud();
  } catch (_) {
    return FileManager.local();
  }
}

async function runInstaller() {
  const fm = getFileManager();
  const dir = fm.documentsDirectory();
  const scriptPath = fm.joinPath(dir, SCRIPT_NAME + ".js");
  const configPath = fm.joinPath(dir, CONFIG_FILE);

  // 1. ดาวน์โหลดสคริปต์เวอร์ชันล่าสุดจาก GitHub
  const req = new Request(SOURCE_URL + "?t=" + String(Date.now()));
  req.timeoutInterval = 15;
  const code = await req.loadString();
  const status = req.response ? Number(req.response.statusCode) || 0 : 0;

  if (
    status < 200 ||
    status >= 300 ||
    code.indexOf("// Variables used by Scriptable.") !== 0 ||
    code.indexOf("function fetchWithAutoRetry") < 0
  ) {
    const errAlert = new Alert();
    errAlert.title = "อัปเดตไม่สำเร็จ";
    errAlert.message =
      "ไม่สามารถโหลดโค้ดจาก GitHub ได้ (HTTP " + String(status) + ")\nกรุณาตรวจว่า push ไฟล์ขึ้น branch main แล้ว";
    errAlert.addCancelAction("ตกลง");
    await errAlert.presentAlert();
    Script.complete();
    return;
  }

  fm.writeString(scriptPath, code);

  // 2. ตรวจไฟล์ manowzab-widget.config.json (ถ้ายังไม่มี ให้เลือกสร้างได้ทันที)
  if (!fm.fileExists(configPath)) {
    const setup = new Alert();
    setup.title = "✅ โหลด " + SCRIPT_NAME + ".js แล้ว";
    setup.message =
      "ยังไม่มีไฟล์ " + CONFIG_FILE + " ในโฟลเดอร์ Scriptable\nต้องการกรอกค่าเพื่อสร้างไฟล์ตอนนี้เลยไหม?";
    setup.addTextField("Firebase API Key (จาก .env)", "");
    setup.addTextField("Admin Email", "peng24@gmail.com");
    setup.addSecureTextField("Admin Password", "");
    setup.addAction("บันทึกไฟล์ Config");
    setup.addCancelAction("เดี๋ยววางไฟล์เองทีหลัง");

    const choice = await setup.presentAlert();
    if (choice === 0) {
      const apiKey = (setup.textFieldValue(0) || "").trim();
      const email = (setup.textFieldValue(1) || "").trim();
      const password = (setup.textFieldValue(2) || "").trim();
      if (apiKey && email && password) {
        const cfgObj = {
          FIREBASE_DATABASE_URL:
            "https://manowlive-chat-default-rtdb.asia-southeast1.firebasedatabase.app",
          FIREBASE_API_KEY: apiKey,
          ADMIN_EMAIL: email,
          ADMIN_PASSWORD: password,
          APP_URL: "https://peng24.github.io/manowzab-v4/",
        };
        fm.writeString(configPath, JSON.stringify(cfgObj, null, 2));
      }
    }
  }

  // 3. แจ้งสำเร็จพร้อมปุ่มเปิดใช้งานทันที
  const done = new Alert();
  done.title = "🍋 อัปเดตสำเร็จ!";
  done.message =
    "บันทึก " + SCRIPT_NAME + ".js เรียบร้อยแล้ว\nไฟล์ตั้งค่า: " + (fm.fileExists(configPath) ? "พบ " + CONFIG_FILE + " ✅" : "ยังไม่ได้วาง " + CONFIG_FILE);
  done.addAction("เปิด " + SCRIPT_NAME + " ทันที");
  done.addCancelAction("ปิด");

  const idx = await done.presentAlert();
  if (idx === 0 && typeof Safari !== "undefined") {
    Safari.open("scriptable:///run/" + encodeURIComponent(SCRIPT_NAME));
  }
  Script.complete();
}

if (typeof Script !== "undefined" && typeof Request !== "undefined") {
  runInstaller().catch(async (err) => {
    try {
      const a = new Alert();
      a.title = "เกิดข้อผิดพลาด";
      a.message = String(err?.message || err);
      a.addCancelAction("ตกลง");
      await a.presentAlert();
    } finally {
      Script.complete();
    }
  });
}
