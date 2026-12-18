import { computed, watch, getCurrentScope, onScopeDispose } from 'vue';

import { channelIndex, isChannel, normalizeBuyer as normalize } from '../utils/bookingIdentity.js';

// Read only booking fields: queue/lock/colour changes do not invalidate this plan.
export function deliverySyncPlan(stock, customers, videoId) {
  const owners = new Map();
  const channels = channelIndex(stock, customers);
  const identity = (uid, name) => {
    const channel = isChannel(uid) ? uid : channels.get(normalize(name));
    return channel ? 'channel:' + channel : normalize(name);
  };
  for (const [id, item] of Object.entries(stock || {})) {
    if (!item?.owner) continue;
    const key = identity(item.uid, item.owner);
    if (!isChannel(item.uid) && channels.get(normalize(item.owner)) === null) continue;
    if (!owners.has(key)) owners.set(key, { name: item.owner, uid: item.uid || null, items: {} });
    const owner = owners.get(key);
    if (!isChannel(owner.uid)) owner.uid = channels.get(normalize(item.owner)) || item.uid || owner.uid;
    owner.items[id] = {
      bookingKey: `${id}:${item.time || 0}`,
      bookedAt: Number(item.time) || 0,
      price: Number.parseInt(item.price, 10) || 0,
    };
  }
  // Also repair old sessions whose final booking has already been removed.
  for (const [uid, customer] of Object.entries(customers || {})) {
    if (!customer?.name || !customer.sessions?.[videoId]) continue;
    const key = identity(uid, customer.name);
    if (!owners.has(key)) owners.set(key, { name: customer.name, uid, items: {} });
  }
  for (const owner of owners.values()) owner.signature = JSON.stringify([owner.name, owner.uid, owner.items]);
  return owners;
}

export function useDeliveryReconciliation({ stock, customers, videoId, authorized, sync, stockLoaded = () => true, delay = 1000, onFailure }) {
  const plan = computed(() => deliverySyncPlan(stock(), customers(), videoId()));
  // A local RTDB echo can invalidate the Vue computed before the write resolves.
  // Coalesce identical requests, including pending writes. Evict failures for later repair.
  const owners = new Map();
  let currentVideo = null;
  function clear() {
    for (const state of owners.values()) clearTimeout(state.timer);
    owners.clear();
  }
  function schedule(key, owner, video) {
    const signature = owner.signature ?? null; // null denotes a removed owner
    const previous = owners.get(key);
    if (previous?.signature === signature) return;
    if (previous) clearTimeout(previous.timer);
    const state = { owner, signature, timer: null };
    owners.set(key, state);
    async function write(attempt) {
      if (owners.get(key) !== state || !authorized() || !stockLoaded() || videoId() !== video) return;
      try {
        await sync(owner.name, owner.uid, video, stock(), owner.items);
        if (owners.get(key) === state && signature === null) owners.delete(key);
      } catch (error) {
        if (owners.get(key) !== state) return;
        if (attempt < 2) {
          state.timer = setTimeout(() => write(attempt + 1), 1000 * 2 ** attempt);
        } else {
          owners.delete(key);
          console.warn('Delivery reconciliation sync error:', error);
          onFailure?.(owner.name, error);
        }
      }
    }
    state.timer = setTimeout(() => write(0), delay);
  }

  const stop = watch([plan, videoId, authorized, stockLoaded], ([next, video, allowed, loaded]) => {
    if (currentVideo !== video || !allowed || !loaded || !video || video === 'demo') clear();
    currentVideo = video;
    if (!allowed || !loaded || !video || video === 'demo') return;
    const activeNames = new Set();
    for (const [key, owner] of next) {
      activeNames.add(normalize(owner.name));
      schedule(key, owner, video);
    }
    for (const [key, { owner, timer }] of owners) {
      if (next.has(key)) continue;
      if (!isChannel(owner.uid) && activeNames.has(normalize(owner.name))) {
        // A proxy now resolves to a channel. An empty write by name could undo the new booking.
        clearTimeout(timer);
        owners.delete(key);
        continue;
      }
      schedule(key, { name: owner.name, uid: owner.uid, items: {} }, video);
    }
  }, { immediate: true });
  if (getCurrentScope()) onScopeDispose(clear);
  return () => { stop(); clear(); };
}
