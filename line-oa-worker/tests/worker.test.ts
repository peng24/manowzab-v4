import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { computeLineSignature, LINE_REPLY_ENDPOINT } from '../src/line';

class MemoryKV {
  private store = new Map<string, string>();
  async get(key: string, type?: string): Promise<unknown> {
    const val = this.store.get(key);
    if (val === undefined) return null;
    if (type === 'json') return JSON.parse(val);
    return val;
  }
  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
}

function createTestEnv() {
  const kv = new MemoryKV();
  const env = {
    MANOWZAB_KV: kv as unknown as KVNamespace,
    SHOP_NAME: 'มะนาวแซ่บ',
    DEFAULT_COVER_URL: 'https://example.com/default.jpg',
    LINE_CHANNEL_SECRET: 'test-channel-secret',
    LINE_CHANNEL_ACCESS_TOKEN: 'test-access-token',
    ADMIN_PIN: '246810',
    SESSION_SECRET: 'super-secret-session-signing-key-1234',
  } as unknown as Env;
  return { env, kv };
}

function createCtx() {
  const promises: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(p: Promise<unknown>) {
      promises.push(p);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  return {
    ctx,
    async flush() {
      await Promise.all(promises);
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Manowzab LINE OA Worker', () => {
  it('serves health check and admin HTML', async () => {
    const { env } = createTestEnv();
    const { ctx } = createCtx();

    const healthRes = await worker.fetch(new Request('https://example.com/health'), env, ctx);
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toMatchObject({ ok: true, service: 'manowzab-line-oa' });

    const adminRes = await worker.fetch(new Request('https://example.com/admin'), env, ctx);
    expect(adminRes.status).toBe(200);
    const html = await adminRes.text();
    expect(html).toContain('LINE OA ร้านมะนาวแซ่บ');
  });

  it('rejects webhook with invalid LINE signature', async () => {
    const { env } = createTestEnv();
    const { ctx } = createCtx();

    const res = await worker.fetch(
      new Request('https://example.com/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-line-signature': 'invalid-sig',
        },
        body: JSON.stringify({ events: [] }),
      }),
      env,
      ctx,
    );
    expect(res.status).toBe(401);
  });

  it('authenticates admin, updates live config, and replies via free Reply Token API', async () => {
    const { env } = createTestEnv();
    const { ctx, flush } = createCtx();

    // 1. Unauthenticated GET /api/config -> 401
    const unauth = await worker.fetch(new Request('https://example.com/api/config'), env, ctx);
    expect(unauth.status).toBe(401);

    // 2. Login with ADMIN_PIN
    const loginRes = await worker.fetch(
      new Request('https://example.com/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: '246810' }),
      }),
      env,
      ctx,
    );
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('mz_admin_session=');
    const cookiePair = setCookie.split(';')[0];

    // 3. Save live config via PUT /api/config
    const putRes = await worker.fetch(
      new Request('https://example.com/api/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookiePair,
        },
        body: JSON.stringify({
          autoYouTube: false,
          status: 'live',
          liveUrl: 'https://www.youtube.com/live/manowzab999',
          scheduleText: 'วันนี้ 19:30 น.',
          announcement: 'มาแล้วค่า เสื้อสวยๆ เพียบ',
          coverImageUrl: 'https://example.com/live-banner.jpg',
        }),
      }),
      env,
      ctx,
    );
    expect(putRes.status).toBe(200);

    // 4. Mock fetch for LINE Reply API and send signed webhook event
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    const webhookBody = JSON.stringify({
      events: [
        {
          type: 'message',
          replyToken: 'real-reply-token-12345',
          message: { type: 'text', text: 'เข้าชมไลฟ์สด' },
        },
      ],
    });
    const sig = await computeLineSignature(webhookBody, 'test-channel-secret');

    const whRes = await worker.fetch(
      new Request('https://example.com/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-line-signature': sig,
        },
        body: webhookBody,
      }),
      env,
      ctx,
    );
    expect(whRes.status).toBe(200);
    await flush();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe(LINE_REPLY_ENDPOINT);
    const payload = JSON.parse(String(calledInit?.body));
    expect(payload.replyToken).toBe('real-reply-token-12345');
    expect(payload.messages[0].type).toBe('flex');
    expect(JSON.stringify(payload.messages[0].contents)).toContain(
      'https://www.youtube.com/live/manowzab999',
    );
  });
});
