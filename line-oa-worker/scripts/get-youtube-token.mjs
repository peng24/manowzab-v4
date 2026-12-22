#!/usr/bin/env node
/**
 * One-time helper to obtain a YouTube OAuth 2.0 Refresh Token
 * for posting Admin proxy bookings into YouTube Live Chat (`youtube.force-ssl`).
 *
 * Prerequisites:
 *   1. In Google Cloud Console -> APIs & Services -> Enable "YouTube Data API v3"
 *   2. OAuth consent screen -> Publish status: "In production" (so token won't expire in 7 days)
 *   3. Credentials -> Create OAuth 2.0 Client ID (type: Desktop app or Web app with
 *      redirect URI: http://localhost:8799/callback)
 *   4. Add YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET to `.env`
 *
 * Usage:
 *   npm run youtube:auth
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = 8799;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;

function loadEnvFile(filename) {
  const fullPath = path.join(ROOT_DIR, filename);
  if (!fs.existsSync(fullPath)) return;
  for (const rawLine of fs.readFileSync(fullPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile('.env');
loadEnvFile('.dev.vars');

const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID?.trim();
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET?.trim();

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ Missing YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET in .env');
  console.error('   Add both to line-oa-worker/.env and run `npm run youtube:auth` again.');
  process.exit(1);
}

const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.searchParams.set('client_id', CLIENT_ID);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/youtube.force-ssl');
authUrl.searchParams.set('access_type', 'offline');
authUrl.searchParams.set('prompt', 'consent');

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  if (reqUrl.pathname !== '/callback') {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const code = reqUrl.searchParams.get('code');
  const error = reqUrl.searchParams.get('error');
  if (error || !code) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Authorization failed: ${error || 'missing code'}`);
    server.close();
    process.exit(1);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.refresh_token) {
      throw new Error(JSON.stringify(data));
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>✅ เชื่อมต่อบัญชี YouTube สำเร็จแล้ว! ปิดหน้าต่างนี้แล้วกลับไปแจ้งในแชทได้เลยครับ</h2>');

    // Auto-save YOUTUBE_REFRESH_TOKEN into local .env (gitignored)
    const envPath = path.join(ROOT_DIR, '.env');
    let envText = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    if (/^YOUTUBE_REFRESH_TOKEN=/m.test(envText)) {
      envText = envText.replace(/^YOUTUBE_REFRESH_TOKEN=.*$/m, `YOUTUBE_REFRESH_TOKEN=${data.refresh_token}`);
    } else {
      envText = envText.replace(/\s*$/, '') + `\nYOUTUBE_REFRESH_TOKEN=${data.refresh_token}\n`;
    }
    fs.writeFileSync(envPath, envText, 'utf8');

    console.log('\n✅ Success! Saved YOUTUBE_REFRESH_TOKEN into .env automatically.');
    console.log('Next step: npx wrangler secret bulk .env');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Token exchange failed: ${err.message}`);
    console.error('❌ Token exchange failed:', err.message);
  } finally {
    server.close();
  }
});

server.listen(PORT, () => {
  console.log('\n🔐 Open this URL in your browser and sign in with your YouTube Admin account:\n');
  console.log(authUrl.toString());
  console.log(`\nWaiting for Google OAuth callback on ${REDIRECT_URI} ...`);
});
