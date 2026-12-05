import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { ProductRowActions } from "@/components/admin/ProductRowActions";
import { CsvImport } from "@/components/admin/CsvImport";
import { ProductImage } from "@/components/ProductCard";
import { rupees } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { q, cat } = await searchParams;
  const { supabase } = await requireAdminPage();
  let query = supabase.from("products").select("*").order("name");
  if (q?.trim()) query = query.ilike("name", `%${q.trim()}%`);
  if (cat) query = query.eq("category_id", cat);
  const [{ data: products }, { data: categories }] = await Promise.all([
    query.returns<Product[]>(),
    supabase.from("categories").select("*").order("sort_order").returns<Category[]>(),
  ]);
  const catName = new Map((categories ?? []).map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Products ({products?.length ?? 0})</h1>
        <Link href="/admin/photos" className="btn btn-outline">📷 Photos</Link>
        <Link href="/admin/pricelist" className="btn btn-outline">₹ Price list</Link>
        <Link href="/admin/catalog" className="btn btn-outline">+ Full catalogue</Link>
        <CsvImport />
        <Link href="/admin/products/new" className="btn btn-primary">
          + Add product
        </Link>
      </div>

      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} className="input max-w-xs" placeholder="Search products" />
        <select name="cat" defaultValue={cat ?? ""} className="input max-w-[220px]">
          <option value="">All categories</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="btn btn-outline">Filter</button>
      </form>

      <div className="card divide-y divide-stone-100">
        {products?.map((p) => (
          <div key={p.id} className={`flex items-center gap-3 px-4 py-3 ${p.is_active ? "" : "opacity-50"}`}>
            <ProductImage product={p} className="h-12 w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">
                {p.name}
              </Link>
              <div className="text-xs text-stone-500">
                {p.unit} · {p.category_id ? catName.get(p.category_id) : "No category"}
                {!p.is_active && " · Hidden"}
              </div>
            </div>
            <div className="text-right text-sm">
              <div className="font-semibold">{rupees(p.price)}</div>
              {p.mrp && Number(p.mrp) > Number(p.price) && <div className="text-xs text-stone-400 line-through">{rupees(p.mrp)}</div>}
            </div>
            <div
              className={`w-20 text-right text-sm font-semibold ${
                p.stock_qty === 0 ? "text-red-600" : p.stock_qty <= p.low_stock_at ? "text-orange-600" : "text-stone-700"
              }`}
            >
              {p.stock_qty} in stock
            </div>
            <ProductRowActions id={p.id} active={p.is_active} />
          </div>
        ))}
        {!products?.length && <p className="p-8 text-center text-stone-500">No products yet. Add your first product.</p>}
      </div>
    </div>
  );
}
