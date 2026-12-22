import { isValidHttpsUrl } from './config';
import type {
  KeywordCategory,
  LineFlexMessage,
  LineMessagePayload,
  LineTextMessage,
  LiveConfig,
  LivePlatform,
  YouTubeChannelState,
  YouTubeVideoItem,
} from './types';

export const RICH_MENU_TEXTS = {
  live: 'เข้าชมไลฟ์สด',
  shipping: 'ค่าส่ง & กติกา',
  replay: 'เอฟย้อนหลัง / ฝากของ',
} as const;

const REPLAY_KEYWORDS = ['เอฟย้อนหลัง', 'ย้อนหลัง', 'ฝากของ'];
const SHIPPING_KEYWORDS = ['ค่าส่ง', 'โอน', 'ปลายทาง', 'กติกา'];
const LIVE_KEYWORDS = [
  'เข้าชมไลฟ์สด',
  'ไลฟ์สด',
  'ดูไลฟ์',
  'ขอลิงก์',
  'ขอลิ้งค์',
  'ขอลิ้ง',
  'ไลฟ์',
];

export function isRichMenuTap(rawText: string): KeywordCategory {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (text === RICH_MENU_TEXTS.live) return 'live';
  if (text === RICH_MENU_TEXTS.shipping) return 'shipping';
  if (text === RICH_MENU_TEXTS.replay) return 'replay';
  return null;
}

export function matchKeywordCategory(rawText: string): KeywordCategory {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text) return null;

  const richMenu = isRichMenuTap(text);
  if (richMenu) return richMenu;

  const normalized = text.toLowerCase();

  if (REPLAY_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return 'replay';
  }

  if (SHIPPING_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return 'shipping';
  }

  if (LIVE_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return 'live';
  }

  return null;
}

function getPlatformLabel(platform: LivePlatform): string {
  switch (platform) {
    case 'youtube':
      return 'YouTube Live';
    case 'facebook':
      return 'Facebook Live';
    case 'tiktok':
      return 'TikTok Live';
    default:
      return 'ไลฟ์สดออนไลน์';
  }
}

