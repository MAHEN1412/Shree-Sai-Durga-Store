import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/server/admin";
import { PrintButton } from "@/components/admin/PrintButton";
import { rupees } from "@/lib/format";
import type { Order, Settings } from "@/lib/types";

export const metadata = { title: "Bill" };

/** Printable bill (58/80 mm receipt printers and A4 both work). */
export default async function PrintBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();
  const [{ data: o }, { data: s }] = await Promise.all([
    supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle<Order>(),
    supabase.from("settings").select("*").eq("id", 1).single<Settings>(),
  ]);
  if (!o) notFound();

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-3 flex gap-2 print:hidden">
        <PrintButton />
        <a href="/admin/orders" className="btn btn-outline">← Orders</a>
      </div>
      <div className="bg-white p-4 font-mono text-[13px] leading-snug text-black print:p-0">
        <div className="text-center">
          <div className="text-base font-bold">{s?.shop_name}</div>
          {s?.shop_address && <div>{s.shop_address}</div>}
          {s?.shop_phone && <div>Ph: {s.shop_phone}</div>}
        </div>
        <hr className="my-2 border-dashed border-black" />
        <div>Bill: #{o.order_no}</div>
        <div>{new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</div>
        <div>To: {o.customer_name} ({o.customer_phone})</div>
        <div className="text-xs">{o.address}{o.landmark ? `, ${o.landmark}` : ""} {o.pincode}</div>
        <hr className="my-2 border-dashed border-black" />
        <table className="w-full">
          <tbody>
            {o.order_items?.map((i) => (
              <tr key={i.id} className="align-top">
                <td className="pr-1">{i.qty}×</td>
                <td>
                  {i.name} <span className="text-xs">({i.unit})</span>
                  <div className="text-xs">@ {rupees(i.price)}</div>
                </td>
                <td className="text-right">{rupees(i.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-2 border-dashed border-black" />
        <Row l="Items" r={rupees(o.subtotal)} />
        {Number(o.discount) > 0 && <Row l={`Coupon ${o.offer_code ?? ""}`} r={`-${rupees(o.discount)}`} />}
        <Row l="Delivery" r={Number(o.delivery_fee) ? rupees(o.delivery_fee) : "Free"} />
        <div className="mt-1 flex justify-between text-base font-bold">
          <span>TOTAL</span>
          <span>{rupees(o.total)}</span>
        </div>
        <div className="mt-1">
          {o.payment_status === "paid"
            ? `Paid (${o.payment_method ?? o.payment_mode})`
            : o.payment_mode === "cod"
              ? "To collect on delivery"
              : "Payment pending"}
        </div>
        <hr className="my-2 border-dashed border-black" />
        <div className="text-center">Thank you! Visit again 🙏</div>
      </div>
    </div>
  );
}

function Row({ l, r }: { l: string; r: string }) {
  return (
    <div className="flex justify-between">
      <span>{l}</span>
      <span>{r}</span>
    </div>
  );
}
