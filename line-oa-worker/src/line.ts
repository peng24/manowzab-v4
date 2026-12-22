import { timingSafeEqualString } from './auth';
import type { LineMessagePayload } from './types';

const encoder = new TextEncoder();

export const LINE_REPLY_ENDPOINT = 'https://api.line.me/v2/bot/message/reply';

const DUMMY_REPLY_TOKENS = new Set([
  '00000000000000000000000000000000',
  'ffffffffffffffffffffffffffffffff',
]);

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function computeLineSignature(
  rawBody: string,
  channelSecret: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(channelSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
  return bytesToBase64(new Uint8Array(signature));
}

export async function verifyLineSignature(
  rawBody: string,
  signatureHeader: string | null,
  channelSecret: string,
): Promise<boolean> {
  if (!signatureHeader || !channelSecret) {
    return false;
  }
  const expected = await computeLineSignature(rawBody, channelSecret);
  return timingSafeEqualString(signatureHeader.trim(), expected);
}

export function isDummyReplyToken(replyToken: string | undefined): boolean {
  if (!replyToken) return true;
  return DUMMY_REPLY_TOKENS.has(replyToken.trim().toLowerCase());
}

export interface LineReplyResult {
  ok: boolean;
  status: number;
  skipped?: boolean;
  error?: string;
}

/**
 * Replies to a LINE user strictly via the free Reply API (`/v2/bot/message/reply`).
 * Never uses Push / Multicast / Broadcast APIs so monthly quota is always 0.
 */
export async function replyToLine(
  replyToken: string,
  messages: LineMessagePayload[],
  channelAccessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<LineReplyResult> {
  if (isDummyReplyToken(replyToken) || messages.length === 0) {
    return { ok: true, status: 200, skipped: true };
  }

  const response = await fetcher(LINE_REPLY_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${channelAccessToken}`,
    },
    body: JSON.stringify({
      replyToken,
      messages: messages.slice(0, 5),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    return {
      ok: false,
      status: response.status,
      error: errorText.slice(0, 500),
    };
  }

  return { ok: true, status: response.status };
}
