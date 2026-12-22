import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  filterUnseenCfItems,
  formatAdminYouTubeBooking,
  parseLiveCfBooking,
  sanitizeLineDisplayName,
} from '../src/cfBooking';
import worker from '../src/index';
import { computeLineSignature, LINE_REPLY_ENDPOINT } from '../src/line';
import {
  deleteLineCustomer,
  listLineCustomersSorted,
  loadNicknameCatalog,
  recordLineCustomerActivity,
  saveNicknameCatalog,
  setLineCustomerNickname,
} from '../src/lineCustomers';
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe('parseLiveCfBooking', () => {
  it('parses valid explicit and pure-number CF bookings', () => {
    expect(parseLiveCfBooking('รับ 15')).toEqual([15]);
    expect(parseLiveCfBooking('เอฟ 15, 22 ค่ะ')).toEqual([15, 22]);
    expect(parseLiveCfBooking('CF 8/12')).toEqual([8, 12]);
    expect(parseLiveCfBooking('f105')).toEqual([105]);
    expect(parseLiveCfBooking('#27')).toEqual([27]);
    expect(parseLiveCfBooking('15')).toEqual([15]);
    expect(parseLiveCfBooking('15 22 30 ค่ะ')).toEqual([15, 22, 30]);
    expect(parseLiveCfBooking('จอง 12 และ 18')).toEqual([12, 18]);
  });

  it('blocks addresses, phone numbers, payments, sizing questions, and cancellations', () => {
    const blocked = [
      '0812345678',
      '123/45 หมู่ 3 ต.บางพลี จ.สมุทรปราการ 10540',
      'โอนแล้ว 150 บาท',
      'อก 44 ใส่ได้ไหม',
      '15 ว่างไหมคะ',
      '15 กี่บาท',
      'ยกเลิก 15 ค่ะ',
      'ไม่เอา 15 แล้ว',
      'ไลฟ์วันที่ 19 รับ 15',
      'ส่งปลายทาง 50',
      'ฝากของไว้ก่อน',
      'สวัสดีค่ะ',
    ];
    for (const msg of blocked) {
      expect(parseLiveCfBooking(msg), `should block: ${msg}`).toEqual([]);
    }
  });

  it('sanitizes LINE display names and formats manowzab-v4 compatible admin booking text', () => {
    expect(sanitizeLineDisplayName('🌸 พี่นิด 999 ✨')).toBe('พี่นิด');
    expect(sanitizeLineDisplayName('12345 🍋')).toBe('ลูกค้าไลน์');
    expect(formatAdminYouTubeBooking([15], 'พี่นิด 🍋')).toBe('15 พี่นิด');
    expect(formatAdminYouTubeBooking([15, 22], 'คุณแม่จอย')).toBe('15, 22 คุณแม่จอย');
  });
});

describe('per-item deduplication', () => {
  it('blocks duplicate same-item CF within TTL, but allows different item immediately', async () => {
    const kv = new MemoryKV() as unknown as KVNamespace;

    expect(await filterUnseenCfItems(kv, 'vid1', 'U1', [15])).toEqual([15]);
    expect(await filterUnseenCfItems(kv, 'vid1', 'U1', [15])).toEqual([]);
    expect(await filterUnseenCfItems(kv, 'vid1', 'U1', [16])).toEqual([16]);
    expect(await filterUnseenCfItems(kv, 'vid1', 'U1', [15, 17])).toEqual([17]);
  });
});

