import { rupees } from "@/lib/format";

export function BillSummary({
  subtotal,
  discount,
  fee,
  total,
  offerCode,
  freeAbove,
}: {
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
  offerCode?: string | null;
  freeAbove?: number | null;
}) {
  return (
    <div className="space-y-1.5 text-sm">
      <Row label="Items total" value={rupees(subtotal)} />
      {discount > 0 && (
        <Row label={`Coupon${offerCode ? ` (${offerCode})` : ""}`} value={"− " + rupees(discount)} className="text-brand-700" />
      )}
      <Row label="Delivery fee" value={fee === 0 ? "FREE" : rupees(fee)} />
      {fee > 0 && freeAbove != null && (
        <p className="text-xs text-stone-500">Free delivery on orders above {rupees(freeAbove)}</p>
      )}
      <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold">
        <span>To pay</span>
        <span>{rupees(total)}</span>
      </div>
    </div>
  );
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between ${className}`}>
      <span className="text-stone-600">{label}</span>
      <span>{value}</span>
    </div>
  );
}
