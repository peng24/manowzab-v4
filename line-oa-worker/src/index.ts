import { renderAdminHtml } from './adminHtml';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  parseCookie,
  resolveSessionSecret,
  SESSION_COOKIE_NAME,
  timingSafeEqualString,
  verifySessionToken,
} from './auth';
import {
  filterUnseenCfItems,
  formatAdminYouTubeBooking,
  getLineUserDisplayName,
  parseLiveCfBooking,
} from './cfBooking';
import { loadLiveConfig, saveLiveConfig } from './config';
import {
  getNewCustomerState,
  markNewCustomer,
  markNewCustomerRuleSeen,
} from './customerState';
import {
  DEFAULT_DAYOFF_COVER_BASE64,
  DEFAULT_LIVE_COVER_BASE64,
} from './defaultDayOffCover';
import { buildReplyMessages, isRichMenuTap, matchKeywordCategory } from './keywords';
import { replyToLine, verifyLineSignature } from './line';
import {
  deleteLineCustomer,
  getLineCustomer,
  listLineCustomersSorted,
  loadNicknameCatalog,
  recordLineCustomerActivity,
  saveNicknameCatalog,
  setLineCustomerNickname,
} from './lineCustomers';
import type {
  LineWebhookBody,
  LineWebhookEvent,
  LiveConfig,
  YouTubeChannelState,
} from './types';
import {
  getFreshYouTubeState,
  loadCachedYouTubeState,
  shouldRunScheduledYouTubeSync,
  syncYouTubeStateToKV,
} from './youtube';
import {
  sendAdminBookingToYouTubeChat,
  type YouTubeOAuthCredentials,
} from './youtubeChat';

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function getEnvString(env: Env, key: string): string | undefined {
  const val = (env as unknown as Record<string, unknown>)[key];
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function getYouTubeOAuthCreds(env: Env): YouTubeOAuthCredentials | null {
  const clientId = getEnvString(env, 'YOUTUBE_CLIENT_ID');
  const clientSecret = getEnvString(env, 'YOUTUBE_CLIENT_SECRET');
  const refreshToken = getEnvString(env, 'YOUTUBE_REFRESH_TOKEN');
  if (!clientId || !clientSecret || !refreshToken) return null;
  return { clientId, clientSecret, refreshToken };
}

async function isAuthenticated(request: Request, env: Env): Promise<boolean> {
  const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE_NAME);
  const secret = resolveSessionSecret(
    getEnvString(env, 'SESSION_SECRET'),
    getEnvString(env, 'ADMIN_PIN'),
    getEnvString(env, 'LINE_CHANNEL_SECRET'),
  );
  return verifySessionToken(token, secret);
}

const COVER_IMAGE_PREFIX = 'manowzab:cover_img:';
const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB

