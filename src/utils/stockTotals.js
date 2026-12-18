// Only count owned items. Unpriced bookings count as sold but add no revenue.
export function stockTotals(stock) {
  let totalSales = 0, soldCount = 0, pricedSoldCount = 0;
  for (const item of Object.values(stock || {})) {
    if (typeof item?.owner !== "string" || !item.owner.trim()) continue;
    soldCount++;
    const amount = Number.parseInt(item.price, 10);
    if (Number.isFinite(amount) && amount > 0) {
      totalSales += amount;
      pricedSoldCount++;
    }
  }
  return { totalSales, soldCount, pricedSoldCount };
}
