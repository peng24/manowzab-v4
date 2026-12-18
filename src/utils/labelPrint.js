// Capture fields that make a previously generated label stale.
export function labelKey(c) {
  return JSON.stringify([c.name, c.deliveryDate, c.lastDoneId, c.selectedAddressId,
    c.recipientName, c.phone, c.address, c.postalCode, c.paymentType, c.contactChannel, c.specialShippingFee]);
}

export function confirmPrinted(current, expected, now) {
  if (!current || current.status === "done" || labelKey(current) !== labelKey(expected)) return;
  return { ...current, labelPrinted: true, labelPrintedAt: now };
}