function formatThaiShortDate(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return '';
  try {
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      timeZone: 'Asia/Bangkok',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

export function buildLiveFlexMessage(
  config: LiveConfig,
  shopName = 'มะนาวแซ่บ',
  ytState: YouTubeChannelState | null = null,
  channelUrl?: string,
  defaultDayOffCoverUrl?: string,
): LineFlexMessage {
  const useAutoYouTube = config.autoYouTube !== false && config.status !== 'off';
  const latestReplay = ytState?.recentReplays?.[0] ?? null;

  // Resolve effective state:
  // 1) Manual "off" always takes precedence (shop owner explicitly announced day off)
  // 2) Auto YouTube live -> LIVE NOW with real YouTube stream link & thumbnail
  // 3) Auto YouTube ended -> Show THAT latest live video labeled as Replay ("ดูย้อนหลังได้")
  // 4) Manual mode -> Use manual config from /admin
  let effectiveMode: 'live' | 'auto_replay' | 'upcoming' | 'off';
  let effectiveUrl = config.liveUrl;
  let effectiveCover = config.coverImageUrl;
  let effectiveHeadline = '';
  let effectivePlatformLabel = getPlatformLabel(config.platform);
  let effectiveSubtext = config.announcement;

  if (config.status === 'off') {
    effectiveMode = 'off';
    effectiveHeadline = `แจ้งข่าวจากร้าน${shopName}`;
    effectiveCover =
      (config.dayOffCoverUrl && isValidHttpsUrl(config.dayOffCoverUrl)
        ? config.dayOffCoverUrl
        : '') ||
      (defaultDayOffCoverUrl && isValidHttpsUrl(defaultDayOffCoverUrl)
        ? defaultDayOffCoverUrl
        : '') ||
      config.coverImageUrl;
    if (!effectiveUrl && latestReplay) {
      effectiveUrl = latestReplay.url;
      effectivePlatformLabel = 'YouTube';
    }
  } else if (useAutoYouTube && ytState?.isLive && ytState.liveVideo) {
    effectiveMode = 'live';
    effectiveUrl = ytState.liveVideo.url;
    effectiveCover = ytState.liveVideo.thumbnailUrl;
    effectiveHeadline = truncateText(ytState.liveVideo.title, 90);
    effectivePlatformLabel = 'YouTube Live';
  } else if (useAutoYouTube && latestReplay) {
    effectiveMode = 'auto_replay';
    effectiveUrl = latestReplay.url;
    effectiveCover = latestReplay.thumbnailUrl;
    effectiveHeadline = truncateText(latestReplay.title, 90);
    effectivePlatformLabel = 'YouTube ย้อนหลัง';
    effectiveSubtext =
      'ยังเอฟย้อนหลังได้นะคะ พิมพ์วันที่ไลฟ์ + เบอร์สินค้าส่งในแชทได้เลยค่า 🍋';
  } else if (config.status === 'live') {
    effectiveMode = 'live';
    effectiveHeadline = `ร้าน${shopName} เปิดไลฟ์แล้วค่า 🔥`;
  } else {
    effectiveMode = 'upcoming';
    effectiveHeadline = `เตรียมตัวเจอกันรอบหน้า! 🍋`;
    if (!effectiveUrl && channelUrl && isValidHttpsUrl(channelUrl)) {
      effectiveUrl = channelUrl;
      effectivePlatformLabel = 'YouTube';
    }
  }

  const hasValidUrl = isValidHttpsUrl(effectiveUrl);
  const hasValidCover = isValidHttpsUrl(effectiveCover);

  const statusMeta =
    effectiveMode === 'live'
      ? {
          badgeText: '● กำลังไลฟ์สดอยู่ตอนนี้!',
          badgeBg: '#DC2626',
          badgeColor: '#FFFFFF',
          buttonLabel: 'เข้าชมไลฟ์สดเลย 🎬',
          buttonColor: '#65A30D',
          altText: `🔴 ร้าน${shopName} กำลังไลฟ์สด! กดเข้าชมได้เลย`,
        }
      : effectiveMode === 'auto_replay'
        ? {
            badgeText: '📼 ไลฟ์ล่าสุดจบแล้ว (ดูย้อนหลังได้)',
            badgeBg: '#D97706',
            badgeColor: '#FFFFFF',
            buttonLabel: 'ดูไลฟ์ย้อนหลังล่าสุด ▶️',
            buttonColor: '#D97706',
            altText: `📼 ไลฟ์ล่าสุดร้าน${shopName} จบแล้ว ดูย้อนหลังและเอฟต่อได้เลย`,
          }
        : effectiveMode === 'off'
          ? {
              badgeText: '🌙 วันนี้งดไลฟ์นะคะ',
              badgeBg: '#475569',
              badgeColor: '#FFFFFF',
              buttonLabel: 'ดูไลฟ์ย้อนหลังล่าสุด ▶️',
              buttonColor: '#475569',
              altText: `🌙 ร้าน${shopName} แจ้งงดไลฟ์วันนี้`,
            }
          : {
              badgeText: '⏰ แจ้งเวลารอบถัดไป',
              badgeBg: '#D97706',
              badgeColor: '#FFFFFF',
              buttonLabel: 'เปิดช่องไลฟ์สดล่าสุด',
              buttonColor: '#CA8A04',
              altText: `⏰ แจ้งเวลารอบไลฟ์ถัดไป ร้าน${shopName}`,
            };

  const bodyContents: Record<string, unknown>[] = [
    {
      type: 'box',
      layout: 'horizontal',
      spacing: 'sm',
      alignItems: 'center',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: statusMeta.badgeBg,
          cornerRadius: '99px',
          paddingTop: '4px',
          paddingBottom: '4px',
          paddingStart: '12px',
          paddingEnd: '12px',
          flex: 0,
          contents: [
            {
              type: 'text',
              text: statusMeta.badgeText,
              color: statusMeta.badgeColor,
              size: 'xs',
              weight: 'bold',
            },
          ],
        },
        ...(hasValidUrl
          ? [
              {
                type: 'text',
                text: effectivePlatformLabel,
                size: 'xs',
                color: '#64748B',
                weight: 'bold',
                align: 'end',
              },
            ]
          : []),
      ],
    },
    {
      type: 'text',
      text: effectiveHeadline,
      weight: 'bold',
      size: 'md',
      color: '#0F172A',
      margin: 'md',
      wrap: true,
    },
  ];

  if (config.scheduleText) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      backgroundColor: '#FEF9C3',
      cornerRadius: '10px',
      paddingAll: '10px',
      margin: 'md',
      spacing: 'sm',
      contents: [
        {
          type: 'text',
          text: effectiveMode === 'live' ? '📌 รอบไลฟ์:' : '🗓️ รอบถัดไป:',
          size: 'xs',
          color: '#854D0E',
          weight: 'bold',
          flex: 0,
        },
        {
          type: 'text',
          text: config.scheduleText,
          size: 'xs',
          color: '#713F12',
          weight: 'bold',
          wrap: true,
        },
      ],
    });
  }

  if (effectiveSubtext) {
    bodyContents.push({
      type: 'text',
      text: effectiveSubtext,
      size: 'sm',
      color: '#334155',
      margin: 'md',
      wrap: true,
    });
  }

  const footerContents: Record<string, unknown>[] = [];
  if (hasValidUrl) {
    footerContents.push({
      type: 'button',
      style: 'primary',
      color: statusMeta.buttonColor,
      height: 'md',
      action: {
        type: 'uri',
        label: statusMeta.buttonLabel,
        uri: effectiveUrl,
      },
    });
  } else {
    footerContents.push({
      type: 'text',
      text: 'กำลังเตรียมลิงก์ไลฟ์สดรอบล่าสุด สักครู่นะคะ 🙏',
      size: 'xs',
      color: '#64748B',
      align: 'center',
      wrap: true,
    });
  }

  footerContents.push({
    type: 'text',
    text: `ร้าน${shopName} เสื้อมือสองคัดเกรด 🍋`,
    size: 'xxs',
    color: '#94A3B8',
    align: 'center',
    margin: 'sm',
  });

  const bubble: Record<string, unknown> = {
    type: 'bubble',
    size: 'mega',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '18px',
      contents: bodyContents,
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      paddingTop: '4px',
      paddingBottom: '14px',
      paddingStart: '18px',
      paddingEnd: '18px',
      contents: footerContents,
    },
  };

  if (hasValidCover) {
    bubble.hero = {
      type: 'image',
      url: effectiveCover,
      size: 'full',
      aspectRatio: '16:9',
      aspectMode: 'cover',
      ...(hasValidUrl
        ? {
            action: {
              type: 'uri',
              uri: effectiveUrl,
            },
          }
        : {}),
    };
  }

  return {
    type: 'flex',
    altText: statusMeta.altText,
    contents: bubble,
  };
}

