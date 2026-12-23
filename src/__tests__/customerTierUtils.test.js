import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  CUSTOMER_TIER_LIST,
  getCustomerTierById,
  normalizeCustomerSpend,
  getCustomerTierBySpend,
  getCustomerTierFromMeta,
  formatCustomerSpendAmount,
  formatCustomerTierTooltip,
} from "../utils/customerTierUtils";

const SRC_ROOT = path.resolve(process.cwd(), "src");

describe("Customer Spend Tier System (Nano Banana 6-Tier Rank Badges)", () => {
  it("defines 6 distinct hierarchical rank tiers with custom WebP badge icons and emoji fallbacks", () => {
    expect(CUSTOMER_TIER_LIST.map((t) => t.id)).toEqual([
      "new",
      "bronze",
      "silver",
      "gold",
      "royal",
      "diamond",
    ]);
    expect(CUSTOMER_TIER_LIST.map((t) => t.level)).toEqual([1, 2, 3, 4, 5, 6]);

    const emojis = CUSTOMER_TIER_LIST.map((t) => t.emoji);
    expect(new Set(emojis).size).toBe(6);
    expect(emojis).toEqual(["🌱", "🥉", "🥈", "🥇", "👑", "💎"]);

    for (const tier of CUSTOMER_TIER_LIST) {
      expect(typeof tier.icon).toBe("string");
      expect(tier.icon.length).toBeGreaterThan(0);
      const assetPath = path.join(SRC_ROOT, `assets/tiers/tier-${tier.id}.webp`);
      expect(fs.existsSync(assetPath), `Missing badge asset ${assetPath}`).toBe(true);
      expect(getCustomerTierById(tier.id)).toBe(tier);
    }
    expect(getCustomerTierById("unknown")).toBeNull();
    expect(getCustomerTierById("")).toBeNull();
  });

  it("normalizes invalid, negative, null, and string spend safely", () => {
    expect(normalizeCustomerSpend(null)).toBe(0);
    expect(normalizeCustomerSpend(undefined)).toBe(0);
    expect(normalizeCustomerSpend("")).toBe(0);
    expect(normalizeCustomerSpend(NaN)).toBe(0);
    expect(normalizeCustomerSpend(Infinity)).toBe(0);
    expect(normalizeCustomerSpend(-500)).toBe(0);
    expect(normalizeCustomerSpend("3500")).toBe(3500);
    expect(normalizeCustomerSpend(12450.7)).toBe(12450.7);
  });

  it("maps spend boundary thresholds accurately across all 6 rank tiers", () => {
    expect(getCustomerTierBySpend(0).id).toBe("new");
    expect(getCustomerTierBySpend(0).level).toBe(1);
    expect(getCustomerTierBySpend(0).label).toBe("ลูกค้าใหม่");

    expect(getCustomerTierBySpend(1).id).toBe("bronze");
    expect(getCustomerTierBySpend(999).id).toBe("bronze");
    expect(getCustomerTierBySpend(999).level).toBe(2);

    expect(getCustomerTierBySpend(1000).id).toBe("silver");
    expect(getCustomerTierBySpend(2999).id).toBe("silver");
    expect(getCustomerTierBySpend(2999).level).toBe(3);
    expect(getCustomerTierBySpend(2999).isVip).toBe(false);

    expect(getCustomerTierBySpend(3000).id).toBe("gold");
    expect(getCustomerTierBySpend(9999).id).toBe("gold");
    expect(getCustomerTierBySpend(3000).level).toBe(4);
    expect(getCustomerTierBySpend(3000).isVip).toBe(true);

    expect(getCustomerTierBySpend(10000).id).toBe("royal");
    expect(getCustomerTierBySpend(19999).id).toBe("royal");
    expect(getCustomerTierBySpend(10000).level).toBe(5);
    expect(getCustomerTierBySpend(10000).isVip).toBe(true);

    expect(getCustomerTierBySpend(20000).id).toBe("diamond");
    expect(getCustomerTierBySpend(150000).id).toBe("diamond");
    expect(getCustomerTierBySpend(20000).level).toBe(6);
    expect(getCustomerTierBySpend(20000).isVip).toBe(true);
  });

  it("resolves tier from customer meta objects and falls back to new customer when missing", () => {
    expect(getCustomerTierFromMeta(null).id).toBe("new");
    expect(getCustomerTierFromMeta(undefined).id).toBe("new");
    expect(getCustomerTierFromMeta({}).id).toBe("new");
    expect(getCustomerTierFromMeta({ realTotalSpent: 0 }).id).toBe("new");
    expect(getCustomerTierFromMeta({ realTotalSpent: 520 }).id).toBe("bronze");
    expect(getCustomerTierFromMeta({ realTotalSpent: 1800 }).id).toBe("silver");
    expect(getCustomerTierFromMeta({ realTotalSpent: 6400 }).id).toBe("gold");
    expect(getCustomerTierFromMeta({ realTotalSpent: 14500 }).id).toBe("royal");
    expect(getCustomerTierFromMeta({ realTotalSpent: 28000 }).id).toBe("diamond");
    expect(getCustomerTierFromMeta({ totalSpent: 3200 }).id).toBe("gold");
  });

  it("formats compact spend amounts and rich Thai Lv. tooltips cleanly", () => {
    expect(formatCustomerSpendAmount(0)).toBe("");
    expect(formatCustomerSpendAmount(-10)).toBe("");
    expect(formatCustomerSpendAmount(12450.4)).toBe("฿12,450");

    expect(formatCustomerTierTooltip(null)).toBe("🌱 Lv.1 ลูกค้าใหม่ • ยังไม่มียอดซื้อสะสม");
    expect(formatCustomerTierTooltip(0)).toBe("🌱 Lv.1 ลูกค้าใหม่ • ยังไม่มียอดซื้อสะสม");
    expect(
      formatCustomerTierTooltip({
        realTotalSpent: 12450,
        realYearSpent: 6200,
        realOrderCount: 18,
        realSpendRank: 7,
      })
    ).toBe("👑 Lv.5 Royal VIP • ยอดซื้อสะสม ฿12,450 • ปีนี้ ฿6,200 • 18 บิล • อันดับ #7");
  });

  it("wires CustomerTierBadge before customer names across key views with v-memo & admin-proxy support", () => {
    const badgeComp = fs.readFileSync(path.join(SRC_ROOT, "components/CustomerTierBadge.vue"), "utf8");
    const chatPanel = fs.readFileSync(path.join(SRC_ROOT, "components/ChatPanel.vue"), "utf8");
    const chatMessageRow = fs.readFileSync(path.join(SRC_ROOT, "components/chat/ChatMessageRow.vue"), "utf8");
    const chatCombined = `${chatPanel}\n${chatMessageRow}`;
    const stockCard = fs.readFileSync(path.join(SRC_ROOT, "components/StockItemCard.vue"), "utf8");
    const stockGrid = fs.readFileSync(path.join(SRC_ROOT, "components/StockGrid.vue"), "utf8");
    const shipping = fs.readFileSync(path.join(SRC_ROOT, "components/ShippingManager.vue"), "utf8");
    const address = fs.readFileSync(path.join(SRC_ROOT, "pages/AddressPage.vue"), "utf8");
    const history = fs.readFileSync(path.join(SRC_ROOT, "components/HistoryModal.vue"), "utf8");
    const historyListTab = fs.readFileSync(path.join(SRC_ROOT, "components/history/HistoryListTab.vue"), "utf8");
    const historyChatTab = fs.readFileSync(path.join(SRC_ROOT, "components/history/HistoryChatTab.vue"), "utf8");
    const historyCombined = `${history}\n${historyListTab}\n${historyChatTab}`;
    const dashboard = fs.readFileSync(path.join(SRC_ROOT, "components/Dashboard.vue"), "utf8");
    const summary = fs.readFileSync(path.join(SRC_ROOT, "components/LiveSummaryModal.vue"), "utf8");

    expect(badgeComp).toContain("cust-tier-badge");
    expect(badgeComp).toContain('draggable="false"');

    // ChatPanel + ChatMessageRow: badge rendered before chat-name-text, supports admin-proxy customer names
    // while skipping pure admin messages, and uses clean 2-row header without .chat-name-dot
    expect(chatMessageRow).toMatch(/<CustomerTierBadge[\s\S]*?<span class="chat-name-text">/);
    expect(chatPanel).toContain("isChatAdminSender");
    expect(chatPanel).toMatch(/function getChatSenderTier\(chat\)[\s\S]*?getAdminProxyCustomerName\(chat\)/);
    expect(chatMessageRow).toContain('class="chat-meta-right"');
    expect(chatCombined).not.toContain('class="chat-name-dot"');

    // StockItemCard & StockGrid: tierId + tierTooltip included in v-memo and placed before owner name
    expect(stockCard).toContain("tierId,");
    expect(stockCard).toContain("tierTooltip");
    expect(stockCard).toMatch(/<CustomerTierBadge[\s\S]*?nickname \|\| item\.owner/);
    expect(stockGrid).toContain("getCustomerTierId(getStockItem(i).owner, getStockItem(i).uid)");
    expect(stockGrid).toContain("getCustomerTierTooltip(getStockItem(i).owner, getStockItem(i).uid)");

    // CRM & History views: badge rendered before name (display-only, outside input value)
    expect(shipping).toMatch(/<CustomerTierBadge[\s\S]*?sm-customer-name/);
    expect(address).toMatch(/<CustomerTierBadge[\s\S]*?\{\{ cust\.name \}\}/);
    expect(historyListTab).toMatch(/<CustomerTierBadge[\s\S]*?\{\{ order\.owner \}\}/);
    expect(historyChatTab).toContain('class="chat-meta-right"');
    expect(historyCombined).not.toContain('class="chat-name-dot"');
    expect(history).toMatch(/function getHistoryChatTier\(chat\)[\s\S]*?resolveStoredProxyName\(chat\)/);
    expect(dashboard).toMatch(/<CustomerTierBadge[\s\S]*?v-model="item\.editableName"/);
    expect(summary).toMatch(/<CustomerTierBadge[\s\S]*?\{\{ buyer\.name \}\}/);
  });
});
