import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { StockRow } from "@/components/admin/StockRow";
import { rupees } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Stock" };

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; q?: string; cat?: string }>;
}) {
  const { filter, q, cat } = await searchParams;
  const { supabase } = await requireAdminPage();
  const [{ data }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").order("name").returns<Product[]>(),
    supabase.from("categories").select("*").order("sort_order").returns<Category[]>(),
  ]);
  const all = data ?? [];

  // Stock value (whole shop)
  const valueAtCost = all.reduce((s, p) => s + (p.cost_price != null ? Number(p.cost_price) * p.stock_qty : 0), 0);
  const valueAtPrice = all.reduce((s, p) => s + Number(p.price) * p.stock_qty, 0);
  const missingCost = all.filter((p) => p.cost_price == null && p.stock_qty > 0).length;
  const lowCount = all.filter((p) => p.stock_qty > 0 && p.stock_qty <= p.low_stock_at).length;
  const outCount = all.filter((p) => p.stock_qty === 0).length;

  const term = q?.trim().toLowerCase();
  const products = all
    .filter((p) =>
      filter === "low" ? p.stock_qty > 0 && p.stock_qty <= p.low_stock_at : filter === "out" ? p.stock_qty === 0 : true,
    )
    .filter((p) => !cat || p.category_id === cat)
    .filter(
      (p) =>
        !term ||
        p.name.toLowerCase().includes(term) ||
        (p.sku ?? "").toLowerCase().includes(term) ||
        (p.barcode ?? "").includes(term),
    )
    .sort((a, b) => a.stock_qty - b.stock_qty || a.name.localeCompare(b.name));

  const tab = (key: string | undefined, label: string) => (
    <Link
      href={`/admin/inventory${key ? `?filter=${key}` : ""}`}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
        filter === key ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold">Stock</h1>
          <p className="text-sm text-stone-500">
            Sales take stock out automatically; cancelled orders put it back. Use the buttons when goods arrive, get damaged, or
            after you count the shelf.
          </p>
        </div>
        <Link href="/admin/inventory/history" className="btn btn-outline">
          📜 Stock history
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Items" value={String(all.length)} />
        <Card
          label="Stock value (cost)"
          value={rupees(Math.round(valueAtCost))}
          sub={missingCost ? `${missingCost} items have no cost price` : undefined}
        />
        <Card label="Stock value (selling price)" value={rupees(Math.round(valueAtPrice))} />
        <Card label="Low / out of stock" value={`${lowCount} / ${outCount}`} warn={lowCount + outCount > 0} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {tab(undefined, `All (${all.length})`)}
        {tab("low", `Low (${lowCount})`)}
        {tab("out", `Out of stock (${outCount})`)}
        <form className="ml-auto flex flex-wrap gap-2">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <select name="cat" defaultValue={cat ?? ""} className="input w-44 py-1.5">
            <option value="">All categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input name="q" defaultValue={q} className="input w-52 py-1.5" placeholder="Name, code or barcode" />
          <button className="btn btn-outline py-1.5">Go</button>
        </form>
      </div>

      <div className="card divide-y divide-stone-100">
        {products.map((p) => (
          <StockRow key={p.id} product={p} />
        ))}
        {!products.length && <p className="p-8 text-center text-stone-500">Nothing here.</p>}
      </div>
    </div>
  );
}

function Card({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-stone-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${warn ? "text-orange-600" : ""}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-stone-500">{sub}</div>}
    </div>
  );
}
