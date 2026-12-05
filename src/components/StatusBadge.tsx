import { PAYMENT_LABEL, STATUS_COLOR, STATUS_LABEL } from "@/lib/format";
import type { OrderStatus, PaymentMode, PaymentStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOR[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const PAY_COLOR: Record<PaymentStatus, string> = {
  unpaid: "bg-amber-50 text-amber-800 border-amber-200",
  paid: "bg-green-50 text-green-800 border-green-200",
  refund_due: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-stone-100 text-stone-600 border-stone-200",
};

const MODE_LABEL: Record<PaymentMode, string> = { upi: "UPI to shop", cod: "Pay on delivery", online: "Online", wallet: "Wallet" };

export function PaymentBadge({ status, mode }: { status: PaymentStatus; mode: PaymentMode }) {
  return (
    <span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${PAY_COLOR[status]}`}>
      {MODE_LABEL[mode]} · {PAYMENT_LABEL[status]}
    </span>
  );
}