describe('LINE CF -> YouTube Live Chat (Mapped Customers Only)', () => {
  it('does NOT post to YouTube for unmapped LINE customer, then posts with mappedNickname once paired', async () => {
    const kv = new MemoryKV();
    const kvNs = kv as unknown as KVNamespace;

    await kv.put(
      YOUTUBE_STATE_KV_KEY,
      JSON.stringify({
        channelId: 'UCtest',
        isLive: true,
        liveVideo: {
          videoId: 'LiveVid1234',
          title: '🔴ไลฟ์สด 20 ธันวาคม 69',
          url: 'https://www.youtube.com/watch?v=LiveVid1234',
          thumbnailUrl: 'https://i.ytimg.com/vi/LiveVid1234/hqdefault.jpg',
          publishedAt: new Date().toISOString(),
        },
        recentReplays: [],
        checkedAt: new Date().toISOString(),
      }),
    );

    const env = {
      MANOWZAB_KV: kvNs,
      SHOP_NAME: 'มะนาวแซ่บ',
      DEFAULT_COVER_URL: 'https://example.com/default.jpg',
      YOUTUBE_CHANNEL_ID: 'UCtest',
      YOUTUBE_CHANNEL_URL: 'https://www.youtube.com/@Manowzab',
      LINE_CHANNEL_SECRET: 'secret-123',
      LINE_CHANNEL_ACCESS_TOKEN: 'line-tok',
      ADMIN_PIN: '123456',
      YOUTUBE_CLIENT_ID: 'yt-client-id',
      YOUTUBE_CLIENT_SECRET: 'yt-client-secret',
      YOUTUBE_REFRESH_TOKEN: 'yt-refresh-token',
    } as unknown as Env;

    const postedYouTubeMessages: string[] = [];
    const lineReplies: string[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.startsWith('https://api.line.me/v2/bot/profile/')) {
        return new Response(JSON.stringify({ displayName: 'Tukky 999' }), { status: 200 });
      }
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'yt-access-tok' }), { status: 200 });
      }
      if (url.startsWith('https://www.googleapis.com/youtube/v3/videos')) {
        return new Response(
          JSON.stringify({
            items: [{ liveStreamingDetails: { activeLiveChatId: 'CHAT_ID_999' } }],
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('https://www.googleapis.com/youtube/v3/liveChat/messages')) {
        const body = JSON.parse(String(init?.body));
        postedYouTubeMessages.push(body.snippet.textMessageDetails.messageText);
        return new Response(JSON.stringify({ id: 'msg-1' }), { status: 200 });
      }
      if (url === LINE_REPLY_ENDPOINT) {
        const body = JSON.parse(String(init?.body));
        lineReplies.push(body.messages[0].text);
        return new Response(JSON.stringify({}), { status: 200 });
      }
      return new Response('unexpected url: ' + url, { status: 500 });
    });

    const promises: Promise<unknown>[] = [];
    const ctx = {
      waitUntil(p: Promise<unknown>) {
        promises.push(p);
      },
      passThroughOnException() {},
    } as unknown as ExecutionContext;

    const sendMsg = async (text: string, token: string) => {
      const body = JSON.stringify({
        events: [
          {
            type: 'message',
            replyToken: token,
            source: { userId: 'U_TUKKY' },
            message: { type: 'text', text },
          },
        ],
      });
      const sig = await computeLineSignature(body, 'secret-123');
      await worker.fetch(
        new Request('https://example.com/webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-line-signature': sig },
          body,
        }),
        env,
        ctx,
      );
      await Promise.all(promises);
    };

    // 1. Unmapped customer says "รับ 15" -> MUST NOT post to YouTube or reply confirmation!
    await sendMsg('รับ 15', 'tok-unmapped');
    expect(postedYouTubeMessages).toEqual([]);
    expect(lineReplies).toEqual([]);

    // 2. Shop owner pairs U_TUKKY -> "แม่ตุ๊ก"
    const paired = await setLineCustomerNickname(kvNs, 'U_TUKKY', 'แม่ตุ๊ก');
    expect(paired.ok).toBe(true);

    // 3. Now mapped customer says "รับ 15", repeats "รับ 15", then says "รับ 16"
    await sendMsg('รับ 15', 'tok-1');
    await sendMsg('รับ 15', 'tok-2');
    await sendMsg('รับ 16', 'tok-3');

    expect(postedYouTubeMessages).toEqual(['15 แม่ตุ๊ก', '16 แม่ตุ๊ก']);
    expect(lineReplies).toHaveLength(2);
    expect(lineReplies[0]).toContain('เบอร์ 15');
    expect(lineReplies[0]).not.toContain('ชื่อ:');
    expect(lineReplies[1]).toContain('เบอร์ 16');
  });

  it('records customer activity, updates nickname, deletes/ignores customer, and stores nickname catalog', async () => {
    const kv = new MemoryKV() as unknown as KVNamespace;
    const rec = await recordLineCustomerActivity(kv, 'U_A', 'Nidnoi', 'สวัสดีค่ะ');
    expect(rec.mappedNickname).toBe('');
    const res = await setLineCustomerNickname(kv, 'U_A', 'พี่นิด');
    expect(res.ok && res.record.mappedNickname).toBe('พี่นิด');

    // Catalog should auto-include saved nickname + bulk synced names
    await saveNicknameCatalog(kv, ['แม่ตุ๊ก', 'พี่กวาง', 'พี่นิด', 'แม่ตุ๊ก']);
    const catalog = await loadNicknameCatalog(kv);
    expect(catalog).toHaveLength(3);
    expect(catalog).toContain('พี่กวาง');

    // Deleting customer hides them from list and keeps them ignored on new messages
    await deleteLineCustomer(kv, 'U_A');
    expect(await listLineCustomersSorted(kv)).toHaveLength(0);
    await recordLineCustomerActivity(kv, 'U_A', 'Nidnoi', 'สติกเกอร์');
    expect(await listLineCustomersSorted(kv)).toHaveLength(0);
  });
});
