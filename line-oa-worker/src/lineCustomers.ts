import { sanitizeLineDisplayName } from './cfBooking';

export interface LineCustomerRecord {
  userId: string;
  lineDisplayName: string;
  mappedNickname: string; // Empty string = NOT mapped yet (will NOT auto-post to YouTube Live Chat)
  ignored?: boolean; // True = deleted/dismissed by shop owner (hidden from list, never auto-posts)
  lastMessage: string;
  lastSeenAt: string;
  updatedAt: string;
}

export const LINE_CUSTOMERS_KV_KEY = 'manowzab:line_customers:v1';
export const NICKNAME_CATALOG_KV_KEY = 'manowzab:nickname_catalog:v1';
const MAX_STORED_CUSTOMERS = 300;
const MAX_CATALOG_NAMES = 2000;

export async function loadLineCustomersMap(
  kv: KVNamespace,
): Promise<Record<string, LineCustomerRecord>> {
  try {
    const raw = await kv.get<Record<string, LineCustomerRecord>>(
      LINE_CUSTOMERS_KV_KEY,
      'json',
    );
    if (!raw || typeof raw !== 'object') return {};
    return raw;
  } catch {
    return {};
  }
}

async function saveLineCustomersMap(
  kv: KVNamespace,
  map: Record<string, LineCustomerRecord>,
): Promise<void> {
  const entries = Object.values(map);
  if (entries.length > MAX_STORED_CUSTOMERS) {
    entries.sort((a, b) => {
      const aPriority = a.mappedNickname ? 2 : a.ignored ? 1 : 0;
      const bPriority = b.mappedNickname ? 2 : b.ignored ? 1 : 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
      return Date.parse(b.lastSeenAt || '0') - Date.parse(a.lastSeenAt || '0');
    });
    const trimmed: Record<string, LineCustomerRecord> = {};
    for (const item of entries.slice(0, MAX_STORED_CUSTOMERS)) {
      trimmed[item.userId] = item;
    }
    await kv.put(LINE_CUSTOMERS_KV_KEY, JSON.stringify(trimmed));
    return;
  }
  await kv.put(LINE_CUSTOMERS_KV_KEY, JSON.stringify(map));
}

export async function getLineCustomer(
  kv: KVNamespace,
  userId: string | undefined,
): Promise<LineCustomerRecord | null> {
  if (!userId) return null;
  const map = await loadLineCustomersMap(kv);
  return map[userId] ?? null;
}

export async function recordLineCustomerActivity(
  kv: KVNamespace,
  userId: string,
  lineDisplayName: string,
  lastMessage: string,
): Promise<LineCustomerRecord> {
  const map = await loadLineCustomersMap(kv);
  const existing = map[userId];
  const now = new Date().toISOString();

  const record: LineCustomerRecord = {
    userId,
    lineDisplayName: lineDisplayName.trim() || existing?.lineDisplayName || 'ลูกค้าไลน์',
    mappedNickname: existing?.ignored ? '' : (existing?.mappedNickname ?? ''),
    ignored: Boolean(existing?.ignored),
    lastMessage: lastMessage.trim().slice(0, 80),
    lastSeenAt: now,
    updatedAt: existing?.updatedAt || now,
  };

  map[userId] = record;
  await saveLineCustomersMap(kv, map);
  return record;
}

export async function setLineCustomerNickname(
  kv: KVNamespace,
  userId: string,
  rawNickname: string,
): Promise<{ ok: true; record: LineCustomerRecord } | { ok: false; error: string }> {
  const cleanUserId = userId.trim();
  if (!cleanUserId) {
    return { ok: false, error: 'ไม่พบรหัสลูกค้า LINE (userId)' };
  }

  const map = await loadLineCustomersMap(kv);
  const existing = map[cleanUserId];
  if (!existing) {
    return { ok: false, error: 'ไม่พบรายชื่อลูกค้าคนนี้ในระบบ' };
  }

  const trimmed = rawNickname.trim();
  const mappedNickname = trimmed ? sanitizeLineDisplayName(trimmed) : '';
  const now = new Date().toISOString();

  const updated: LineCustomerRecord = {
    ...existing,
    mappedNickname,
    ignored: false,
    updatedAt: now,
  };

  map[cleanUserId] = updated;
  await saveLineCustomersMap(kv, map);

  if (mappedNickname) {
    await addNicknameToCatalog(kv, mappedNickname);
  }

  return { ok: true, record: updated };
}

export async function deleteLineCustomer(
  kv: KVNamespace,
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanUserId = userId.trim();
  if (!cleanUserId) {
    return { ok: false, error: 'ไม่พบรหัสลูกค้า LINE (userId)' };
  }

  const map = await loadLineCustomersMap(kv);
  const existing = map[cleanUserId];
  if (!existing) {
    return { ok: true };
  }

  // Mark ignored=true and clear mappedNickname so they stay hidden and never auto-post
  map[cleanUserId] = {
    ...existing,
    mappedNickname: '',
    ignored: true,
    updatedAt: new Date().toISOString(),
  };
  await saveLineCustomersMap(kv, map);
  return { ok: true };
}

export async function listLineCustomersSorted(
  kv: KVNamespace,
): Promise<LineCustomerRecord[]> {
  const map = await loadLineCustomersMap(kv);
  return Object.values(map)
    .filter((c) => !c.ignored)
    .sort((a, b) => Date.parse(b.lastSeenAt || '0') - Date.parse(a.lastSeenAt || '0'));
}

export async function loadNicknameCatalog(kv: KVNamespace): Promise<string[]> {
  try {
    const raw = await kv.get<string[]>(NICKNAME_CATALOG_KV_KEY, 'json');
    if (!Array.isArray(raw)) return [];
    return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  } catch {
    return [];
  }
}

export async function saveNicknameCatalog(
  kv: KVNamespace,
  rawNames: string[],
): Promise<string[]> {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of rawNames) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= MAX_CATALOG_NAMES) break;
  }
  cleaned.sort((a, b) => a.localeCompare(b, 'th'));
  await kv.put(NICKNAME_CATALOG_KV_KEY, JSON.stringify(cleaned));
  return cleaned;
}

export async function addNicknameToCatalog(
  kv: KVNamespace,
  name: string,
): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) return;
  const existing = await loadNicknameCatalog(kv);
  if (existing.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
    return;
  }
  await saveNicknameCatalog(kv, [...existing, trimmed]);
}