export function buildReplayCarouselFlex(
  replays: YouTubeVideoItem[],
  shopName = 'มะนาวแซ่บ',
): LineFlexMessage | null {
  const validItems = replays
    .filter((item) => isValidHttpsUrl(item.url) && isValidHttpsUrl(item.thumbnailUrl))
    .slice(0, 5);

  if (validItems.length === 0) return null;

  const bubbles = validItems.map((item, idx) => {
    const dateLabel = formatThaiShortDate(item.publishedAt);
    const badgeLabel = idx === 0 ? '📼 ย้อนหลังล่าสุด' : '📼 ไลฟ์ย้อนหลัง';

    return {
      type: 'bubble',
      size: 'kilo',
      hero: {
        type: 'image',
        url: item.thumbnailUrl,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        action: {
          type: 'uri',
          uri: item.url,
        },
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '14px',
        spacing: 'sm',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            alignItems: 'center',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                backgroundColor: idx === 0 ? '#D97706' : '#65A30D',
                cornerRadius: '99px',
                paddingTop: '3px',
                paddingBottom: '3px',
                paddingStart: '9px',
                paddingEnd: '9px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: badgeLabel,
                    size: 'xxs',
                    color: '#FFFFFF',
                    weight: 'bold',
                  },
                ],
              },
              ...(dateLabel
                ? [
                    {
                      type: 'text',
                      text: dateLabel,
                      size: 'xxs',
                      color: '#64748B',
                      align: 'end',
                      weight: 'bold',
                    },
                  ]
                : []),
            ],
          },
          {
            type: 'text',
            text: truncateText(item.title, 72),
            size: 'sm',
            weight: 'bold',
            color: '#0F172A',
            wrap: true,
            maxLines: 3,
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingTop: '0px',
        paddingBottom: '12px',
        paddingStart: '14px',
        paddingEnd: '14px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: idx === 0 ? '#D97706' : '#65A30D',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'ดูไลฟ์ย้อนหลังนี้ ▶️',
              uri: item.url,
            },
          },
        ],
      },
    };
  });

  return {
    type: 'flex',
    altText: `📼 รวมไลฟ์ย้อนหลังล่าสุด ร้าน${shopName} (${validItems.length} คลิป)`,
    contents: {
      type: 'carousel',
      contents: bubbles,
    },
  };
}