function decodeBase64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function processLineEvents(
  events: LineWebhookEvent[],
  env: Env,
  origin: string,
): Promise<void> {
  const accessToken = getEnvString(env, 'LINE_CHANNEL_ACCESS_TOKEN');
  if (!accessToken) {
    console.error(JSON.stringify({ message: 'missing LINE_CHANNEL_ACCESS_TOKEN secret' }));
    return;
  }

  let cachedConfig: LiveConfig | null = null;
  let cachedYouTube: YouTubeChannelState | null | undefined = undefined;
  const shopName = env.SHOP_NAME || 'มะนาวแซ่บ';
  const channelId = getEnvString(env, 'YOUTUBE_CHANNEL_ID');
  const channelUrl = getEnvString(env, 'YOUTUBE_CHANNEL_URL');

  for (const event of events) {
    if (event.deliveryContext?.isRedelivery) continue;

    const userId = event.source?.userId;

    // Track newly added friends so rules auto-replies only trigger for new customers
    if (event.type === 'follow') {
      if (userId) {
        await markNewCustomer(env.MANOWZAB_KV, userId);
        const lineName = await getLineUserDisplayName(
          env.MANOWZAB_KV,
          userId,
          accessToken,
        );
        await recordLineCustomerActivity(env.MANOWZAB_KV, userId, lineName, '(เพิ่มเพื่อนใหม่)');
        console.log(
          JSON.stringify({
            message: 'line_new_customer_followed',
            hasUserId: true,
          }),
        );
      }
      continue;
    }

    if (event.type !== 'message') continue;

    // Record customer even when they send a sticker or image (e.g. payment slip)
    if (event.message?.type !== 'text') {
      if (userId) {
        const existing = await getLineCustomer(env.MANOWZAB_KV, userId);
        if (!existing) {
          const lineName = await getLineUserDisplayName(
            env.MANOWZAB_KV,
            userId,
            accessToken,
          );
          const label =
            event.message?.type === 'sticker'
              ? '(ส่งสติกเกอร์)'
              : event.message?.type === 'image'
                ? '(ส่งรูปภาพ)'
                : '(ส่งข้อความ)';
          await recordLineCustomerActivity(env.MANOWZAB_KV, userId, lineName, label);
        }
      }
      continue;
    }

    const text = event.message.text ?? '';

    // Discover & record LINE customers so the shop owner can pair their nicknames in /admin
    let customerRecord = userId
      ? await getLineCustomer(env.MANOWZAB_KV, userId)
      : null;

    const category = matchKeywordCategory(text);

    // If not a menu/info keyword, check for live CF booking (LINE OA -> YouTube Live Chat as Admin)
    if (!category) {
      const parsedItems = parseLiveCfBooking(text);

      // Always record new LINE customers or any customer who attempts a CF booking
      if (userId && (!customerRecord || parsedItems.length > 0)) {
        const lineName = await getLineUserDisplayName(
          env.MANOWZAB_KV,
          userId,
          accessToken,
        );
        customerRecord = await recordLineCustomerActivity(
          env.MANOWZAB_KV,
          userId,
          lineName,
          text,
        );
      }

      if (!event.replyToken || parsedItems.length === 0) continue;

      const ytCreds = getYouTubeOAuthCreds(env);
      if (!ytCreds) continue;

      if (!cachedConfig) {
        cachedConfig = await loadLiveConfig(env.MANOWZAB_KV, env.DEFAULT_COVER_URL);
      }
      if (cachedConfig.lineCfToYouTubeEnabled === false || cachedConfig.status === 'off') {
        continue;
      }

      if (cachedYouTube === undefined) {
        cachedYouTube = await getFreshYouTubeState(
          env.MANOWZAB_KV,
          channelId,
          fetch,
          ytCreds,
        );
      }
      if (!cachedYouTube?.isLive || !cachedYouTube.liveVideo?.videoId) {
        continue;
      }

      // STRICT RULE: Only auto-post to YouTube Live Chat if this LINE customer has been paired with a nickname in /admin
      const mappedNickname = customerRecord?.mappedNickname?.trim() || '';
      if (!mappedNickname) {
        console.log(
          JSON.stringify({
            message: 'line_cf_skipped_unmapped_customer',
            items: parsedItems,
          }),
        );
        continue;
      }

      const videoId = cachedYouTube.liveVideo.videoId;
      const dedupUserId = userId || 'anon';
      const unseenItems = await filterUnseenCfItems(
        env.MANOWZAB_KV,
        videoId,
        dedupUserId,
        parsedItems,
      );
      if (unseenItems.length === 0) {
        console.log(
          JSON.stringify({
            message: 'line_cf_dedup_skipped',
            videoId,
            items: parsedItems,
          }),
        );
        continue;
      }

      const ytChatText = formatAdminYouTubeBooking(unseenItems, mappedNickname);
      const postResult = await sendAdminBookingToYouTubeChat(
        env.MANOWZAB_KV,
        videoId,
        ytChatText,
        ytCreds,
      );

      console.log(
        JSON.stringify({
          message: 'line_cf_to_youtube_processed',
          videoId,
          items: unseenItems,
          mappedNickname,
          ytOk: postResult.ok,
          ytStatus: postResult.status,
          ytError: postResult.error,
        }),
      );

      if (postResult.ok) {
        await replyToLine(
          event.replyToken,
          [
            {
              type: 'text',
              text: `✅ ส่งคิวจองเบอร์ ${unseenItems.join(', ')} เข้าแชทไลฟ์สดให้แล้วค่ะ\nรอฟังแม่ค้าขานนะคะ 🍋`,
            },
          ],
          accessToken,
        );
      }
      continue;
    }

    // Record first-time customer even if they started by tapping a Rich Menu button
    if (userId && !customerRecord) {
      const lineName = await getLineUserDisplayName(
        env.MANOWZAB_KV,
        userId,
        accessToken,
      );
      await recordLineCustomerActivity(env.MANOWZAB_KV, userId, lineName, text);
    }

    if (!event.replyToken) continue;

    const richMenuTap = isRichMenuTap(text);
    let includeReplayGuide = true;

    if (category === 'shipping' || category === 'replay') {
      const newCustomer = await getNewCustomerState(env.MANOWZAB_KV, userId);
      const isUnseenNewCustomer = Boolean(
        newCustomer &&
          (category === 'shipping'
            ? !newCustomer.seenShipping
            : !newCustomer.seenReplay),
      );

      if (!richMenuTap) {
        // Free-text chat: only auto-reply rules to new customers who haven't seen them yet.
        // Returning customers (e.g. typing "โอนแล้วค่ะ", "ฝากของไว้ก่อน") get zero bot interruption!
        if (!isUnseenNewCustomer) {
          console.log(
            JSON.stringify({
              message: 'line_auto_reply_skipped_returning_customer',
              category,
            }),
          );
          continue;
        }
      } else if (category === 'replay') {
        // Rich Menu tap on "ดูย้อนหลัง": returning customers get clean 5-clip Carousel without repetitive text
        includeReplayGuide = isUnseenNewCustomer;
      }

      if (userId && newCustomer && isUnseenNewCustomer) {
        await markNewCustomerRuleSeen(env.MANOWZAB_KV, userId, newCustomer, category);
      }
    }

    if (!cachedConfig) {
      cachedConfig = await loadLiveConfig(env.MANOWZAB_KV, env.DEFAULT_COVER_URL);
    }

    if (
      (category === 'live' || category === 'replay') &&
      cachedConfig.autoYouTube !== false &&
      cachedYouTube === undefined
    ) {
      cachedYouTube = await getFreshYouTubeState(
        env.MANOWZAB_KV,
        channelId,
        fetch,
        getYouTubeOAuthCreds(env),
      );
    }

    const defaultDayOffCoverUrl = `${origin}/media/dayoff-default.jpg`;
    const messages = buildReplyMessages(
      category,
      cachedConfig,
      shopName,
      cachedYouTube ?? null,
      channelUrl,
      { includeReplayGuide, defaultDayOffCoverUrl },
    );
    const result = await replyToLine(event.replyToken, messages, accessToken);

    console.log(
      JSON.stringify({
        message: 'line_auto_reply_processed',
        category,
        richMenuTap: Boolean(richMenuTap),
        includeReplayGuide,
        autoYouTube: cachedConfig.autoYouTube,
        ytIsLive: cachedYouTube?.isLive ?? null,
        ok: result.ok,
        status: result.status,
        skipped: Boolean(result.skipped),
        error: result.error,
      }),
    );
  }
}

