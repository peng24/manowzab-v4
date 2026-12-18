import { describe, expect, it, vi } from "vitest";
import { captureItemEdit, mergeItemEdit } from "../utils/itemEdit";
import { confirmPrinted } from "../utils/labelPrint";
import { stockTotals } from "../utils/stockTotals";
vi.mock("../composables/useFirebase", () => ({ db: {} }));

describe("live and history form conflicts", () => {
  const original = { owner: "A", uid: "UCcustomerA", time: 1, price: 90, details: "XL" };
  const base = captureItemEdit("sample", 45, original, "XL");

  it("applies a price-only edit to current queue, photo and details", () => {
    const current = { ...original, details: "XXL", imageUrl: "https://example.invalid/image", queue: [{ owner: "B" }] };
    expect(mergeItemEdit(current, base, { ...original, price: 120, queue: [] })).toEqual({ ...current, price: 120 });
  });
  it("rejects a changed queue and a rebooked item", () => {
    expect(mergeItemEdit({ ...original, queue: [{ owner: "B" }] }, base, { owner: null })).toBeUndefined();
    expect(mergeItemEdit({ ...original, time: 2 }, base, { owner: null })).toBeUndefined();
  });
  it("does not overwrite a newer price", () => {
    expect(mergeItemEdit({ ...original, price: 100 }, base, { ...original, price: 120 })).toBeUndefined();
  });
  it("counts only owned items with positive prices towards revenue", () => {
    expect(stockTotals([null, original, {price: 100}, {owner: "B", price: -10}, {owner: "C"}]))
      .toEqual({ totalSales: 90, soldCount: 3, pricedSoldCount: 1 });
  });
});

describe("confirmation after label printing", () => {
  const reviewed = { name: "A", selectedAddressId: "home", address: "A", deliveryDate: "2026-12-18" };
  it.each([{ address: "B" }, { status: "done" }, { deliveryDate: null }, { specialShippingFee: 120 },
    { selectedAddressId: "office" }, { lastDoneId: "new-cycle" }])("skips a changed shipment %o", change => {
    expect(confirmPrinted({ ...reviewed, ...change }, reviewed, 123)).toBeUndefined();
  });
  it("preserves concurrent unrelated changes", () => {
    const current = { ...reviewed, note: "new" };
    expect(confirmPrinted(current, reviewed, 123)).toEqual({ ...current, labelPrinted: true, labelPrintedAt: 123 });
  });
});
