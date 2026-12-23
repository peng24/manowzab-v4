import { describe, it, expect } from "vitest";
import {
  resolveAdminProxyCustomerName,
  isChatAdminSender,
  buildCustomerMetaKey,
  formatVipSpendBadge,
  formatVipSpendTooltip,
  buildSmartAnswerKey,
  isQuestionTabChatMessage,
} from "../utils/chatRowUtils";

describe("chatRowUtils (Phase 4A pure chat row helpers)", () => {
  it("resolves and memoizes admin proxy customer name from proxyCustomerName, text, or directory fallback", () => {
    const savedProxy = {
      isAdmin: true,
      displayName: "มะนาวแซ่บ",
      proxyCustomerName: "พี่กวาง",
      text: "29 พี่กวาง",
    };
    expect(resolveAdminProxyCustomerName(savedProxy)).toBe("พี่กวาง");
    expect(savedProxy._cachedProxyName).toBe("พี่กวาง");

    const fromText = {
      isAdmin: true,
      displayName: "มะนาวแซ่บ",
      text: "15 แม่ตุ๊ก",
    };
    expect(resolveAdminProxyCustomerName(fromText)).toBe("แม่ตุ๊ก");

    const fromDirectory = {
      isAdmin: true,
      displayName: "มะนาวแซ่บ",
      text: "พี่ไหม รอเช็กยอด",
    };
    expect(
      resolveAdminProxyCustomerName(fromDirectory, { พี่ไหม: { name: "พี่ไหม" } }, null),
    ).toBe("พี่ไหม");

    const normalCustomer = {
      isAdmin: false,
      displayName: "พี่กวาง",
      text: "15",
    };
    expect(resolveAdminProxyCustomerName(normalCustomer)).toBeNull();
    expect(normalCustomer._cachedProxyName).toBeNull();
  });

  it("identifies admin senders cleanly", () => {
    expect(isChatAdminSender({ isAdmin: true, displayName: "Shop" })).toBe(true);
    expect(isChatAdminSender({ isAdmin: false, displayName: "พี่กวาง", realName: "siriK" })).toBe(false);
    expect(isChatAdminSender(null)).toBe(false);
  });

  it("builds deterministic v-memo keys for customer metadata and smart answers", () => {
    expect(buildCustomerMetaKey({ meta: null, proxyName: "แม่ตุ๊ก", senderTier: { id: "gold" } })).toBe(
      "แม่ตุ๊ก_gold",
    );
    expect(
      buildCustomerMetaKey({
        meta: {
          hasAddress: true,
          contactChannel: "lineoa",
          paymentType: "transfer",
          realTotalSpent: 5400,
          vipTier: "gold",
        },
        proxyName: "",
        senderTier: { id: "gold" },
      }),
    ).toBe("_gold_1_lineoa_transfer_5400_gold");

    expect(buildSmartAnswerKey(null)).toBe("");
    expect(buildSmartAnswerKey({ headline: "เบอร์ 15 อก 48", tone: "info" })).toBe(
      '{"headline":"เบอร์ 15 อก 48","tone":"info"}',
    );
  });

  it("formats VIP spend badge/tooltip and filters question tab messages safely", () => {
    expect(formatVipSpendBadge(null)).toBe("");
    expect(formatVipSpendBadge({ realTotalSpent: 0 })).toBe("");
    expect(formatVipSpendBadge({ realTotalSpent: 1600 })).toContain("1,600");
    expect(formatVipSpendTooltip({ realTotalSpent: 1600 })).toContain("1,600");

    expect(
      isQuestionTabChatMessage(
        { type: "question" },
        { isPriceAnnouncement: false, isBanned: false, hasSmartAnswer: false },
      ),
    ).toBe(true);
    expect(
      isQuestionTabChatMessage(
        { type: "general" },
        { isPriceAnnouncement: false, isBanned: false, hasSmartAnswer: true },
      ),
    ).toBe(true);
    expect(
      isQuestionTabChatMessage(
        { type: "question" },
        { isPriceAnnouncement: false, isBanned: true, hasSmartAnswer: true },
      ),
    ).toBe(false);
    expect(
      isQuestionTabChatMessage(
        { type: "question" },
        { isPriceAnnouncement: true, isBanned: false, hasSmartAnswer: true },
      ),
    ).toBe(false);
  });
});