async function handleWebhook(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }

  const channelSecret = getEnvString(env, 'LINE_CHANNEL_SECRET');
  if (!channelSecret) {
    console.error(JSON.stringify({ message: 'missing LINE_CHANNEL_SECRET secret' }));
    return jsonResponse({ error: 'Server misconfigured' }, 500);
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-line-signature');
  const valid = await verifyLineSignature(rawBody, signature, channelSecret);
  if (!valid) {
    console.warn(JSON.stringify({ message: 'invalid_line_signature' }));
    return jsonResponse({ error: 'Invalid signature' }, 401);
  }

  let parsed: LineWebhookBody;
  try {
    parsed = JSON.parse(rawBody) as LineWebhookBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const events = Array.isArray(parsed.events) ? parsed.events : [];
  if (events.length > 0) {
    ctx.waitUntil(processLineEvents(events, env, url.origin));
  }

  return jsonResponse({ ok: true, received: events.length }, 200);
}

async function handleLogin(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }

  const adminPin = getEnvString(env, 'ADMIN_PIN');
  if (!adminPin) {
    return jsonResponse(
      { error: 'ยังไม่ได้ตั้งค่ารหัส ADMIN_PIN บน Cloudflare Workers' },
      500,
    );
  }

  let body: { pin?: unknown };
  try {
    body = (await request.json()) as { pin?: unknown };
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
  }

  const providedPin = typeof body.pin === 'string' ? body.pin.trim() : '';
  const matched = await timingSafeEqualString(providedPin, adminPin);
  if (!matched) {
    console.warn(JSON.stringify({ message: 'admin_login_failed' }));
    return jsonResponse({ error: 'รหัส PIN / รหัสผ่านไม่ถูกต้อง' }, 401);
  }

  const secret = resolveSessionSecret(
    getEnvString(env, 'SESSION_SECRET'),
    adminPin,
    getEnvString(env, 'LINE_CHANNEL_SECRET'),
  );
  const token = await createSessionToken(secret);
  const isSecure = url.protocol === 'https:';

  console.log(JSON.stringify({ message: 'admin_login_success' }));
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildSessionCookie(token, isSecure) },
  );
}

