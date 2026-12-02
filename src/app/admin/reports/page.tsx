import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { RANGES, RANGE_LABEL, istDate, istDayStart, type RangeKey } from "@/lib/server/reportRange";
import { rupees } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range: r } = await searchParams;
  const range: RangeKey = r && r in RANGES ? (r as RangeKey) : "7d";
  const { supabase } = await requireAdminPage();
  const since = istDayStart(RANGES[range]);

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .gte("created_at", since)
    .not("status", "in", "(cancelled,pending_payment)")
    .order("created_at", { ascending: true })
    .returns<Order[]>();
  const orders = data ?? [];

  const sales = orders.reduce((s, o) => s + Number(o.total), 0);
  const itemsValue = orders.reduce((s, o) => s + Number(o.subtotal), 0);
  const discount = orders.reduce((s, o) => s + Number(o.discount), 0);
  const fees = orders.reduce((s, o) => s + Number(o.delivery_fee), 0);
  let costKnown = 0;
  let profit = 0;
  let linesWithoutCost = 0;
  const byProduct = new Map<string, { name: string; unit: string; qty: number; revenue: number }>();
  for (const o of orders) {
    for (const i of o.order_items ?? []) {
      const key = `${i.name}|${i.unit}`;
      const p = byProduct.get(key) ?? { name: i.name, unit: i.unit, qty: 0, revenue: 0 };
      p.qty += i.qty;
      p.revenue += Number(i.line_total);
      byProduct.set(key, p);
      if (i.cost_price != null) {
        costKnown += Number(i.line_total);
        profit += (Number(i.price) - Number(i.cost_price)) * i.qty;
      } else linesWithoutCost++;
    }
  }
  const top = [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10);

  const byDay = new Map<string, { orders: number; sales: number }>();
  for (const o of orders) {
    const d = istDate(o.created_at);
    const v = byDay.get(d) ?? { orders: 0, sales: 0 };
    v.orders++;
    v.sales += Number(o.total);
    byDay.set(d, v);
  }
  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const maxDay = Math.max(1, ...days.map(([, v]) => v.sales));

  const pay = { upi: 0, cod: 0, online: 0 } as Record<string, number>;
  orders.forEach((o) => (pay[o.payment_mode] = (pay[o.payment_mode] ?? 0) + Number(o.total)));
  const unpaid = orders.filter((o) => o.payment_status === "unpaid").reduce((s, o) => s + Number(o.total), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Reports</h1>
        {(Object.keys(RANGES) as RangeKey[]).map((k) => (
          <Link
            key={k}
            href={`/admin/reports?range=${k}`}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
              k === range ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"
            }`}
          >
            {RANGE_LABEL[k]}
          </Link>
        ))}
        <a href={`/admin/reports/export?range=${range}`} className="btn btn-outline">
          ⬇ Download orders (CSV / Excel)
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={rupees(Math.round(sales))} sub={`${orders.length} orders`} />
        <Stat label="Average order" value={rupees(orders.length ? Math.round(sales / orders.length) : 0)} />
        <Stat
          label="Estimated profit"
          value={rupees(Math.round(profit))}
          sub={
            linesWithoutCost
              ? `${linesWithoutCost} sold lines had no cost price`
              : costKnown
                ? `${Math.round((profit / costKnown) * 100)}% margin`
                : undefined
          }
        />
        <Stat label="Still to collect (unpaid)" value={rupees(Math.round(unpaid))} warn={unpaid > 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-bold">Sales by day</h2>
          {days.length ? (
            <ul className="space-y-1.5 text-sm">
              {days.map(([d, v]) => (
                <li key={d} className="grid grid-cols-[88px_1fr_90px] items-center gap-2">
                  <span className="text-stone-500">
                    {new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", weekday: "short" })}
                  </span>
                  <span className="h-3 rounded bg-brand-600" style={{ width: `${Math.max(4, (v.sales / maxDay) * 100)}%` }} />
                  <span className="text-right font-semibold">
                    {rupees(Math.round(v.sales))} <span className="font-normal text-stone-400">({v.orders})</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">No orders in this period.</p>
          )}
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-bold">Top products</h2>
          {top.length ? (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-stone-100">
                {top.map((p, i) => (
                  <tr key={p.name + p.unit}>
                    <td className="py-1.5 pr-2 text-stone-400">{i + 1}</td>
                    <td className="py-1.5">
                      {p.name} <span className="text-stone-400">{p.unit}</span>
                    </td>
                    <td className="py-1.5 text-right">{p.qty} sold</td>
                    <td className="py-1.5 text-right font-semibold">{rupees(Math.round(p.revenue))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-stone-500">No sales yet.</p>
          )}
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-bold">How customers paid</h2>
          <ul className="space-y-1 text-sm">
            <li className="flex justify-between"><span>UPI to shop</span><b>{rupees(Math.round(pay.upi ?? 0))}</b></li>
            <li className="flex justify-between"><span>Pay on delivery</span><b>{rupees(Math.round(pay.cod ?? 0))}</b></li>
            <li className="flex justify-between"><span>Online (Razorpay)</span><b>{rupees(Math.round(pay.online ?? 0))}</b></li>
          </ul>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-bold">Where the money came from</h2>
          <ul className="space-y-1 text-sm">
            <li className="flex justify-between"><span>Items sold</span><b>{rupees(Math.round(itemsValue))}</b></li>
            <li className="flex justify-between"><span>Coupon discounts</span><b>− {rupees(Math.round(discount))}</b></li>
            <li className="flex justify-between"><span>Delivery fees</span><b>{rupees(Math.round(fees))}</b></li>
            <li className="flex justify-between border-t border-stone-200 pt-1"><span>Total sales</span><b>{rupees(Math.round(sales))}</b></li>
          </ul>
          <p className="mt-2 text-xs text-stone-500">Cancelled and unpaid-online orders are not counted. Profit uses the cost price at the time of each sale.</p>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-stone-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${warn ? "text-orange-600" : ""}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-stone-500">{sub}</div>}
    </div>
  );
}
