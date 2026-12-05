import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { PriceRow } from "@/components/admin/PriceRow";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Price list" };

/** All products of one category, grouped by sub-category, with quick price / show controls. */
export default async function PriceListPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; show?: string; q?: string }>;
}) {
  const { cat, show = "all", q } = await searchParams;
  const { supabase } = await requireAdminPage();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order").returns<Category[]>();
  const cats = (categories ?? []).filter((c) => c.is_active);
  const term = q?.trim();
  const catId = term ? null : cat ?? cats[0]?.id ?? null;

  let query = supabase.from("products").select("*").order("subcategory", { nullsFirst: false }).order("name");
  if (catId) query = query.eq("category_id", catId);
  if (term) query = query.ilike("name", `%${term}%`);
  if (show === "hidden") query = query.eq("is_active", false);
  if (show === "live") query = query.eq("is_active", true);
  const { data: products } = await query.limit(400).returns<Product[]>();

  const groups = new Map<string, Product[]>();
  for (const p of products ?? []) {
    const g = p.subcategory || "Other";
    groups.set(g, [...(groups.get(g) ?? []), p]);
  }
  const link = (o: { cat?: string | null; show?: string }) =>
    `/admin/pricelist?${new URLSearchParams({ ...(o.cat ?? catId ? { cat: (o.cat ?? catId)! } : {}), show: o.show ?? show })}`;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Price list</h1>
        <p className="text-sm text-stone-500">
          Type the pack size and price, then tick <b>Show</b> to put an item in the shop. Hidden items stay here for later.
        </p>
      </div>

      <form className="flex gap-2">
        <input name="q" defaultValue={term} className="input" placeholder="Search products" />
        <button className="btn btn-outline">Go</button>
      </form>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {cats.map((c) => (
          <Link
            key={c.id}
            href={link({ cat: c.id })}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm ${
              c.id === catId ? "border-slate-900 bg-slate-900 text-white" : "bg-white"
            }`}
          >
            {c.icon} {c.name}
          </Link>
        ))}
      </div>

      <div className="flex gap-2 text-sm">
        {[
          ["all", "All"],
          ["hidden", "Hidden"],
          ["live", "In shop"],
        ].map(([k, label]) => (
          <Link
            key={k}
            href={link({ show: k })}
            className={`rounded-full border px-3 py-1 ${show === k ? "border-indigo-600 bg-indigo-600 text-white" : "bg-white"}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {groups.size === 0 ? (
        <p className="card p-8 text-center text-stone-500">Nothing here.</p>
      ) : (
        [...groups].map(([g, items]) => (
          <section key={g} className="card divide-y divide-stone-100 overflow-hidden">
            <h2 className="bg-white px-4 py-2.5 font-semibold">
              {g} <span className="text-sm font-normal text-stone-500">({items.length})</span>
            </h2>
            {items.map((p) => (
              <PriceRow key={p.id} p={p} />
            ))}
          </section>
        ))
      )}
    </div>
  );
}