async function handleLogout(request: Request, url: URL): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': buildClearSessionCookie(url.protocol === 'https:') },
  );
}

async function handleConfig(request: Request, env: Env, url: URL): Promise<Response> {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, 401);
  }

  const channelId = getEnvString(env, 'YOUTUBE_CHANNEL_ID');

  if (request.method === 'GET') {
    const [config, youtubeState] = await Promise.all([
      loadLiveConfig(env.MANOWZAB_KV, env.DEFAULT_COVER_URL),
      getFreshYouTubeState(env.MANOWZAB_KV, channelId, fetch, getYouTubeOAuthCreds(env)),
    ]);
    return jsonResponse({
      ok: true,
      config,
      youtubeState,
      youtubeChatReady: Boolean(getYouTubeOAuthCreds(env)),
      defaultDayOffCoverUrl: `${url.origin}/media/dayoff-default.jpg`,
      webhookUrl: `${url.origin}/webhook`,
    });
  }

  if (request.method === 'PUT') {
    let payload: Partial<LiveConfig>;
    try {
      payload = (await request.json()) as Partial<LiveConfig>;
    } catch {
      return jsonResponse({ error: 'รูปแบบ JSON ไม่ถูกต้อง' }, 400);
    }

    const saved = await saveLiveConfig(
      env.MANOWZAB_KV,
      payload,
      env.DEFAULT_COVER_URL,
    );
    if (!saved.ok) {
      return jsonResponse({ error: saved.error }, 400);
    }

    console.log(
      JSON.stringify({
        message: 'live_config_updated',
        autoYouTube: saved.config.autoYouTube,
        status: saved.config.status,
        platform: saved.config.platform,
        hasLiveUrl: Boolean(saved.config.liveUrl),
      }),
    );
    return jsonResponse({ ok: true, config: saved.config });
  }

  return jsonResponse({ error: 'Method Not Allowed' }, 405);
}

