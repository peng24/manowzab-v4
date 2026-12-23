import { extractAdminCustomerName, isAdminUser } from "./chatParserUtils";
import { normalizeName } from "./addressParser";
import {
  getCustomerTierFromMeta,
  formatCustomerSpendAmount,
  formatCustomerTierTooltip,
} from "./customerTierUtils";

/**
 * Resolves and memoizes the target customer name for an admin proxy message
 * (e.g. booking, shipping, or note sent on behalf of a customer).
 */
export function resolveAdminProxyCustomerName(chat, addressBook = null, deliveryCustomers = null) {
  if (!chat) return null;
  if (chat._cachedProxyName !== undefined && chat._cachedProxyName !== null) {
    return chat._cachedProxyName;
  }

  // 1. Saved proxyCustomerName (sanitized in case trailing command words slipped in)
  if (chat.proxyCustomerName) {
    const cleaned = extractAdminCustomerName(chat.proxyCustomerName) || chat.proxyCustomerName;
    chat._cachedProxyName = cleaned;
    return cleaned;
  }

  if (chat._cachedProxyName === null) {
    return null;
  }

  const isMsgAdmin =
    chat.isAdmin ||
    /admin|แอดมิน/i.test(chat.displayName || chat.authorName || "");

  if (!isMsgAdmin) {
    chat._cachedProxyName = null;
    return null;
  }

  // 2. Extract from admin message text
  if (chat.text) {
    const extracted = extractAdminCustomerName(chat.text);
    if (extracted) {
      chat._cachedProxyName = extracted;
      return extracted;
    }

    // 3. Fallback: match leading 2 words or 1 word against known customer directory
    const text = chat.text.trim();
    const words = text.split(/\s+/);
    if (words.length > 0) {
      if (words.length >= 2) {
        const candidate2 = words.slice(0, 2).join(" ");
        const norm2 = normalizeName(candidate2).replace(/[.#$[\]/]/g, "_");
        if (
          (addressBook && addressBook[norm2]) ||
          (deliveryCustomers && deliveryCustomers[norm2])
        ) {
          chat._cachedProxyName = candidate2;
          return candidate2;
        }
      }
      const candidate1 = words[0];
      const norm1 = normalizeName(candidate1).replace(/[.#$[\]/]/g, "_");
      if (
        (addressBook && addressBook[norm1]) ||
        (deliveryCustomers && deliveryCustomers[norm1])
      ) {
        chat._cachedProxyName = candidate1;
        return candidate1;
      }
    }
  }
  return null;
}

/**
 * Checks whether a chat message originates from a shop admin account.
 */
export function isChatAdminSender(chat) {
  if (!chat) return false;
  return Boolean(
    chat.isAdmin ||
      isAdminUser(chat.displayName || chat.authorName || "", chat.realName || ""),
  );
}

/**
 * Produces a deterministic fingerprint for v-memo so customer badge/tier updates always re-render.
 */
export function buildCustomerMetaKey({ meta = null, proxyName = "", senderTier = null } = {}) {
  const safeProxy = proxyName || "";
  const senderTierId = senderTier ? senderTier.id : "";
  if (!meta) return `${safeProxy}_${senderTierId}`;
  return `${safeProxy}_${senderTierId}_${meta.hasAddress ? 1 : 0}_${meta.contactChannel}_${meta.paymentType}_${meta.realTotalSpent || 0}_${meta.vipTier || ""}`;
}

export function formatVipSpendBadge(meta, includeEmoji = false) {
  if (!meta || !meta.realTotalSpent) return "";
  const amount = formatCustomerSpendAmount(meta.realTotalSpent);
  if (!amount) return "";
  if (!includeEmoji) return amount;
  const tier = getCustomerTierFromMeta(meta);
  return `${tier.emoji} ${amount}`;
}

export function formatVipSpendTooltip(meta) {
  if (!meta || !meta.realTotalSpent) return "";
  return formatCustomerTierTooltip(meta);
}

/**
 * Produces a complete v-memo key for a Smart Answer card so edits to prices/addresses
 * are never hidden behind a stale memoized row.
 */
export function buildSmartAnswerKey(answer) {
  return answer ? JSON.stringify(answer) : "";
}

/**
 * Determines whether a chat message belongs in the "คำถาม" (Questions) filter tab.
 */
export function isQuestionTabChatMessage(
  chat,
  { isPriceAnnouncement = false, isBanned = false, hasSmartAnswer = false } = {},
) {
  if (!chat || isPriceAnnouncement || isBanned) return false;
  return chat.type === "question" || Boolean(hasSmartAnswer);
}
