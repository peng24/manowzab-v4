import type { LiveConfig, LivePlatform, LiveStatus } from './types';

export const CONFIG_KV_KEY = 'manowzab:live_config:v1';

const FALLBACK_COVER_URL =
  'https://manowzab-line-oa.peng24.workers.dev/media/live-default.jpg';

const VALID_STATUSES: ReadonlySet<LiveStatus> = new Set([
  'live',
  'upcoming',
  'off',
]);

export function detectPlatform(url: string): LivePlatform {
  const lower = url.trim().toLowerCase();
  if (!lower) return 'other';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'youtube';
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) {
    return 'facebook';
  }
  if (lower.includes('tiktok.com')) {
    return 'tiktok';
  }
  return 'other';
}

export function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getDefaultConfig(defaultCoverUrl?: string): LiveConfig {
  const cover =
    defaultCoverUrl && isValidHttpsUrl(defaultCoverUrl)
      ? defaultCoverUrl.trim()
      : FALLBACK_COVER_URL;

  return {
    autoYouTube: true,
    lineCfToYouTubeEnabled: true,
    status: 'upcoming',
    liveUrl: '',
    platform: 'youtube',
    scheduleText: '',
    announcement:
      'เสื้อมือสองคัดเกรดสวยๆ ราคาเบาๆ จากร้านมะนาวแซ่บ กดเข้ามาชมไลฟ์กันได้เลยนะคะ 🍋',
    coverImageUrl: cover,
    dayOffCoverUrl: '',
    updatedAt: new Date(0).toISOString(),
  };
}

export async function loadLiveConfig(
  kv: KVNamespace,
  defaultCoverUrl?: string,
): Promise<LiveConfig> {
  const fallback = getDefaultConfig(defaultCoverUrl);
  try {
    const raw = await kv.get<Partial<LiveConfig>>(CONFIG_KV_KEY, 'json');
    if (!raw || typeof raw !== 'object') {
      return fallback;
    }

    const status: LiveStatus = VALID_STATUSES.has(raw.status as LiveStatus)
      ? (raw.status as LiveStatus)
      : fallback.status;

    const liveUrl = typeof raw.liveUrl === 'string' ? raw.liveUrl.trim() : '';
    const coverImageUrl =
      typeof raw.coverImageUrl === 'string' && isValidHttpsUrl(raw.coverImageUrl)
        ? raw.coverImageUrl.trim()
        : fallback.coverImageUrl;

    const dayOffCoverUrl =
      typeof raw.dayOffCoverUrl === 'string' && isValidHttpsUrl(raw.dayOffCoverUrl)
        ? raw.dayOffCoverUrl.trim()
        : '';

    return {
      autoYouTube:
        typeof raw.autoYouTube === 'boolean' ? raw.autoYouTube : true,
      lineCfToYouTubeEnabled:
        typeof raw.lineCfToYouTubeEnabled === 'boolean'
          ? raw.lineCfToYouTubeEnabled
          : true,
      status,
      liveUrl,
      platform: detectPlatform(liveUrl),
      scheduleText:
        typeof raw.scheduleText === 'string'
          ? raw.scheduleText.trim()
          : fallback.scheduleText,
      announcement:
        typeof raw.announcement === 'string'
          ? raw.announcement.trim()
          : fallback.announcement,
      coverImageUrl,
      dayOffCoverUrl,
      updatedAt:
        typeof raw.updatedAt === 'string' ? raw.updatedAt : fallback.updatedAt,
    };
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'failed to load live config from KV',
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    return fallback;
  }
}

export type SaveConfigResult =
  | { ok: true; config: LiveConfig }
  | { ok: false; error: string };

export async function saveLiveConfig(
  kv: KVNamespace,
  input: Partial<LiveConfig>,
  defaultCoverUrl?: string,
): Promise<SaveConfigResult> {
  const status = input.status;
  if (!status || !VALID_STATUSES.has(status)) {
    return {
      ok: false,
      error: 'สถานะไลฟ์ไม่ถูกต้อง (ต้องเป็น live, upcoming หรือ off)',
    };
  }

  const liveUrl = typeof input.liveUrl === 'string' ? input.liveUrl.trim() : '';
  if (liveUrl && !isValidHttpsUrl(liveUrl)) {
    return {
      ok: false,
      error: 'ลิงก์ไลฟ์สดต้องขึ้นต้นด้วย https:// เท่านั้น',
    };
  }

  const rawCover =
    typeof input.coverImageUrl === 'string' ? input.coverImageUrl.trim() : '';
  if (rawCover && !isValidHttpsUrl(rawCover)) {
    return {
      ok: false,
      error: 'ลิงก์รูปปก Flex Message ต้องขึ้นต้นด้วย https:// เท่านั้น',
    };
  }

  const rawDayOffCover =
    typeof input.dayOffCoverUrl === 'string' ? input.dayOffCoverUrl.trim() : '';
  if (rawDayOffCover && !isValidHttpsUrl(rawDayOffCover)) {
    return {
      ok: false,
      error: 'ลิงก์รูปปกงดไลฟ์ต้องขึ้นต้นด้วย https:// เท่านั้น',
    };
  }

  const scheduleText =
    typeof input.scheduleText === 'string'
      ? input.scheduleText.trim().slice(0, 160)
      : '';

  const announcement =
    typeof input.announcement === 'string'
      ? input.announcement.trim().slice(0, 400)
      : '';

  const fallback = getDefaultConfig(defaultCoverUrl);
  const nextConfig: LiveConfig = {
    autoYouTube:
      typeof input.autoYouTube === 'boolean' ? input.autoYouTube : true,
    lineCfToYouTubeEnabled:
      typeof input.lineCfToYouTubeEnabled === 'boolean'
        ? input.lineCfToYouTubeEnabled
        : true,
    status,
    liveUrl,
    platform: detectPlatform(liveUrl),
    scheduleText,
    announcement,
    coverImageUrl: rawCover || fallback.coverImageUrl,
    dayOffCoverUrl: rawDayOffCover,
    updatedAt: new Date().toISOString(),
  };

  await kv.put(CONFIG_KV_KEY, JSON.stringify(nextConfig));
  return { ok: true, config: nextConfig };
}
