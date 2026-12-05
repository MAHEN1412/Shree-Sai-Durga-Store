import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { TopupButtons, CustomerWallet } from "@/components/admin/WalletControls";
import { displayPhone } from "@/lib/phoneAuth";
import { dateTime, rupees } from "@/lib/format";
import type { Profile, WalletTopup, WalletTxn } from "@/lib/types";

export const metadata = { title: "Wallet & khata" };

export default async function AdminWalletPage({ searchParams }: { searchParams: Promise<{ c?: string; q?: string }> }) {
  const { c, q } = await searchParams;
  const { supabase } = await requireAdminPage();

  const probe = await supabase.from("wallet_topups").select("id", { head: true, count: "exact" }).limit(1);
  if (probe.error) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <h1 className="text-2xl font-bold">Wallet &amp; khata</h1>
        <div className="card space-y-2 p-5">
          <p className="font-semibold">One database update is needed to switch on the wallet:</p>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Open supabase.com → your project → <b>SQL Editor</b> → <b>New query</b>.</li>
            <li>Paste everything from the file <b>supabase/schema.sql</b> (on GitHub) and tap <b>Run</b>.</li>
            <li>It says “Success”. Come back here and refresh.</li>
          </ol>
        </div>
      </div>
    );
  }

  const term = q?.trim().replace(/[,()%]/g, "");
  let people = supabase.from("profiles").select("*").order("wallet_balance").limit(100);
  if (term) people = people.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  else people = people.or("wallet_balance.neq.0,credit_limit.gt.0");

  const [{ data: topups }, { data: customers }, { data: totals }] = await Promise.all([
    supabase.from("wallet_topups").select("*, profiles(full_name, phone)").eq("status", "pending").order("created_at").returns<WalletTopup[]>(),
    people.returns<Profile[]>(),
    supabase.from("profiles").select("wallet_balance").neq("wallet_balance", 0),
  ]);
  const due = (totals ?? []).reduce((s, r) => s + Math.min(0, Number(r.wallet_balance)), 0);
  const held = (totals ?? []).reduce((s, r) => s + Math.max(0, Number(r.wallet_balance)), 0);

  const open = c ? (customers ?? []).find((p) => p.id === c) ?? (await supabase.from("profiles").select("*").eq("id", c).maybeSingle<Profile>()).data : null;
  const { data: history } = open
    ? await supabase.from("wallet_txns").select("*").eq("customer_id", open.id).order("created_at", { ascending: false }).limit(30).returns<WalletTxn[]>()
    : { data: null };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Wallet &amp; khata</h1>

      <div className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <div className="text-xs text-stone-500">Khata due (customers owe you)</div>
          <div className="text-2xl font-bold text-red-600">{rupees(-due)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-stone-500">Money kept in wallets</div>
          <div className="text-2xl font-bold">{rupees(held)}</div>
        </div>
      </div>

      <section className="card divide-y divide-stone-100">
        <h2 className="px-4 py-2.5 font-bold">
          Top-ups to confirm <span className="text-sm font-normal text-stone-500">({topups?.length ?? 0})</span>
        </h2>
        {!topups?.length && <p className="px-4 py-5 text-center text-sm text-stone-500">Nothing to confirm. 👍</p>}
        {topups?.map((t) => (
          <div key={t.id} className="space-y-2 px-4 py-3">
            <div className="flex justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold">{t.profiles?.full_name || "Customer"}</div>
                <div className="text-xs text-stone-500">
                  {displayPhone(t.profiles?.phone)} · {dateTime(t.created_at)}
                  {t.upi_ref ? ` · UTR ${t.upi_ref}` : ""}
                </div>
              </div>
              <div className="text-lg font-bold">{rupees(t.amount)}</div>
            </div>
            <p className="text-xs text-stone-500">Check your UPI / bank app for this amount (note “Wallet …”), then tap Received.</p>
            <TopupButtons id={t.id} />
          </div>
        ))}
      </section>

      <form className="flex gap-2">
        <input name="q" defaultValue={term} className="input" placeholder="Find customer: name or mobile" />
        <button className="btn btn-outline">Go</button>
      </form>

      <section className="card divide-y divide-stone-100">
        <h2 className="px-4 py-2.5 font-bold">{term ? "Customers" : "Customers with wallet or khata"}</h2>
        {!customers?.length && <p className="px-4 py-5 text-center text-sm text-stone-500">Nothing here. Search a customer to set a khata limit or add money.</p>}
        {customers?.map((p) => {
          const bal = Number(p.wallet_balance ?? 0);
          const isOpen = open?.id === p.id;
          return (
            <div key={p.id} className="space-y-2 px-4 py-3">
              <Link href={isOpen ? `/admin/wallet${term ? `?q=${encodeURIComponent(term)}` : ""}` : `/admin/wallet?c=${p.id}${term ? `&q=${encodeURIComponent(term)}` : ""}`} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold">{p.full_name || "No name"}</div>
                  <div className="text-xs text-stone-500">
                    {displayPhone(p.phone)}
                    {Number(p.credit_limit ?? 0) > 0 ? ` · limit ${rupees(p.credit_limit)}` : ""}
                  </div>
                </div>
                <div className={`text-right font-bold ${bal < 0 ? "text-red-600" : "text-stone-900"}`}>
                  {bal < 0 ? `Owes ${rupees(-bal)}` : rupees(bal)}
                  <div className="text-xs font-normal text-indigo-600">{isOpen ? "Close ▲" : "Manage ▼"}</div>
                </div>
              </Link>
              {isOpen && (
                <>
                  <CustomerWallet id={p.id} balance={bal} limit={Number(p.credit_limit ?? 0)} />
                  {!!history?.length && (
                    <div className="space-y-1 text-xs">
                      {history.map((h) => (
                        <div key={h.id} className="flex justify-between gap-2 text-stone-600">
                          <span className="truncate">
                            {dateTime(h.created_at)} · {h.kind}
                            {h.note ? ` · ${h.note}` : ""}
                          </span>
                          <span className={Number(h.amount) >= 0 ? "text-green-700" : ""}>
                            {Number(h.amount) >= 0 ? "+" : "−"}
                            {rupees(Math.abs(h.amount))} → {rupees(h.balance_after)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
