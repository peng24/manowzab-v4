#!/usr/bin/env node
/**
 * Create, upload image, and set Default Rich Menu (2500x843 px, 3 buttons)
 * for Manowzab LINE OA via LINE Messaging API.
 *
 * All 3 buttons use `type: "message"` so clicking them triggers the free
 * Reply Token webhook (0 broadcast quota used).
 *
 * Usage:
 *   LINE_CHANNEL_ACCESS_TOKEN=xxx node scripts/setup-rich-menu.mjs
 *   (or place LINE_CHANNEL_ACCESS_TOKEN in .env / .dev.vars)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(filename) {
  const fullPath = path.join(ROOT_DIR, filename);
  if (!fs.existsSync(fullPath)) return;
  const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile('.env');
loadEnvFile('.dev.vars');

const TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
if (!TOKEN) {
  console.error('❌ Missing LINE_CHANNEL_ACCESS_TOKEN (set in .env, .dev.vars, or environment)');
  process.exit(1);
}

const IMAGE_PATH = path.resolve(
  ROOT_DIR,
  process.env.RICH_MENU_IMAGE || 'assets/rich-menu.png',
);

if (!fs.existsSync(IMAGE_PATH)) {
  console.error(`❌ Rich Menu image not found at: ${IMAGE_PATH}`);
  console.error('   Run: npm run rich-menu:image');
  process.exit(1);
}

const imageBytes = fs.readFileSync(IMAGE_PATH);
if (imageBytes.length > 1024 * 1024) {
  console.error(
    `❌ Rich Menu image is ${(imageBytes.length / 1024).toFixed(1)} KB (LINE limit is 1024 KB)`,
  );
  process.exit(1);
}

const contentType = IMAGE_PATH.toLowerCase().endsWith('.jpg') ||
  IMAGE_PATH.toLowerCase().endsWith('.jpeg')
  ? 'image/jpeg'
  : 'image/png';

const richMenuPayload = {
  size: {
    width: 2500,
    height: 843,
  },
  selected: true,
  name: 'Manowzab Main Menu (3 Buttons)',
  chatBarText: 'เมนูมะนาวแซ่บ',
  areas: [
    {
      bounds: { x: 0, y: 0, width: 833, height: 843 },
      action: {
        type: 'message',
        label: 'เข้าชมไลฟ์สด',
        text: 'เข้าชมไลฟ์สด',
      },
    },
    {
      bounds: { x: 833, y: 0, width: 833, height: 843 },
      action: {
        type: 'message',
        label: 'ค่าส่ง & กติกา',
        text: 'ค่าส่ง & กติกา',
      },
    },
    {
      bounds: { x: 1666, y: 0, width: 834, height: 843 },
      action: {
        type: 'message',
        label: 'เอฟย้อนหลัง / ฝากของ',
        text: 'เอฟย้อนหลัง / ฝากของ',
      },
    },
  ],
};

async function lineRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`LINE API ${res.status} ${url}: ${text}`);
  }
  return text ? JSON.parse(text) : {};
}

async function main() {
  console.log('1) Creating Rich Menu object (2500x843 px, 3 buttons)...');
  const created = await lineRequest('https://api.line.me/v2/bot/richmenu', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(richMenuPayload),
  });
  const richMenuId = created.richMenuId;
  console.log(`   ✅ Created richMenuId: ${richMenuId}`);

  console.log(
    `2) Uploading image (${path.basename(IMAGE_PATH)}, ${(imageBytes.length / 1024).toFixed(1)} KB)...`,
  );
  await lineRequest(
    `https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`,
    {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: imageBytes,
    },
  );
  console.log('   ✅ Uploaded Rich Menu image');

  console.log('3) Setting as Default Rich Menu for all users...');
  await lineRequest(
    `https://api.line.me/v2/bot/user/all/richmenu/${richMenuId}`,
    {
      method: 'POST',
    },
  );
  console.log('   ✅ Set as Default Rich Menu successfully!');

  console.log('\n🎉 Done! Open your LINE OA chat to see the new 3-button Rich Menu.');
}

main().catch((err) => {
  console.error('❌ Failed to setup Rich Menu:', err.message);
  process.exit(1);
});
