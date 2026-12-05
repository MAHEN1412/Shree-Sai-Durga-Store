import { requireAdminPage } from "@/lib/server/admin";
import { ResetPinButton } from "@/components/admin/ResetPinButton";
import { displayPhone } from "@/lib/phoneAuth";
import { rupees } from "@/lib/format";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { supabase } = await requireAdminPage();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  const term = q?.trim().replace(/[,()%]/g, "");
  if (term) query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  const [{ data: customers }, { data: orders }] = await Promise.all([
    query.returns<(Profile & { created_at: string })[]>(),
    supabase.from("orders").select("customer_id, total, status").neq("status", "cancelled"),
  ]);
  const stats = new Map<string, { n: number; total: number }>();
  (orders ?? []).forEach((o) => {
    const s = stats.get(o.customer_id) ?? { n: 0, total: 0 };
    s.n++;
    s.total += Number(o.total);
    stats.set(o.customer_id, s);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Customers ({customers?.length ?? 0})</h1>
        <form>
          <input name="q" defaultValue={q} className="input w-56 py-1.5" placeholder="Name or mobile" />
        </form>
      </div>
      <p className="text-sm text-stone-500">If a customer forgets their PIN, find them here and set a new one, then tell them on the phone.</p>
      <div className="card divide-y divide-stone-100">
        {customers?.map((c) => {
          const s = stats.get(c.id);
          return (
            <div key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">
                  {c.full_name || "No name"}{" "}
                  {c.role !== "customer" && (
                    <span className="rounded bg-indigo-600 px-1.5 text-xs text-white">{c.role === "super_admin" ? "super admin" : "admin"}</span>
                  )}
                </div>
                <div className="text-xs text-stone-500">
                  {c.phone ? (
                    <a href={`tel:+${c.phone}`} className="text-brand-700">
                      {displayPhone(c.phone)}
                    </a>
                  ) : (
                    "no mobile"
                  )}
                  {c.address ? ` · ${c.address}` : ""}
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="font-semibold">{s ? `${s.n} orders` : "No orders"}</div>
                {s && <div className="text-xs text-stone-500">{rupees(s.total)} total</div>}
                {Number(c.wallet_balance ?? 0) !== 0 && (
                  <a href={`/admin/wallet?c=${c.id}`} className={`text-xs font-semibold ${Number(c.wallet_balance) < 0 ? "text-red-600" : "text-green-700"}`}>
                    👛 {Number(c.wallet_balance) < 0 ? `owes ${rupees(-Number(c.wallet_balance))}` : rupees(c.wallet_balance)}
                  </a>
                )}
              </div>
              <ResetPinButton userId={c.id} name={c.full_name || "this customer"} />
            </div>
          );
        })}
        {!customers?.length && <p className="p-8 text-center text-stone-500">No customers yet.</p>}
      </div>
    </div>
  );
}
