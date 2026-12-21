/**
 * Customer Spend Tier System (Single Source of Truth)
 *
 * Calculates a clean, display-only 6-tier rank badge from a customer's cumulative
 * real purchase amount (`address_book/{key}/salesStats.totalSpent` synced from SalesPilot).
 *
 * Visual icons are custom Nano Banana 3D glossy rank badges (transparent RGBA WebP)
 * with Unicode emoji fallbacks for tooltips and plain-text accessibility.
 *
 * Never persist tier badges/emojis into Firebase customer names, nicknames, labels, or TTS.
 */

import tierNewIcon from "../assets/tiers/tier-new.webp";
import tierBronzeIcon from "../assets/tiers/tier-bronze.webp";
import tierSilverIcon from "../assets/tiers/tier-silver.webp";
import tierGoldIcon from "../assets/tiers/tier-gold.webp";
import tierRoyalIcon from "../assets/tiers/tier-royal.webp";
import tierDiamondIcon from "../assets/tiers/tier-diamond.webp";

export const CUSTOMER_TIER_LIST = Object.freeze([
  Object.freeze({
    id: "new",
    level: 1,
    icon: tierNewIcon,
    emoji: "🌱",
    label: "ลูกค้าใหม่",
    shortLabel: "ใหม่",
    minSpent: 0,
    maxSpent: 0,
    rangeText: "฿0",
    isVip: false,
  }),
  Object.freeze({
    id: "bronze",
    level: 2,
    icon: tierBronzeIcon,
    emoji: "🥉",
    label: "Bronze",
    shortLabel: "Bronze",
    minSpent: 1,
    maxSpent: 999,
    rangeText: "฿1 – ฿999",
    isVip: false,
  }),
  Object.freeze({
    id: "silver",
    level: 3,
    icon: tierSilverIcon,
    emoji: "🥈",
    label: "Silver",
    shortLabel: "Silver",
    minSpent: 1000,
    maxSpent: 2999,
    rangeText: "฿1,000 – ฿2,999",
    isVip: false,
  }),
  Object.freeze({
    id: "gold",
    level: 4,
    icon: tierGoldIcon,
    emoji: "🥇",
    label: "Gold VIP",
    shortLabel: "Gold",
    minSpent: 3000,
    maxSpent: 9999,
    rangeText: "฿3,000 – ฿9,999",
    isVip: true,
  }),
  Object.freeze({
    id: "royal",
    level: 5,
    icon: tierRoyalIcon,
    emoji: "👑",
    label: "Royal VIP",
    shortLabel: "Royal",
    minSpent: 10000,
    maxSpent: 19999,
    rangeText: "฿10,000 – ฿19,999",
    isVip: true,
  }),
  Object.freeze({
    id: "diamond",
    level: 6,
    icon: tierDiamondIcon,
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
const TIERS_BY_ID = Object.freeze(
  Object.fromEntries(CUSTOMER_TIER_LIST.map((t) => [t.id, t]))
);

/**
 * Resolve tier object by ID (e.g. "new", "bronze", "silver", "gold", "royal", "diamond").
 * @param {string|null|undefined} id
 */
export function getCustomerTierById(id) {
  if (!id || typeof id !== "string") return null;
  return TIERS_BY_ID[id] || null;
}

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
 * @returns {Readonly<{id: string, level: number, icon: string, emoji: string, label: string, shortLabel: string, minSpent: number, maxSpent: number, rangeText: string, isVip: boolean}>}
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
 * Build a clean, informative Thai tooltip for a customer's tier badge & spend chip.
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
    return `${tier.emoji} Lv.${tier.level} ${tier.label} • ยังไม่มียอดซื้อสะสม`;
  }

  const parts = [
    `${tier.emoji} Lv.${tier.level} ${tier.label}`,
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
