import QRCode from "qrcode";
import { rupees } from "@/lib/format";
import { upiLink } from "@/lib/upi";

/** Shown on an unpaid "UPI to shop" order: pay button for phones, QR code for computers. */
export async function UpiPayBox(props: { upiId: string; shopName: string; amount: number; orderNo: number }) {
  const link = upiLink(props);
  const qrSvg = await QRCode.toString(link, { type: "svg", margin: 1, width: 200 });

  return (
    <div className="card space-y-3 border-2 border-brand-600 p-4 text-center">
      <div className="text-lg font-bold">Pay {rupees(props.amount)} by UPI</div>
      <a href={link} className="btn btn-primary w-full py-3 text-base">
        📱 Pay with GPay / PhonePe / Paytm
      </a>
      <div className="text-xs text-stone-500">or scan this QR code with any UPI app</div>
      <div className="mx-auto w-44" dangerouslySetInnerHTML={{ __html: qrSvg }} />
      <div className="text-sm">
        UPI ID: <span className="font-mono font-semibold">{props.upiId}</span>
      </div>
      <p className="text-xs text-stone-500">
        Your order is already with the shop. After you pay, the shop confirms the payment. If the payment doesn&apos;t go through,
        you can pay by cash or UPI when the order is delivered.
      </p>
    </div>
  );
}
