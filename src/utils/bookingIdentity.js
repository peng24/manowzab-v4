// A real channel ID survives nickname changes. Synthetic IDs only identify a draft.
export const isChannel = id => typeof id === 'string' && /^UC[\w-]{6,}$/.test(id);
export const normalizeBuyer = name => String(name ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

export function sameBuyer(entry, uid, name, compare = (a, b) => normalizeBuyer(a) === normalizeBuyer(b)) {
  if (!entry) return false;
  if (isChannel(uid) && isChannel(entry.uid)) return uid === entry.uid;
  return !!((uid && entry.uid === uid) || (name && entry.owner && compare(entry.owner, name)));
}

export function channelIndex(stock, customers = {}) {
  const index = new Map();
  function add(name, id) {
    if (!isChannel(id)) return;
    const key = normalizeBuyer(name);
    index.set(key, index.has(key) && index.get(key) !== id ? null : id);
  }
  for (const item of Object.values(stock || {})) if (item?.owner) add(item.owner, item.uid);
  for (const [uid, customer] of Object.entries(customers || {})) add(customer?.name, uid);
  return index;
}
