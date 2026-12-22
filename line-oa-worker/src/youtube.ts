import type { YouTubeChannelState, YouTubeVideoItem } from './types';
import {
  getYouTubeAccessToken,
  type YouTubeOAuthCredentials,
} from './youtubeChat';

export const YOUTUBE_STATE_KV_KEY = 'manowzab:youtube_state:v1';
const YOUTUBE_CACHE_MAX_AGE_MS = 2 * 60 * 1000; // 2 minutes
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Decides whether the 3-minute Cron trigger should call YouTube Data API now.
 * - Active live window (17:00–00:59 Bangkok time) or already live: run every 3 min.
 * - Off-hours (01:00–16:59 Bangkok time, not live): run every 30 min (at :00 and :30)
 *   to cut YouTube API & Cloudflare KV usage by ~60% while still catching surprise lives.
 */
export function shouldRunScheduledYouTubeSync(
  nowMs: number,
  cachedIsLive: boolean,
): { shouldRun: boolean; reason: string } {
  if (cachedIsLive) {
    return { shouldRun: true, reason: 'currently_live' };
  }
  const bkkDate = new Date(nowMs + BANGKOK_OFFSET_MS);
  const bkkHour = bkkDate.getUTCHours();
  const bkkMinute = bkkDate.getUTCMinutes();

  if (bkkHour >= 17 || bkkHour < 1) {
    return { shouldRun: true, reason: 'active_window' };
  }

  if (bkkMinute < 3 || (bkkMinute >= 30 && bkkMinute < 33)) {
    return { shouldRun: true, reason: 'off_hours_periodic' };
  }

  return { shouldRun: false, reason: 'off_hours_skip' };
}
const YOUTUBE_LIVE_BROADCASTS_URL =
  'https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=active&broadcastType=all';

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'th-TH,th;q=0.9,en;q=0.8',
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function buildYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function parseYouTubeLivePage(html: string): YouTubeVideoItem | null {
  const canonicalMatch = html.match(
    /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/,
  );
  if (!canonicalMatch) {
    return null;
  }

  const isLiveNow =
    /"isLiveNow"\s*:\s*true/.test(html) ||
    (/"isLive"\s*:\s*true/.test(html) && !/"endTimestamp"/.test(html));

  if (!isLiveNow) {
    return null;
  }

  const videoId = canonicalMatch[1];
  const rawTitle =
    html.match(/<meta name="title" content="([^"]+)"/)?.[1] ||
    html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*-\s*YouTube\s*$/i, '') ||
    'ไลฟ์สดร้านมะนาวแซ่บ';

  return {
    videoId,
    title: decodeHtmlEntities(rawTitle),
    url: buildYouTubeWatchUrl(videoId),
    thumbnailUrl: buildYouTubeThumbnailUrl(videoId),
    publishedAt: new Date().toISOString(),
  };
}

export function parseYouTubeRssFeed(xml: string, maxItems = 5): YouTubeVideoItem[] {
  const entryRegex =
    /<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]+)<\/title>[\s\S]*?<published>([^<]+)<\/published>[\s\S]*?<\/entry>/g;

  const allItems: YouTubeVideoItem[] = [];
  for (const match of xml.matchAll(entryRegex)) {
    const videoId = match[1].trim();
    const title = decodeHtmlEntities(match[2]);
    const publishedAt = match[3].trim();
    if (!videoId) continue;

    allItems.push({
      videoId,
      title,
      url: buildYouTubeWatchUrl(videoId),
      thumbnailUrl: buildYouTubeThumbnailUrl(videoId),
      publishedAt,
    });
  }

  // Prefer live stream recordings (titles mentioning "ไลฟ์" or "live") so short clips don't displace live replays
  const liveReplays = allItems.filter((item) => /ไลฟ์|live/i.test(item.title));
  const selected = liveReplays.length > 0 ? liveReplays : allItems;
  return selected.slice(0, maxItems);
}

async function fetchActiveLiveViaOAuth(
  kv: KVNamespace,
  creds: YouTubeOAuthCredentials,
  fetcher: typeof fetch = fetch,
): Promise<{ checked: boolean; liveVideo: YouTubeVideoItem | null }> {
  let accessToken = await getYouTubeAccessToken(kv, creds, false, fetcher);
  if (!accessToken) {
    return { checked: false, liveVideo: null };
  }

  let res = await fetcher(YOUTUBE_LIVE_BROADCASTS_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  }).catch(() => null);

  if (res && res.status === 401) {
    accessToken = await getYouTubeAccessToken(kv, creds, true, fetcher);
    if (accessToken) {
      res = await fetcher(YOUTUBE_LIVE_BROADCASTS_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => null);
    }
  }

  if (!res || !res.ok) {
    return { checked: false, liveVideo: null };
  }

  const data = (await res.json()) as {
    items?: Array<{
      id?: string;
      snippet?: { title?: string; liveChatId?: string; actualStartTime?: string };
      status?: { lifeCycleStatus?: string };
    }>;
  };

  const active = (data.items || []).find(
    (item) =>
      item.id &&
      (item.status?.lifeCycleStatus === 'live' ||
        item.status?.lifeCycleStatus === 'liveStarting'),
  );

  if (!active || !active.id) {
    return { checked: true, liveVideo: null };
  }

  const videoId = active.id.trim();
  const liveChatId = active.snippet?.liveChatId?.trim();
  if (liveChatId) {
    const chatCacheKey = `manowzab:yt_live_chat_id:${videoId}`;
    const existingChatId = await kv.get(chatCacheKey).catch(() => null);
    if (existingChatId !== liveChatId) {
      await kv
        .put(chatCacheKey, liveChatId, {
          expirationTtl: 60 * 60 * 6,
        })
        .catch(() => {});
    }
  }

  return {
    checked: true,
    liveVideo: {
      videoId,
      title: decodeHtmlEntities(active.snippet?.title || 'ไลฟ์สดร้านมะนาวแซ่บ'),
      url: buildYouTubeWatchUrl(videoId),
      thumbnailUrl: buildYouTubeThumbnailUrl(videoId),
      publishedAt: active.snippet?.actualStartTime || new Date().toISOString(),
      liveChatId,
    },
  };
}

