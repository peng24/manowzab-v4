import { describe, expect, it } from 'vitest';
import {
  buildLiveFlexMessage,
  buildReplayReply,
  buildReplyMessages,
  buildShippingReply,
  matchKeywordCategory,
  RICH_MENU_TEXTS,
} from '../src/keywords';
import type { LiveConfig, YouTubeChannelState } from '../src/types';

const manualConfig: LiveConfig = {
  autoYouTube: false,
  lineCfToYouTubeEnabled: true,
  status: 'live',
  liveUrl: 'https://www.youtube.com/live/abc123',
  platform: 'youtube',
  scheduleText: 'วันนี้ 19:00 น.',
  announcement: 'รอบนี้ลงเสื้อสวยๆ เพียบค่า',
  coverImageUrl: 'https://example.com/cover.jpg',
  dayOffCoverUrl: '',
  updatedAt: '2026-12-20T12:00:00.000Z',
};

const autoConfig: LiveConfig = {
  ...manualConfig,
  autoYouTube: true,
  status: 'upcoming',
  liveUrl: '',
};

const ytEndedState: YouTubeChannelState = {
  channelId: 'UCaGVyaBd7qQoiaIIuQqEHSg',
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
    {
      videoId: 'ubo4BS6_Yo0',
      title: '🔴ไลฟ์สด 18 ธันวาคม 69 มะนาวแซ่บ',
      url: 'https://www.youtube.com/watch?v=ubo4BS6_Yo0',
      thumbnailUrl: 'https://i.ytimg.com/vi/ubo4BS6_Yo0/hqdefault.jpg',
      publishedAt: '2026-12-19T03:23:43+00:00',
    },
  ],
  checkedAt: '2026-12-20T03:00:00.000Z',
};

describe('matchKeywordCategory', () => {
  it('matches all Rich Menu button texts exactly', () => {
    expect(matchKeywordCategory(RICH_MENU_TEXTS.live)).toBe('live');
    expect(matchKeywordCategory(RICH_MENU_TEXTS.shipping)).toBe('shipping');
    expect(matchKeywordCategory(RICH_MENU_TEXTS.replay)).toBe('replay');
  });

  it('matches live keywords', () => {
    for (const text of ['ไลฟ์', 'ไลฟ์สด', 'ดูไลฟ์', 'ขอลิงก์', 'เข้าชมไลฟ์สด', 'ขอลิ้งหน่อยค่ะ']) {
      expect(matchKeywordCategory(text)).toBe('live');
    }
  });

  it('matches shipping and rules keywords', () => {
    for (const text of ['ค่าส่ง', 'โอน', 'ปลายทาง', 'กติกา', 'ค่าส่งกี่บาทคะ']) {
      expect(matchKeywordCategory(text)).toBe('shipping');
    }
  });

  it('matches replay and hold keywords', () => {
    for (const text of ['เอฟย้อนหลัง', 'ย้อนหลัง', 'ฝากของ', 'ดูไลฟ์ย้อนหลังค่ะ']) {
      expect(matchKeywordCategory(text)).toBe('replay');
    }
  });

  it('returns null for unrelated customer chat', () => {
    expect(matchKeywordCategory('สวัสดีค่ะ')).toBeNull();
    expect(matchKeywordCategory('รับเบอร์ 15 ค่ะ')).toBeNull();
    expect(matchKeywordCategory('   ')).toBeNull();
  });
});

describe('reply builders', () => {
  it('builds Flex Message with LIVE badge and URI button when manual live', () => {
    const msg = buildLiveFlexMessage(manualConfig, 'มะนาวแซ่บ');
    expect(msg.type).toBe('flex');
    expect(msg.altText).toContain('กำลังไลฟ์สด');
    const serialized = JSON.stringify(msg.contents);
    expect(serialized).toContain('กำลังไลฟ์สดอยู่ตอนนี้!');
    expect(serialized).toContain('https://www.youtube.com/live/abc123');
  });

  it('shows latest finished live as Replay automatically when YouTube live ended', () => {
    const msg = buildLiveFlexMessage(autoConfig, 'มะนาวแซ่บ', ytEndedState);
    const serialized = JSON.stringify(msg.contents);
    expect(serialized).toContain('ไลฟ์ล่าสุดจบแล้ว (ดูย้อนหลังได้)');
    expect(serialized).toContain('https://www.youtube.com/watch?v=hHJwB6gLGTQ');
    expect(serialized).toContain('ดูไลฟ์ย้อนหลังล่าสุด');
  });

  it('respects manual off status with default or custom day-off cover and iOS-safe vertical badge', () => {
    const offDefault = buildLiveFlexMessage(
      { ...autoConfig, status: 'off', dayOffCoverUrl: '' },
      'มะนาวแซ่บ',
      ytEndedState,
      undefined,
      'https://manowzab-line-oa.peng24.workers.dev/media/dayoff-default.jpg',
    );
    const serialized = JSON.stringify(offDefault.contents);
    expect(serialized).toContain('วันนี้งดไลฟ์นะคะ');
    expect(serialized).toContain('/media/dayoff-default.jpg');
    expect(serialized).not.toContain('"layout":"baseline"');

    const offCustom = buildLiveFlexMessage(
      { ...autoConfig, status: 'off', dayOffCoverUrl: 'https://manowzab-line-oa.peng24.workers.dev/media/cover/abc12345.jpg' },
      'มะนาวแซ่บ',
      ytEndedState,
      undefined,
      'https://manowzab-line-oa.peng24.workers.dev/media/dayoff-default.jpg',
    );
    expect(JSON.stringify(offCustom.contents)).toContain('/media/cover/abc12345.jpg');
  });

  it('sends replay Flex Carousel + how-to-order text for replay keyword', () => {
    const msgs = buildReplyMessages('replay', autoConfig, 'มะนาวแซ่บ', ytEndedState);
    expect(msgs).toHaveLength(2);
    expect(msgs[0].type).toBe('flex');
    expect(JSON.stringify(msgs[0])).toContain('"type":"carousel"');
    expect(JSON.stringify(msgs[0])).toContain('hHJwB6gLGTQ');
    expect(msgs[1].type).toBe('text');
    expect((msgs[1] as { text: string }).text).toContain('วันที่ไลฟ์');
  });

  it('includes exact shipping rules copy', () => {
    const msg = buildShippingReply();
    expect(msg.type).toBe('text');
    expect(msg.text).toContain(
      'โอนเงินค่าส่ง 40 บาท เก็บเงินปลายทาง 50 บาท ฝากของได้ อยากให้ส่งตอนไหนทักบอกแม่ค้าได้เลย',
    );
  });

  it('includes replay ordering instructions with date + item number', () => {
    const msg = buildReplayReply();
    expect(msg.type).toBe('text');
    expect(msg.text).toContain('วันที่ไลฟ์');
    expect(msg.text).toContain('หมายเลขสินค้า');
  });
});
