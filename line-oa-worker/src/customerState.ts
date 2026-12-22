export interface NewCustomerState {
  followedAt: string;
  seenShipping: boolean;
  seenReplay: boolean;
}

const NEW_CUSTOMER_PREFIX = 'manowzab:new_customer:';
const NEW_CUSTOMER_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

function getCustomerKey(userId: string): string {
  return `${NEW_CUSTOMER_PREFIX}${userId}`;
}

export async function markNewCustomer(
  kv: KVNamespace,
  userId: string,
): Promise<NewCustomerState> {
  const state: NewCustomerState = {
    followedAt: new Date().toISOString(),
    seenShipping: false,
    seenReplay: false,
  };
  await kv.put(getCustomerKey(userId), JSON.stringify(state), {
    expirationTtl: NEW_CUSTOMER_TTL_SECONDS,
  });
  return state;
}

export async function getNewCustomerState(
  kv: KVNamespace,
  userId: string | undefined,
): Promise<NewCustomerState | null> {
  if (!userId) return null;
  try {
    const raw = await kv.get<NewCustomerState>(getCustomerKey(userId), 'json');
    if (!raw || typeof raw !== 'object') return null;
    return {
      followedAt: typeof raw.followedAt === 'string' ? raw.followedAt : '',
      seenShipping: Boolean(raw.seenShipping),
      seenReplay: Boolean(raw.seenReplay),
    };
  } catch {
    return null;
  }
}

export async function markNewCustomerRuleSeen(
  kv: KVNamespace,
  userId: string,
  current: NewCustomerState,
  rule: 'shipping' | 'replay',
): Promise<void> {
  const next: NewCustomerState = {
    ...current,
    seenShipping: current.seenShipping || rule === 'shipping',
    seenReplay: current.seenReplay || rule === 'replay',
  };

  if (next.seenShipping && next.seenReplay) {
    // Customer has seen both onboarding rules — graduate to returning customer
    if (typeof kv.delete === 'function') {
      await kv.delete(getCustomerKey(userId));
      return;
    }
  }

  await kv.put(getCustomerKey(userId), JSON.stringify(next), {
    expirationTtl: NEW_CUSTOMER_TTL_SECONDS,
  });
}
