const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const YOUTUBE_VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';
const YOUTUBE_LIVE_CHAT_MESSAGES_URL =
  'https://www.googleapis.com/youtube/v3/liveChat/messages?part=snippet';

const ACCESS_TOKEN_KV_KEY = 'manowzab:yt_oauth_access_token:v1';
const ACCESS_TOKEN_TTL_SECONDS = 50 * 60; // 50 minutes (Google tokens last 60 min)
const LIVE_CHAT_ID_TTL_SECONDS = 60 * 60 * 6; // 6 hours

export interface YouTubeOAuthCredentials {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

export interface YouTubeChatPostResult {
  ok: boolean;
  status: number;
  error?: string;
}

export async function getYouTubeAccessToken(
  kv: KVNamespace,
  creds: YouTubeOAuthCredentials,
  forceRefresh = false,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  if (!forceRefresh) {
    try {
      const cached = await kv.get(ACCESS_TOKEN_KV_KEY);
      if (cached && typeof cached === 'string') {
        return cached;
      }
    } catch {
      // fall through to refresh
    }
  }

  const form = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    refresh_token: creds.refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetcher(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'youtube_oauth_refresh_failed',
        status: res.status,
        error: errText.slice(0, 300),
      }),
    );
    return null;
  }

  const data = (await res.json()) as { access_token?: string };
  const token = data.access_token?.trim();
  if (!token) return null;

  await kv
    .put(ACCESS_TOKEN_KV_KEY, token, { expirationTtl: ACCESS_TOKEN_TTL_SECONDS })
    .catch(() => {});
  return token;
}

export async function getActiveLiveChatId(
  kv: KVNamespace,
  videoId: string,
  accessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const cacheKey = `manowzab:yt_live_chat_id:${videoId}`;
  try {
    const cached = await kv.get(cacheKey);
    if (cached && typeof cached === 'string') {
      return cached;
    }
  } catch {
    // ignore cache error
  }

  const url = `${YOUTUBE_VIDEOS_URL}?part=liveStreamingDetails&id=${encodeURIComponent(videoId)}`;
  const res = await fetcher(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error(
      JSON.stringify({
        message: 'youtube_live_chat_id_lookup_failed',
        videoId,
        status: res.status,
        error: errText.slice(0, 300),
      }),
    );
    return null;
  }

  const data = (await res.json()) as {
    items?: Array<{ liveStreamingDetails?: { activeLiveChatId?: string } }>;
  };
  const liveChatId = data.items?.[0]?.liveStreamingDetails?.activeLiveChatId?.trim();
  if (!liveChatId) return null;

  await kv
    .put(cacheKey, liveChatId, { expirationTtl: LIVE_CHAT_ID_TTL_SECONDS })
    .catch(() => {});
  return liveChatId;
}

export async function postYouTubeLiveChatMessage(
  liveChatId: string,
  messageText: string,
  accessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<YouTubeChatPostResult> {
  const res = await fetcher(YOUTUBE_LIVE_CHAT_MESSAGES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      snippet: {
        liveChatId,
        type: 'textMessageEvent',
        textMessageDetails: {
          messageText: messageText.slice(0, 200),
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {
      ok: false,
      status: res.status,
      error: errText.slice(0, 400),
    };
  }

  return { ok: true, status: res.status };
}

export async function sendAdminBookingToYouTubeChat(
  kv: KVNamespace,
  videoId: string,
  messageText: string,
  creds: YouTubeOAuthCredentials,
  fetcher: typeof fetch = fetch,
): Promise<YouTubeChatPostResult> {
  let accessToken = await getYouTubeAccessToken(kv, creds, false, fetcher);
  if (!accessToken) {
    return { ok: false, status: 401, error: 'Failed to obtain YouTube OAuth access token' };
  }

  let liveChatId = await getActiveLiveChatId(kv, videoId, accessToken, fetcher);
  if (!liveChatId) {
    // Retry once with fresh token in case cached token was revoked/expired
    accessToken = await getYouTubeAccessToken(kv, creds, true, fetcher);
    if (!accessToken) {
      return { ok: false, status: 401, error: 'Failed to refresh YouTube OAuth access token' };
    }
    liveChatId = await getActiveLiveChatId(kv, videoId, accessToken, fetcher);
  }

  if (!liveChatId) {
    return { ok: false, status: 404, error: 'No activeLiveChatId found for this video' };
  }

  let postResult = await postYouTubeLiveChatMessage(
    liveChatId,
    messageText,
    accessToken,
    fetcher,
  );

  // If 401 on cached token, refresh once and retry
  if (!postResult.ok && postResult.status === 401) {
    const freshToken = await getYouTubeAccessToken(kv, creds, true, fetcher);
    if (freshToken) {
      postResult = await postYouTubeLiveChatMessage(
        liveChatId,
        messageText,
        freshToken,
        fetcher,
      );
    }
  }

  return postResult;
}