export function buildShippingReply(): LineTextMessage {
  return {
    type: 'text',
    text: [
      '📦 ค่าส่ง & กติการ้านมะนาวแซ่บ 🍋',
      '',
      'โอนเงินค่าส่ง 40 บาท เก็บเงินปลายทาง 50 บาท ฝากของได้ อยากให้ส่งตอนไหนทักบอกแม่ค้าได้เลย',
      '',
      '✅ ค่าส่งเหมาๆ ไม่บวกเพิ่ม',
      '✅ สะสม/ฝากของรวมหลายไลฟ์ได้ค่ะ',
      '✅ พร้อมส่งเมื่อไหร่ พิมพ์บอกแม่ค้าในแชทนี้ได้เลยนะคะ 💬',
    ].join('\n'),
  };
}

export function buildReplayReply(): LineTextMessage {
  return {
    type: 'text',
    text: [
      '🛍️ วิธีเอฟย้อนหลัง / ฝากของ ร้านมะนาวแซ่บ 🍋',
      '',
      'ดูไลฟ์ย้อนหลังด้านบนแล้วถูกใจตัวไหน พิมพ์ส่งในแชทนี้ได้เลยค่ะ:',
      '1️⃣ พิมพ์ "วันที่ไลฟ์"',
      '2️⃣ ตามด้วย "หมายเลขสินค้า (เบอร์)" ที่ต้องการ',
      '',
      '📝 ตัวอย่าง:',
      '"ไลฟ์วันที่ 19 ธ.ค. รับเบอร์ 12, 25 ค่ะ"',
      '',
      '📦 แม่ค้าเช็กของให้แล้วแจ้งยอดกลับนะคะ ฝากของรวมไว้ก่อนได้ อยากให้ส่งตอนไหนทักบอกแม่ค้าได้เลยค่า ✨',
    ].join('\n'),
  };
}

export interface ReplyBuildOptions {
  includeReplayGuide?: boolean;
  defaultDayOffCoverUrl?: string;
}

export function buildReplyMessages(
  category: Exclude<KeywordCategory, null>,
  config: LiveConfig,
  shopName = 'มะนาวแซ่บ',
  ytState: YouTubeChannelState | null = null,
  channelUrl?: string,
  options: ReplyBuildOptions = {},
): LineMessagePayload[] {
  const includeReplayGuide = options.includeReplayGuide !== false;

  switch (category) {
    case 'live':
      return [
        buildLiveFlexMessage(
          config,
          shopName,
          ytState,
          channelUrl,
          options.defaultDayOffCoverUrl,
        ),
      ];
    case 'shipping':
      return [buildShippingReply()];
    case 'replay': {
      const messages: LineMessagePayload[] = [];
      if (config.autoYouTube !== false && ytState?.recentReplays?.length) {
        const carousel = buildReplayCarouselFlex(ytState.recentReplays, shopName);
        if (carousel) {
          messages.push(carousel);
        }
      }
      if (includeReplayGuide || messages.length === 0) {
        messages.push(buildReplayReply());
      }
      return messages;
    }
  }
}
