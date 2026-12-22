import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { computeLineSignature, LINE_REPLY_ENDPOINT } from '../src/line';
import { YOUTUBE_STATE_KV_KEY } from '../src/youtube';

class MemoryKV {
  private store = new Map<string, string>();
  async get(key: string, type?: string): Promise<unknown> {
    const val = this.store.get(key);
    if (val === undefined) return null;
    return type === 'json' ? JSON.parse(val) : val;
  }
  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }
}

function createEnvWithReplays() {
  const kv = new MemoryKV();
  kv.put(
    YOUTUBE_STATE_KV_KEY,
    JSON.stringify({
      channelId: 'UCtest',
      isLive: false,
      liveVideo: null,
      recentReplays: [
        {
          videoId: 'hHJwB6gLGTQ',
          title: '🔴ไลฟ์สด 19 ธันวาคม 69 มะนาวแซ่บ',
          url: 'https://www.youtube.com/watch?v=hHJwB6gLGTQ',
          thumbnailUrl: 'https://i.ytimg.com/vi/hHJwB6gLGTQ/hqdefault.jpg',
          publishedAt: '2026-12-20T02:55:24+00:00',
        },
      ],
      checkedAt: new Date().toISOString(),
    }),
  );

  const env = {
    MANOWZAB_KV: kv as unknown as KVNamespace,
    SHOP_NAME: 'มะนาวแซ่บ',
    DEFAULT_COVER_URL: 'https://example.com/default.jpg',
    YOUTUBE_CHANNEL_ID: 'UCtest',
    YOUTUBE_CHANNEL_URL: 'https://www.youtube.com/@Manowzab',
    LINE_CHANNEL_SECRET: 'secret-123',
    LINE_CHANNEL_ACCESS_TOKEN: 'token-123',
    ADMIN_PIN: '123456',
  } as unknown as Env;

  return { env, kv };
}

async function sendSignedEvents(env: Env, events: unknown[]) {
  const promises: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(p: Promise<unknown>) {
      promises.push(p);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;

  const body = JSON.stringify({ events });
  const sig = await computeLineSignature(body, 'secret-123');
  const res = await worker.fetch(
    new Request('https://example.com/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-line-signature': sig,
      },
      body,
    }),
    env,
    ctx,
  );
  await Promise.all(promises);
  return res;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('New vs Returning customer auto-reply behavior', () => {
  it('stays completely silent when returning customer types shipping/hold chat messages', async () => {
    const { env } = createEnvWithReplays();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    const res = await sendSignedEvents(env, [
      {
        type: 'message',
        replyToken: 'tok-returning-1',
        source: { userId: 'U_OLD_CUSTOMER' },
        message: { type: 'text', text: 'โอนแล้วค่ะ ส่งสลิปนะคะ' },
      },
      {
        type: 'message',
        replyToken: 'tok-returning-2',
        source: { userId: 'U_OLD_CUSTOMER' },
        message: { type: 'text', text: 'ฝากของไว้ก่อนนะคะแม่ค้า' },
      },
    ]);

    expect(res.status).toBe(200);
    const replyCalls = fetchMock.mock.calls.filter(([url]) => url === LINE_REPLY_ENDPOINT);
    expect(replyCalls).toHaveLength(0);
  });

  it('sends only replay carousel (no repetitive guide text) when returning customer taps Rich Menu replay button', async () => {
    const { env } = createEnvWithReplays();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    await sendSignedEvents(env, [
      {
        type: 'message',
        replyToken: 'tok-rich-replay',
        source: { userId: 'U_OLD_CUSTOMER' },
        message: { type: 'text', text: 'เอฟย้อนหลัง / ฝากของ' },
      },
    ]);

    const replyCalls = fetchMock.mock.calls.filter(([url]) => url === LINE_REPLY_ENDPOINT);
    expect(replyCalls).toHaveLength(1);
    const [url, init] = replyCalls[0];
    expect(url).toBe(LINE_REPLY_ENDPOINT);
    const payload = JSON.parse(String(init?.body));
    expect(payload.messages).toHaveLength(1);
    expect(payload.messages[0].type).toBe('flex');
  });

  it('replies once to a newly followed customer asking shipping rules, then stays silent next time', async () => {
    const { env } = createEnvWithReplays();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({}), { status: 200 }),
    );

    const getReplyCalls = () =>
      fetchMock.mock.calls.filter(([url]) => url === LINE_REPLY_ENDPOINT);

    // 1. New customer adds LINE OA as friend
    await sendSignedEvents(env, [
      {
        type: 'follow',
        replyToken: 'tok-follow',
        source: { userId: 'U_BRAND_NEW' },
      },
    ]);
    expect(getReplyCalls()).toHaveLength(0);

    // 2. First time asking shipping -> bot replies with rules
    await sendSignedEvents(env, [
      {
        type: 'message',
        replyToken: 'tok-new-1',
        source: { userId: 'U_BRAND_NEW' },
        message: { type: 'text', text: 'ค่าส่งกี่บาทคะ' },
      },
    ]);
    expect(getReplyCalls()).toHaveLength(1);
    const firstPayload = JSON.parse(String(getReplyCalls()[0][1]?.body));
    expect(firstPayload.messages[0].text).toContain('โอนเงินค่าส่ง 40 บาท');

    // 3. Second time mentioning โอน -> bot stays silent!
    await sendSignedEvents(env, [
      {
        type: 'message',
        replyToken: 'tok-new-2',
        source: { userId: 'U_BRAND_NEW' },
        message: { type: 'text', text: 'โอนแล้วนะคะ' },
      },
    ]);
    expect(getReplyCalls()).toHaveLength(1);
  });
});
