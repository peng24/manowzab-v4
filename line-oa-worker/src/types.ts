export type LiveStatus = 'live' | 'upcoming' | 'off';

export type LivePlatform = 'youtube' | 'facebook' | 'tiktok' | 'other';

export type KeywordCategory = 'live' | 'shipping' | 'replay' | null;

export interface LiveConfig {
  autoYouTube: boolean;
  lineCfToYouTubeEnabled: boolean;
  status: LiveStatus;
  liveUrl: string;
  platform: LivePlatform;
  scheduleText: string;
  announcement: string;
  coverImageUrl: string;
  dayOffCoverUrl: string;
  updatedAt: string;
}

export interface YouTubeVideoItem {
  videoId: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  publishedAt: string;
  liveChatId?: string;
}

export interface YouTubeChannelState {
  channelId: string;
  isLive: boolean;
  liveVideo: YouTubeVideoItem | null;
  recentReplays: YouTubeVideoItem[];
  checkedAt: string;
}

export interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  timestamp?: number;
  mode?: string;
  deliveryContext?: {
    isRedelivery?: boolean;
  };
  source?: {
    type?: string;
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  message?: {
    id?: string;
    type?: string;
    text?: string;
  };
}

export interface LineWebhookBody {
  destination?: string;
  events?: LineWebhookEvent[];
}

export interface LineTextMessage {
  type: 'text';
  text: string;
}

export interface LineFlexMessage {
  type: 'flex';
  altText: string;
  contents: Record<string, unknown>;
}

export type LineMessagePayload = LineTextMessage | LineFlexMessage;