export async function fetchYouTubeChannelState(
  channelId: string,
  fetcher: typeof fetch = fetch,
  kv?: KVNamespace,
  oauthCreds?: YouTubeOAuthCredentials | null,
): Promise<YouTubeChannelState> {
  const checkedAt = new Date().toISOString();

  // Prefer official YouTube Data API v3 liveBroadcasts (1 unit, 100% reliable from Cloudflare edge)
  let liveVideo: YouTubeVideoItem | null = null;
  let checkedViaOAuth = false;

  if (kv && oauthCreds) {
    const oauthResult = await fetchActiveLiveViaOAuth(kv, oauthCreds, fetcher);
    checkedViaOAuth = oauthResult.checked;
    liveVideo = oauthResult.liveVideo;
  }

  const [liveRes, rssRes] = await Promise.all([
    checkedViaOAuth
      ? Promise.resolve(null)
      : fetcher(`https://www.youtube.com/channel/${channelId}/live`, {
          headers: BROWSER_HEADERS,
        }).catch(() => null),
    fetcher(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
      headers: BROWSER_HEADERS,
    }).catch(() => null),
  ]);

  if (!checkedViaOAuth && liveRes && liveRes.ok) {
    const html = await liveRes.text();
    liveVideo = parseYouTubeLivePage(html);
  }

  let recentReplays: YouTubeVideoItem[] = [];
  if (rssRes && rssRes.ok) {
    const xml = await rssRes.text();
    recentReplays = parseYouTubeRssFeed(xml, 5);
  }

  // Exclude currently active live video from the replay list
  if (liveVideo) {
    recentReplays = recentReplays.filter((v) => v.videoId !== liveVideo?.videoId);
  }

  return {
    channelId,
    isLive: Boolean(liveVideo),
    liveVideo,
    recentReplays,
    checkedAt,
  };
}

export async function loadCachedYouTubeState(
  kv: KVNamespace,
): Promise<YouTubeChannelState | null> {
  try {
    const state = await kv.get<YouTubeChannelState>(YOUTUBE_STATE_KV_KEY, 'json');
    if (!state || typeof state !== 'object') return null;
    return state;
  } catch {
    return null;
  }
}

function hasYouTubeStateChanged(
  existing: YouTubeChannelState | null,
  fresh: YouTubeChannelState,
): boolean {
  if (!existing) return true;
  if (existing.channelId !== fresh.channelId) return true;
  if (existing.isLive !== fresh.isLive) return true;
  if ((existing.liveVideo?.videoId ?? '') !== (fresh.liveVideo?.videoId ?? '')) {
    return true;
  }
  if ((existing.liveVideo?.title ?? '') !== (fresh.liveVideo?.title ?? '')) {
    return true;
  }
  if ((existing.liveVideo?.liveChatId ?? '') !== (fresh.liveVideo?.liveChatId ?? '')) {
    return true;
  }
  const prevReplays = (existing.recentReplays || []).map((v) => v.videoId).join(',');
  const nextReplays = (fresh.recentReplays || []).map((v) => v.videoId).join(',');
  return prevReplays !== nextReplays;
}

export async function syncYouTubeStateToKV(
  kv: KVNamespace,
  channelId: string,
  fetcher: typeof fetch = fetch,
  oauthCreds?: YouTubeOAuthCredentials | null,
): Promise<YouTubeChannelState> {
  const existing = await loadCachedYouTubeState(kv);
  const fresh = await fetchYouTubeChannelState(channelId, fetcher, kv, oauthCreds);

  // If RSS temporarily failed, keep previous replay list so customers never see an empty state
  if (fresh.recentReplays.length === 0 && existing?.recentReplays?.length) {
    fresh.recentReplays = existing.recentReplays;
  }

  // If a live just ended and hasn't appeared in RSS yet, promote the just-finished live video to top of replays!
  if (!fresh.isLive && existing?.isLive && existing.liveVideo) {
    const alreadyInReplays = fresh.recentReplays.some(
      (v) => v.videoId === existing.liveVideo?.videoId,
    );
    if (!alreadyInReplays) {
      fresh.recentReplays = [existing.liveVideo, ...fresh.recentReplays].slice(0, 5);
    }
  }

  // Save KV write quota (free tier = 1,000 writes/day): only write when state actually changed!
  if (hasYouTubeStateChanged(existing, fresh)) {
    await kv.put(YOUTUBE_STATE_KV_KEY, JSON.stringify(fresh));
  }
  return fresh;
}

export async function getFreshYouTubeState(
  kv: KVNamespace,
  channelId: string | undefined,
  fetcher: typeof fetch = fetch,
  oauthCreds?: YouTubeOAuthCredentials | null,
): Promise<YouTubeChannelState | null> {
  if (!channelId) return null;
  const cached = await loadCachedYouTubeState(kv);
  // Cron runs every 3 minutes to keep KV updated with minimal writes; trust cached state on requests
  if (cached && cached.channelId === channelId) {
    return cached;
  }
  try {
    return await syncYouTubeStateToKV(kv, channelId, fetcher, oauthCreds);
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'youtube_sync_failed_using_cache',
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return cached;
  }
}