async function handleSyncYouTube(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, 401);
  }

  const channelId = getEnvString(env, 'YOUTUBE_CHANNEL_ID');
  if (!channelId) {
    return jsonResponse({ error: 'ยังไม่ได้ตั้งค่า YOUTUBE_CHANNEL_ID' }, 400);
  }

  const youtubeState = await syncYouTubeStateToKV(
    env.MANOWZAB_KV,
    channelId,
    fetch,
    getYouTubeOAuthCreds(env),
  );
  console.log(
    JSON.stringify({
      message: 'youtube_manual_sync_done',
      isLive: youtubeState.isLive,
      replaysCount: youtubeState.recentReplays.length,
    }),
  );
  return jsonResponse({ ok: true, youtubeState });
}

async function handleCustomers(request: Request, env: Env, url: URL): Promise<Response> {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, 401);
  }

  if (request.method === 'GET') {
    const [customers, nicknames] = await Promise.all([
      listLineCustomersSorted(env.MANOWZAB_KV),
      loadNicknameCatalog(env.MANOWZAB_KV),
    ]);
    return jsonResponse({ ok: true, customers, nicknames });
  }

  if (request.method === 'PUT') {
    let body: { userId?: unknown; mappedNickname?: unknown };
    try {
      body = (await request.json()) as { userId?: unknown; mappedNickname?: unknown };
    } catch {
      return jsonResponse({ error: 'รูปแบบ JSON ไม่ถูกต้อง' }, 400);
    }

    const userId = typeof body.userId === 'string' ? body.userId : '';
    const mappedNickname =
      typeof body.mappedNickname === 'string' ? body.mappedNickname : '';

    const result = await setLineCustomerNickname(
      env.MANOWZAB_KV,
      userId,
      mappedNickname,
    );
    if (!result.ok) {
      return jsonResponse({ error: result.error }, 400);
    }

    console.log(
      JSON.stringify({
        message: 'line_customer_nickname_updated',
        isMapped: Boolean(result.record.mappedNickname),
      }),
    );
    return jsonResponse({ ok: true, customer: result.record });
  }

  if (request.method === 'DELETE') {
    let userId = url.searchParams.get('userId') || '';
    if (!userId) {
      try {
        const body = (await request.json()) as { userId?: unknown };
        userId = typeof body.userId === 'string' ? body.userId : '';
      } catch {
        // ignore
      }
    }

    const result = await deleteLineCustomer(env.MANOWZAB_KV, userId);
    if (!result.ok) {
      return jsonResponse({ error: result.error }, 400);
    }

    console.log(JSON.stringify({ message: 'line_customer_deleted' }));
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Method Not Allowed' }, 405);
}

async function handleNicknames(request: Request, env: Env): Promise<Response> {
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, 401);
  }

  if (request.method === 'GET') {
    const nicknames = await loadNicknameCatalog(env.MANOWZAB_KV);
    return jsonResponse({ ok: true, nicknames, count: nicknames.length });
  }

  if (request.method === 'PUT') {
    let body: { nicknames?: unknown };
    try {
      body = (await request.json()) as { nicknames?: unknown };
    } catch {
      return jsonResponse({ error: 'รูปแบบ JSON ไม่ถูกต้อง' }, 400);
    }

    if (!Array.isArray(body.nicknames)) {
      return jsonResponse({ error: 'nicknames ต้องเป็น array' }, 400);
    }

    const saved = await saveNicknameCatalog(env.MANOWZAB_KV, body.nicknames);
    console.log(
      JSON.stringify({
        message: 'nickname_catalog_synced',
        count: saved.length,
      }),
    );
    return jsonResponse({ ok: true, count: saved.length });
  }

  return jsonResponse({ error: 'Method Not Allowed' }, 405);
}

