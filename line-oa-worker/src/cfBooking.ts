const MAX_ITEM_ID = 500;
const MAX_ITEMS_PER_MESSAGE = 5;
const DEDUP_TTL_SECONDS = 60; // Cloudflare KV minimum TTL is 60s
const PROFILE_CACHE_TTL_SECONDS = 60 * 60 * 24; // 24 hours

// Hard blocklist to prevent False Positives from addresses, payment slips, sizing questions, or cancellations
const BLOCKED_CONTEXT_REGEX =
  /(\d{4,}|โอน|สลิป|บาท|฿|ที่อยู่|โทร|เบอร์โทร|ถนน|ซอย|หมู่|ตำบล|อำเภอ|จังหวัด|แขวง|เขต|กทม|รหัสไปรษณีย์|อก\s*\d|เอว|สะโพก|ยาว|ไซส์|ขนาด|ส่ง|ปลายทาง|ค่าส่ง|กติกา|ฝาก|ย้อนหลัง|วันที่|กี่บาท|เท่าไหร่|เท่าไร|ว่างไหม|มีไหม|ไหม|มั้ย|รึเปล่า|เปล่า|ขอดู|ลอง|ยกเลิก|ไม่เอา|ไม่รับ|ผ่าน|ต\.|อ\.|จ\.)/i;

// Explicit CF prefix: "รับ 15", "เอฟ 15, 22", "cf 12", "จอง 8", "เอา 5", "f12", "#15"
const EXPLICIT_CF_REGEX =
  /^(?:เอฟ|รับ|จอง|เอา|cf|f|#)\s*([0-9#,\s/+&และกับ]+?)(?:\s*(?:ค่ะ|คะ|ครับ|คับ|จ้า|จ้ะ|นะ|นะคะ|นะครับ|ค่า|คร้า|ตัวนี้))?$/i;

// Pure short numbers: "15", "15 22", "15, 22", "#15", "15 ค่ะ"
const PURE_NUMBERS_REGEX =
  /^#?\d{1,3}(?:[\s,/+]+#?\d{1,3}){0,4}(?:\s*(?:ค่ะ|คะ|ครับ|คับ|จ้า|จ้ะ|นะ|นะคะ|นะครับ|ค่า|คร้า))?$/i;

/**
 * Strictly extracts live CF item numbers (1..500) from a LINE OA text message.
 * Returns [] if the message looks like normal chat, address, payment, question, or cancellation.
 */
export function parseLiveCfBooking(rawText: string): number[] {
  const text = rawText.trim().replace(/\s+/g, ' ');
  if (!text || text.length > 45) return [];
  if (BLOCKED_CONTEXT_REGEX.test(text)) return [];

  let numberSegment: string | null = null;

  const explicitMatch = text.match(EXPLICIT_CF_REGEX);
  if (explicitMatch) {
    numberSegment = explicitMatch[1];
  } else if (PURE_NUMBERS_REGEX.test(text)) {
    numberSegment = text;
  }

  if (!numberSegment) return [];

  const matches = numberSegment.match(/\d{1,3}/g);
  if (!matches || matches.length === 0) return [];

  const seen = new Set<number>();
  const result: number[] = [];
  for (const token of matches) {
    const num = Number.parseInt(token, 10);
    if (Number.isFinite(num) && num >= 1 && num <= MAX_ITEM_ID && !seen.has(num)) {
      seen.add(num);
      result.push(num);
      if (result.length >= MAX_ITEMS_PER_MESSAGE) break;
    }
  }
  return result;
}

/**
 * Clean LINE display name so manowzab-v4's extractAdminCustomerName & TTS read it cleanly.
 */
export function sanitizeLineDisplayName(rawName: string | null | undefined): string {
  if (!rawName || typeof rawName !== 'string') return 'ลูกค้าไลน์';
  const cleaned = rawName
    // Keep Thai characters, ASCII letters, spaces (strip digits/emojis/symbols that confuse parser or TTS)
    .replace(/[^ก-๛a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
    .trim();
  return cleaned || 'ลูกค้าไลน์';
}

/**
 * Formats an admin proxy booking message compatible with manowzab-v4's useChatProcessor.
 * Examples:
 *   [15], "พี่นิด"      -> "15 พี่นิด"
 *   [15, 22], "พี่นิด"  -> "15, 22 พี่นิด"
 */
export function formatAdminYouTubeBooking(items: number[], displayName: string): string {
  const safeName = sanitizeLineDisplayName(displayName);
  return `${items.join(', ')} ${safeName}`;
}

/**
 * Per-item deduplication:
 * - Same user + same item within 60s -> skipped (prevents accidental double-post)
 * - Same user + DIFFERENT item -> allowed immediately!
 */
export async function filterUnseenCfItems(
  kv: KVNamespace,
  videoId: string,
  userId: string,
  items: number[],
): Promise<number[]> {
  if (items.length === 0) return [];

  const checks = await Promise.all(
    items.map(async (item) => {
      const key = `manowzab:cf_dedup:${videoId}:${userId}:${item}`;
      const exists = await kv.get(key);
      return { item, key, exists: Boolean(exists) };
    }),
  );

  const unseen = checks.filter((c) => !c.exists);
  if (unseen.length > 0) {
    await Promise.all(
      unseen.map((c) =>
        kv.put(c.key, '1', { expirationTtl: DEDUP_TTL_SECONDS }),
      ),
    );
  }

  return unseen.map((c) => c.item);
}

/**
 * Fetches and caches the LINE user's displayName via LINE Profile API.
 */
export async function getLineUserDisplayName(
  kv: KVNamespace,
  userId: string | undefined,
  channelAccessToken: string,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  if (!userId) return 'ลูกค้าไลน์';

  const cacheKey = `manowzab:line_profile:${userId}`;
  try {
    const cached = await kv.get(cacheKey);
    if (cached && typeof cached === 'string') {
      return cached;
    }
  } catch {
    // ignore KV read failure
  }

  try {
    const res = await fetcher(
      `https://api.line.me/v2/bot/profile/${encodeURIComponent(userId)}`,
      {
        headers: {
          Authorization: `Bearer ${channelAccessToken}`,
        },
      },
    );
    if (res.ok) {
      const data = (await res.json()) as { displayName?: string };
      const cleanName = sanitizeLineDisplayName(data.displayName);
      await kv
        .put(cacheKey, cleanName, { expirationTtl: PROFILE_CACHE_TTL_SECONDS })
        .catch(() => {});
      return cleanName;
    }
  } catch {
    // fallback below
  }

  return 'ลูกค้าไลน์';
}
