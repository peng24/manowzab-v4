import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  CUSTOMER_TIER_LIST,
  normalizeCustomerSpend,
  getCustomerTierBySpend,
  getCustomerTierFromMeta,
  formatCustomerSpendAmount,
  formatCustomerTierTooltip,
} from "../utils/customerTierUtils";

const SRC_ROOT = path.resolve(process.cwd(), "src");

describe("Customer Spend Tier System (customerTierUtils)", () => {
  it("defines 6 distinct single-emoji tiers ordered from lowest to highest spend", () => {
    expect(CUSTOMER_TIER_LIST.map((t) => t.id)).toEqual([
      "new",
      "member",
      "regular",
      "silver",
      "gold",
      "diamond",
    ]);
    const emojis = CUSTOMER_TIER_LIST.map((t) => t.emoji);
    expect(new Set(emojis).size).toBe(6);
    expect(emojis).toEqual(["🌱", "🌸", "⭐", "💜", "👑", "💎"]);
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

  it("maps spend boundary thresholds accurately across all 6 tiers", () => {
    expect(getCustomerTierBySpend(0).id).toBe("new");
    expect(getCustomerTierBySpend(0).emoji).toBe("🌱");
    expect(getCustomerTierBySpend(0).label).toBe("ลูกค้าใหม่");

    expect(getCustomerTierBySpend(1).id).toBe("member");
    expect(getCustomerTierBySpend(999).id).toBe("member");
    expect(getCustomerTierBySpend(999).emoji).toBe("🌸");

    expect(getCustomerTierBySpend(1000).id).toBe("regular");
    expect(getCustomerTierBySpend(2999).id).toBe("regular");
    expect(getCustomerTierBySpend(2999).emoji).toBe("⭐");
    expect(getCustomerTierBySpend(2999).isVip).toBe(false);

    expect(getCustomerTierBySpend(3000).id).toBe("silver");
    expect(getCustomerTierBySpend(9999).id).toBe("silver");
    expect(getCustomerTierBySpend(3000).emoji).toBe("💜");
    expect(getCustomerTierBySpend(3000).isVip).toBe(true);

    expect(getCustomerTierBySpend(10000).id).toBe("gold");
    expect(getCustomerTierBySpend(19999).id).toBe("gold");
    expect(getCustomerTierBySpend(10000).emoji).toBe("👑");
    expect(getCustomerTierBySpend(10000).isVip).toBe(true);

    expect(getCustomerTierBySpend(20000).id).toBe("diamond");
    expect(getCustomerTierBySpend(150000).id).toBe("diamond");
    expect(getCustomerTierBySpend(20000).emoji).toBe("💎");
    expect(getCustomerTierBySpend(20000).isVip).toBe(true);
  });

  it("resolves tier from customer meta objects and falls back to new customer when missing", () => {
    expect(getCustomerTierFromMeta(null).id).toBe("new");
    expect(getCustomerTierFromMeta(undefined).id).toBe("new");
    expect(getCustomerTierFromMeta({}).id).toBe("new");
    expect(getCustomerTierFromMeta({ realTotalSpent: 0 }).id).toBe("new");
    expect(getCustomerTierFromMeta({ realTotalSpent: 520 }).id).toBe("member");
    expect(getCustomerTierFromMeta({ realTotalSpent: 1800 }).id).toBe("regular");
    expect(getCustomerTierFromMeta({ realTotalSpent: 6400 }).id).toBe("silver");
    expect(getCustomerTierFromMeta({ realTotalSpent: 14500 }).id).toBe("gold");
    expect(getCustomerTierFromMeta({ realTotalSpent: 28000 }).id).toBe("diamond");
    expect(getCustomerTierFromMeta({ totalSpent: 3200 }).id).toBe("silver");
  });

  it("formats compact spend amounts and rich Thai tooltips cleanly", () => {
    expect(formatCustomerSpendAmount(0)).toBe("");
    expect(formatCustomerSpendAmount(-10)).toBe("");
    expect(formatCustomerSpendAmount(12450.4)).toBe("฿12,450");

    expect(formatCustomerTierTooltip(null)).toBe("🌱 ลูกค้าใหม่ • ยังไม่มียอดซื้อสะสม");
    expect(formatCustomerTierTooltip(0)).toBe("🌱 ลูกค้าใหม่ • ยังไม่มียอดซื้อสะสม");
    expect(
      formatCustomerTierTooltip({
        realTotalSpent: 12450,
        realYearSpent: 6200,
        realOrderCount: 18,
        realSpendRank: 7,
      })
    ).toBe("👑 Gold VIP • ยอดซื้อสะสม ฿12,450 • ปีนี้ ฿6,200 • 18 บิล • อันดับ #7");
  });

  it("wires tier emoji before customer names across key views with v-memo & admin guards", () => {
    const chatPanel = fs.readFileSync(path.join(SRC_ROOT, "components/ChatPanel.vue"), "utf8");
    const stockCard = fs.readFileSync(path.join(SRC_ROOT, "components/StockItemCard.vue"), "utf8");
    const stockGrid = fs.readFileSync(path.join(SRC_ROOT, "components/StockGrid.vue"), "utf8");
    const shipping = fs.readFileSync(path.join(SRC_ROOT, "components/ShippingManager.vue"), "utf8");
    const address = fs.readFileSync(path.join(SRC_ROOT, "pages/AddressPage.vue"), "utf8");
    const history = fs.readFileSync(path.join(SRC_ROOT, "components/HistoryModal.vue"), "utf8");
    const dashboard = fs.readFileSync(path.join(SRC_ROOT, "components/Dashboard.vue"), "utf8");
    const summary = fs.readFileSync(path.join(SRC_ROOT, "components/LiveSummaryModal.vue"), "utf8");

    // ChatPanel: tier emoji rendered before chat-name-text and guarded against admin accounts
    expect(chatPanel).toMatch(/cust-tier-emoji[\s\S]*?<span class="chat-name-text">/);
    expect(chatPanel).toContain("isChatAdminSender");

    // StockItemCard & StockGrid: tierEmoji + tierTooltip included in v-memo and placed before owner name
    expect(stockCard).toContain("tierEmoji,");
    expect(stockCard).toContain("tierTooltip");
    expect(stockCard).toMatch(/stock-tier-emoji[\s\S]*?nickname \|\| item\.owner/);
    expect(stockGrid).toContain("getCustomerTierEmoji(getStockItem(i).owner, getStockItem(i).uid)");
    expect(stockGrid).toContain("getCustomerTierTooltip(getStockItem(i).owner, getStockItem(i).uid)");

    // CRM & History views: tier emoji rendered before name (display-only, outside input value)
    expect(shipping).toMatch(/sm-tier-emoji[\s\S]*?sm-customer-name/);
    expect(address).toMatch(/cust-tier-emoji[\s\S]*?\{\{ cust\.name \}\}/);
    expect(history).toMatch(/getHistoryOwnerTierEmoji[\s\S]*?\{\{ order\.owner \}\}/);
    expect(history).toMatch(/getHistoryChatTier\(chat\)[\s\S]*?<span class="chat-name-text">/);
    expect(dashboard).toMatch(/dash-tier-emoji[\s\S]*?v-model="item\.editableName"/);
    expect(summary).toMatch(/summary-tier-emoji[\s\S]*?\{\{ buyer\.name \}\}/);
  });
});
