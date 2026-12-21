/**
 * Customer Spend Tier System (Single Source of Truth)
 *
 * Calculates a clean, display-only emoji tier from a customer's cumulative real
 * purchase amount (`address_book/{key}/salesStats.totalSpent` synced from SalesPilot).
 *
 * Never persist tier emojis into Firebase customer names, nicknames, labels, or TTS.
 */

export const CUSTOMER_TIER_LIST = Object.freeze([
  Object.freeze({
    id: "new",
    emoji: "🌱",
    label: "ลูกค้าใหม่",
    shortLabel: "ใหม่",
    minSpent: 0,
    maxSpent: 0,
    rangeText: "฿0",
    isVip: false,
  }),
  Object.freeze({
    id: "member",
    emoji: "🌸",
    label: "ลูกค้าทั่วไป",
    shortLabel: "ทั่วไป",
    minSpent: 1,
    maxSpent: 999,
    rangeText: "฿1 – ฿999",
    isVip: false,
  }),
  Object.freeze({
    id: "regular",
    emoji: "⭐",
    label: "ลูกค้าประจำ",
    shortLabel: "ขาประจำ",
    minSpent: 1000,
    maxSpent: 2999,
    rangeText: "฿1,000 – ฿2,999",
    isVip: false,
  }),
  Object.freeze({
    id: "silver",
    emoji: "💜",
    label: "Silver VIP",
    shortLabel: "Silver",
    minSpent: 3000,
    maxSpent: 9999,
    rangeText: "฿3,000 – ฿9,999",
    isVip: true,
  }),
  Object.freeze({
    id: "gold",
    emoji: "👑",
    label: "Gold VIP",
    shortLabel: "Gold",
    minSpent: 10000,
    maxSpent: 19999,
    rangeText: "฿10,000 – ฿19,999",
    isVip: true,
  }),
  Object.freeze({
    id: "diamond",
    emoji: "💎",
    label: "Diamond VIP",
    shortLabel: "Diamond",
    minSpent: 20000,
    maxSpent: Infinity,
    rangeText: "฿20,000+",
    isVip: true,
  }),
]);

// Highest-to-lowest lookup order for O(1) threshold resolution
const TIERS_DESC = Object.freeze([...CUSTOMER_TIER_LIST].reverse());
const NEW_TIER = CUSTOMER_TIER_LIST[0];

/**
 * Normalize spend value safely to a non-negative finite number.
 * @param {number|string|null|undefined} rawSpend
 * @returns {number}
 */
export function normalizeCustomerSpend(rawSpend) {
  const num = Number(rawSpend);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}

/**
 * Resolve customer tier from cumulative purchase amount (THB).
 * @param {number|string|null|undefined} totalSpent
 * @returns {Readonly<{id: string, emoji: string, label: string, shortLabel: string, minSpent: number, maxSpent: number, rangeText: string, isVip: boolean}>}
 */
export function getCustomerTierBySpend(totalSpent) {
  const spend = normalizeCustomerSpend(totalSpent);
  if (spend <= 0) return NEW_TIER;
  for (let i = 0; i < TIERS_DESC.length; i++) {
    if (spend >= TIERS_DESC[i].minSpent) {
      return TIERS_DESC[i];
    }
  }
  return NEW_TIER;
}

/**
 * Resolve customer tier from a customer meta/record object.
 * Accepts `useCustomerStore().getCustomerMetaByName(...)` or `AddressPage` customer objects.
 * @param {object|null|undefined} meta
 */
export function getCustomerTierFromMeta(meta) {
  if (!meta || typeof meta !== "object") return NEW_TIER;
  const spend = meta.realTotalSpent ?? meta.totalSpent ?? 0;
  return getCustomerTierBySpend(spend);
}

/**
 * Format compact baht amount string (e.g. "฿12,450") for clean micro-pills.
 * Returns "" when spend <= 0.
 * @param {number|string|null|undefined} totalSpent
 * @returns {string}
 */
export function formatCustomerSpendAmount(totalSpent) {
  const spend = normalizeCustomerSpend(totalSpent);
  if (spend <= 0) return "";
  return `฿${Math.round(spend).toLocaleString()}`;
}

/**
 * Build a clean, informative Thai tooltip for a customer's tier emoji & spend chip.
 * @param {object|number|null|undefined} metaOrSpend
 * @returns {string}
 */
export function formatCustomerTierTooltip(metaOrSpend) {
  const isObj = metaOrSpend && typeof metaOrSpend === "object";
  const spend = normalizeCustomerSpend(
    isObj ? (metaOrSpend.realTotalSpent ?? metaOrSpend.totalSpent ?? 0) : metaOrSpend
  );
  const tier = getCustomerTierBySpend(spend);

  if (spend <= 0) {
    return `${tier.emoji} ${tier.label} • ยังไม่มียอดซื้อสะสม`;
  }

  const parts = [
    `${tier.emoji} ${tier.label}`,
    `ยอดซื้อสะสม ฿${Math.round(spend).toLocaleString()}`,
  ];

  if (isObj) {
    const yearSpent = normalizeCustomerSpend(metaOrSpend.realYearSpent ?? metaOrSpend.yearSpent);
    const orderCount = normalizeCustomerSpend(metaOrSpend.realOrderCount ?? metaOrSpend.orderCount);
    const spendRank = normalizeCustomerSpend(metaOrSpend.realSpendRank ?? metaOrSpend.spendRank);
    if (yearSpent > 0) parts.push(`ปีนี้ ฿${Math.round(yearSpent).toLocaleString()}`);
    if (orderCount > 0) parts.push(`${Math.round(orderCount)} บิล`);
    if (spendRank > 0) parts.push(`อันดับ #${Math.round(spendRank)}`);
  }

  return parts.join(" • ");
}
