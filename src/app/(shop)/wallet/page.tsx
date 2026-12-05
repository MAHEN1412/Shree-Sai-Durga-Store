import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getUserAndProfile } from "@/lib/supabase/server";
import { getWallet } from "@/lib/server/wallet";
import { WalletTopup } from "@/components/WalletTopup";
import { dateTime, rupees } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type { WalletTopup as Topup, WalletTxn } from "@/lib/types";

export const metadata = { title: "Wallet" };

const KIND: Record<WalletTxn["kind"], string> = {
  topup: "Money added",
  order: "Order payment",
  refund: "Refund",
  payment: "Payment to shop",
  adjust: "Correction by shop",
};

export default async function WalletPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/wallet");
  const supabase = await createClient();
  const wallet = await getWallet(supabase, user.id);
  if (!wallet) {
    return <p className="card p-8 text-center text-stone-500">The wallet is coming soon.</p>;
  }
  const [{ data: txns }, { data: topups }, { data: settings }] = await Promise.all([
    supabase.from("wallet_txns").select("*").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50).returns<WalletTxn[]>(),
    supabase.from("wallet_topups").select("*").eq("customer_id", user.id).eq("status", "pending").order("created_at", { ascending: false }).returns<Topup[]>(),
    createPublicClient().from("settings").select("upi_id, shop_name").eq("id", 1).maybeSingle(),
  ]);
  const owes = wallet.balance < 0;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className={`rounded-2xl p-5 text-white ${owes ? "bg-gradient-to-br from-red-700 to-orange-600" : "bg-gradient-to-br from-brand-800 to-brand-600"}`}>
        <div className="text-sm text-white/80">👛 {owes ? "Amount due (khata)" : "Wallet balance"}</div>
        <div className="mt-1 text-4xl font-bold">{rupees(Math.abs(wallet.balance))}</div>
        {wallet.limit > 0 && (
          <div className="mt-2 text-sm text-white/85">
            Credit limit {rupees(wallet.limit)} · you can still use {rupees(wallet.available)}
          </div>
        )}
        {owes && <div className="mt-1 text-xs text-white/80">Pay the shop by cash or UPI, or add money below.</div>}
      </div>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">Add money</h2>
        <WalletTopup upiId={settings?.upi_id ?? null} shopName={settings?.shop_name ?? "Shop"} phone={(profile?.phone ?? "").slice(-10)} />
      </section>

      {!!topups?.length && (
        <section className="card divide-y divide-stone-100">
          <h2 className="px-4 py-2.5 font-bold">Waiting for the shop to confirm</h2>
          {topups.map((t) => (
            <div key={t.id} className="flex justify-between px-4 py-2.5 text-sm">
              <span>⏳ {dateTime(t.created_at)}</span>
              <b>{rupees(t.amount)}</b>
            </div>
          ))}
        </section>
      )}

      <section className="card divide-y divide-stone-100">
        <h2 className="px-4 py-2.5 font-bold">History</h2>
        {!txns?.length && <p className="px-4 py-6 text-center text-sm text-stone-500">No wallet activity yet.</p>}
        {txns?.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <div className="text-sm font-medium">{KIND[t.kind]}</div>
              <div className="truncate text-xs text-stone-500">
                {dateTime(t.created_at)}
                {t.note ? ` · ${t.note}` : ""}
              </div>
              {t.order_id && (
                <Link href={`/orders/${t.order_id}`} className="text-xs text-brand-700">
                  View order ›
                </Link>
              )}
            </div>
            <div className="shrink-0 text-right">
              <div className={`font-semibold ${Number(t.amount) >= 0 ? "text-green-700" : "text-stone-900"}`}>
                {Number(t.amount) >= 0 ? "+" : "−"}
                {rupees(Math.abs(t.amount))}
              </div>
              <div className="text-[11px] text-stone-400">Bal {rupees(t.balance_after)}</div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
