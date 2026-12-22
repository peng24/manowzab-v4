import { describe, expect, it } from 'vitest';
import {
  parseYouTubeLivePage,
  parseYouTubeRssFeed,
  shouldRunScheduledYouTubeSync,
  syncYouTubeStateToKV,
} from '../src/youtube';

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
}

describe('YouTube auto-sync helpers', () => {
  it('detects active live stream from YouTube /live HTML', () => {
    const html = `
      <link rel="canonical" href="https://www.youtube.com/watch?v=AbCdEfGh123">
      <meta name="title" content="🔴ไลฟ์สด 20 ธันวาคม 69 มะนาวแซ่บ (อก 40-60&quot;)">
      <script>var ytInitialPlayerResponse = {"videoDetails":{"isLive":true},"liveBroadcastDetails":{"isLiveNow":true}};</script>
    `;
    const live = parseYouTubeLivePage(html);
    expect(live).not.toBeNull();
    expect(live?.videoId).toBe('AbCdEfGh123');
    expect(live?.title).toBe('🔴ไลฟ์สด 20 ธันวาคม 69 มะนาวแซ่บ (อก 40-60")');
    expect(live?.url).toBe('https://www.youtube.com/watch?v=AbCdEfGh123');
    expect(live?.thumbnailUrl).toBe('https://i.ytimg.com/vi/AbCdEfGh123/hqdefault.jpg');
  });

  it('returns null when channel is not live', () => {
    const html = `<link rel="canonical" href="https://www.youtube.com/channel/UCaGVyaBd7qQoiaIIuQqEHSg">`;
    expect(parseYouTubeLivePage(html)).toBeNull();
  });

  it('parses RSS feed and prioritizes live stream recordings over short clips', () => {
    const xml = `
      <feed>
        <entry>
          <yt:videoId>live1111111</yt:videoId>
          <title>🔴ไลฟ์สด 19 ธันวาคม 69 มะนาวแซ่บ &quot;สวยคุ้ม&quot;</title>
          <published>2026-12-20T02:55:24+00:00</published>
        </entry>
        <entry>
          <yt:videoId>short222222</yt:videoId>
          <title>เสื้อสาวอวบมะนาวแซ่บ อก44</title>
          <published>2026-12-18T14:43:29+00:00</published>
        </entry>
        <entry>
          <yt:videoId>live3333333</yt:videoId>
          <title>🔴ไลฟ์สด 18 ธันวาคม 69 มะนาวแซ่บ</title>
          <published>2026-12-19T03:23:43+00:00</published>
        </entry>
      </feed>
    `;
    const items = parseYouTubeRssFeed(xml, 5);
    expect(items).toHaveLength(2);
    expect(items[0].videoId).toBe('live1111111');
    expect(items[0].title).toContain('"สวยคุ้ม"');
    expect(items[1].videoId).toBe('live3333333');
  });

  it('promotes just-finished live video to top of replays immediately when stream ends', async () => {
    const kv = new MemoryKV() as unknown as KVNamespace;

    // Step 1: Channel is LIVE
    const liveFetcher = (async (url: string) => {
      if (url.endsWith('/live')) {
        return new Response(
          `<link rel="canonical" href="https://www.youtube.com/watch?v=TodayLive99"><meta name="title" content="🔴ไลฟ์สด 20 ธันวาคม 69">{"isLiveNow":true}`,
          { status: 200 },
        );
      }
      return new Response(
        `<feed><entry><yt:videoId>PrevLive888</yt:videoId><title>🔴ไลฟ์สด 19 ธันวาคม 69</title><published>2026-12-19T12:00:00Z</published></entry></feed>`,
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const state1 = await syncYouTubeStateToKV(kv, 'UCtest', liveFetcher);
    expect(state1.isLive).toBe(true);
    expect(state1.liveVideo?.videoId).toBe('TodayLive99');

    // Step 2: Live ends, RSS hasn't updated yet
    const endedFetcher = (async (url: string) => {
      if (url.endsWith('/live')) {
        return new Response(
          `<link rel="canonical" href="https://www.youtube.com/channel/UCtest">`,
          { status: 200 },
        );
      }
      return new Response(
        `<feed><entry><yt:videoId>PrevLive888</yt:videoId><title>🔴ไลฟ์สด 19 ธันวาคม 69</title><published>2026-12-19T12:00:00Z</published></entry></feed>`,
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const state2 = await syncYouTubeStateToKV(kv, 'UCtest', endedFetcher);
    expect(state2.isLive).toBe(false);
    expect(state2.recentReplays[0].videoId).toBe('TodayLive99');
  });

  it('detects active live broadcast via official YouTube OAuth liveBroadcasts API', async () => {
    const kv = new MemoryKV() as unknown as KVNamespace;
    const oauthFetcher = (async (url: string) => {
      if (url === 'https://oauth2.googleapis.com/token') {
        return new Response(JSON.stringify({ access_token: 'tok-abc' }), { status: 200 });
      }
      if (url.includes('/youtube/v3/liveBroadcasts')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: '4atBtnngtYU',
                snippet: {
                  title: '🔴ไลฟ์สด 20 ธันวาคม 69 มะนาวแซ่บ',
                  liveChatId: 'CHAT_LIVE_123',
                },
                status: { lifeCycleStatus: 'live' },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response('<feed></feed>', { status: 200 });
    }) as unknown as typeof fetch;

    const state = await syncYouTubeStateToKV(kv, 'UCaGVyaBd7qQoiaIIuQqEHSg', oauthFetcher, {
      clientId: 'cid',
      clientSecret: 'csec',
      refreshToken: 'rtok',
    });
    expect(state.isLive).toBe(true);
    expect(state.liveVideo?.videoId).toBe('4atBtnngtYU');
    expect(state.liveVideo?.liveChatId).toBe('CHAT_LIVE_123');
  });

  it('skips KV writes when YouTube state has not changed (preserves free-tier daily write quota)', async () => {
    let putCount = 0;
    const store = new Map<string, string>();
    const countingKv = {
      async get(key: string, type?: string) {
        const val = store.get(key);
        if (val === undefined) return null;
        return type === 'json' ? JSON.parse(val) : val;
      },
      async put(key: string, value: string) {
        putCount += 1;
        store.set(key, value);
      },
    } as unknown as KVNamespace;

    const fetcher = (async (url: string) => {
      if (url.endsWith('/live')) {
        return new Response('<link rel="canonical" href="https://www.youtube.com/channel/UCtest">', { status: 200 });
      }
      return new Response(
        '<feed><entry><yt:videoId>PrevLive888</yt:videoId><title>🔴ไลฟ์สด 19 ธันวาคม 69</title><published>2026-12-19T12:00:00Z</published></entry></feed>',
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    // 1st sync writes once
    await syncYouTubeStateToKV(countingKv, 'UCtest', fetcher);
    expect(putCount).toBe(1);

    // 2nd & 3rd syncs with identical state write 0 times!
    await syncYouTubeStateToKV(countingKv, 'UCtest', fetcher);
    await syncYouTubeStateToKV(countingKv, 'UCtest', fetcher);
    expect(putCount).toBe(1);
  });

  it('throttles scheduled Cron sync during off-hours (01:00-16:59 Bangkok) unless already live', () => {
    // 20:09 Bangkok (13:09 UTC) -> active live window -> run
    const activeWindowMs = Date.UTC(2026, 11, 22, 13, 9, 0);
    expect(shouldRunScheduledYouTubeSync(activeWindowMs, false)).toEqual({
      shouldRun: true,
      reason: 'active_window',
    });

    // 10:12 Bangkok (03:12 UTC) -> off-hours non-30m slot, not live -> skip
    const offHoursSkipMs = Date.UTC(2026, 11, 22, 3, 12, 0);
    expect(shouldRunScheduledYouTubeSync(offHoursSkipMs, false)).toEqual({
      shouldRun: false,
      reason: 'off_hours_skip',
    });

    // 10:12 Bangkok (03:12 UTC) -> off-hours BUT currently live -> still run
    expect(shouldRunScheduledYouTubeSync(offHoursSkipMs, true)).toEqual({
      shouldRun: true,
      reason: 'currently_live',
    });

    // 10:30 Bangkok (03:30 UTC) -> off-hours periodic 30m slot -> run
    const offHoursPeriodicMs = Date.UTC(2026, 11, 22, 3, 30, 0);
    expect(shouldRunScheduledYouTubeSync(offHoursPeriodicMs, false)).toEqual({
      shouldRun: true,
      reason: 'off_hours_periodic',
    });
  });
});
