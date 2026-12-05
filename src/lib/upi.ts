/**
 * Standard UPI payment link (NPCI "upi://pay"). Opens GPay / PhonePe / Paytm / BHIM
 * with the shop's UPI ID, amount and order number filled in. The money goes
 * directly to the shop's bank account with no gateway fee.
 */
export function upiLink(opts: { upiId: string; shopName: string; amount: number; orderNo?: number; note?: string }) {
  const params = new URLSearchParams({
    pa: opts.upiId.trim(),
    pn: opts.shopName.slice(0, 40),
    am: Number(opts.amount).toFixed(2),
    cu: "INR",
    tn: opts.note ?? `Order ${opts.orderNo}`,
  });
  // Keep "@" readable in the UPI ID: some UPI apps don't decode %40.
  return `upi://pay?${params.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`;
}