async function handleUploadCover(
  request: Request,
  env: Env,
  url: URL,
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, 401);
  }

  const contentType = (request.headers.get('Content-Type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
    return jsonResponse({ error: 'รองรับเฉพาะไฟล์รูป JPG, PNG หรือ WebP' }, 400);
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
    return jsonResponse({ error: 'ขนาดรูปภาพต้องไม่เกิน 1.5 MB' }, 400);
  }

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  await env.MANOWZAB_KV.put(`${COVER_IMAGE_PREFIX}${id}`, buffer, {
    metadata: { contentType },
  });

  const coverUrl = `${url.origin}/media/cover/${id}.${ext}`;
  console.log(
    JSON.stringify({
      message: 'dayoff_cover_uploaded',
      id,
      bytes: buffer.byteLength,
      contentType,
    }),
  );
  return jsonResponse({ ok: true, url: coverUrl });
}

async function handleServeMedia(path: string, env: Env): Promise<Response> {
  if (path === '/media/live-default.jpg') {
    const bytes = decodeBase64ToBytes(DEFAULT_LIVE_COVER_BASE64);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  if (path === '/media/dayoff-default.jpg') {
    const bytes = decodeBase64ToBytes(DEFAULT_DAYOFF_COVER_BASE64);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  const match = path.match(/^\/media\/cover\/([a-f0-9]{8,20})\.(jpg|png|webp)$/);
  if (!match) {
    return new Response('Not Found', { status: 404 });
  }

  const id = match[1];
  const ext = match[2];
  const buffer = await env.MANOWZAB_KV.get(`${COVER_IMAGE_PREFIX}${id}`, 'arrayBuffer');
  if (!buffer) {
    return new Response('Not Found', { status: 404 });
  }

  const contentType =
    ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/health') {
      return jsonResponse({
        ok: true,
        service: 'manowzab-line-oa',
        timestamp: new Date().toISOString(),
      });
    }

    if (path.startsWith('/media/')) {
      return handleServeMedia(path, env);
    }

    if (path === '/webhook') {
      return handleWebhook(request, env, ctx, url);
    }

    if (path === '/api/login') {
      return handleLogin(request, env, url);
    }

    if (path === '/api/logout') {
      return handleLogout(request, url);
    }

    if (path === '/api/config') {
      return handleConfig(request, env, url);
    }

    if (path === '/api/sync-youtube') {
      return handleSyncYouTube(request, env);
    }

    if (path === '/api/customers') {
      return handleCustomers(request, env, url);
    }

    if (path === '/api/nicknames') {
      return handleNicknames(request, env);
    }

    if (path === '/api/upload-cover') {
      return handleUploadCover(request, env, url);
    }

    if (path === '/' || path === '/admin') {
      return new Response(renderAdminHtml(env.SHOP_NAME || 'มะนาวแซ่บ'), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse({ error: 'Not Found' }, 404);
  },

  async scheduled(
    controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    const channelId = getEnvString(env, 'YOUTUBE_CHANNEL_ID');
    if (!channelId) return;

    ctx.waitUntil(
      (async () => {
        const cached = await loadCachedYouTubeState(env.MANOWZAB_KV).catch(() => null);
        const nowMs = controller?.scheduledTime || Date.now();
        const decision = shouldRunScheduledYouTubeSync(nowMs, Boolean(cached?.isLive));
        if (!decision.shouldRun) {
          return;
        }
        const state = await syncYouTubeStateToKV(
          env.MANOWZAB_KV,
          channelId,
          fetch,
          getYouTubeOAuthCreds(env),
        );
        console.log(
          JSON.stringify({
            message: 'youtube_cron_sync_done',
            reason: decision.reason,
            isLive: state.isLive,
            liveVideoId: state.liveVideo?.videoId ?? null,
            replaysCount: state.recentReplays.length,
          }),
        );
      })().catch((err) => {
        console.error(
          JSON.stringify({
            message: 'youtube_cron_sync_failed',
            error: err instanceof Error ? err.message : String(err),
          }),
        );
      }),
    );
  },
} satisfies ExportedHandler<Env>;
