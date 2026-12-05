import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { PhotoRow } from "@/components/admin/PhotoRow";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Photos" };

/** Quick photo screen: every product without a picture, one camera button each. */
export default async function PhotosPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const { all } = await searchParams;
  const { supabase } = await requireAdminPage();
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from("products").select("id,name,unit,image_url,category_id,is_active").order("name").returns<Product[]>(),
    supabase.from("categories").select("id,icon").returns<Pick<Category, "id" | "icon">[]>(),
  ]);
  const icon = new Map((categories ?? []).map((c) => [c.id, c.icon]));
  const list = (products ?? []).filter((p) => p.is_active);
  const missing = list.filter((p) => !p.image_url);
  const shown = all ? list : missing;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Product photos</h1>
        <p className="text-sm text-stone-500">
          Real photos make customers trust the shop. Tap <b>📷 Take photo</b> to snap the pack (cropped and saved
          automatically), or <b>🔎 Find photo</b> to pick a ready photo from Open Food Facts, the free public product database.
        </p>
      </div>
      {missing.length > 0 && (
        <Link href="/admin/photos/quick" className="block rounded-xl bg-indigo-600 p-4 text-center font-semibold text-white">
          ⚡ Quick photo mode — {missing.length} items, one by one
        </Link>
      )}
      <div className="flex gap-2 text-sm">
        <Link href="/admin/photos" className={`rounded-full border px-3 py-1 ${!all ? "border-slate-900 bg-slate-900 text-white" : "bg-white"}`}>
          Without photo ({missing.length})
        </Link>
        <Link href="/admin/photos?all=1" className={`rounded-full border px-3 py-1 ${all ? "border-slate-900 bg-slate-900 text-white" : "bg-white"}`}>
          All ({list.length})
        </Link>
      </div>
      {shown.length === 0 ? (
        <p className="card p-8 text-center text-stone-500">Every product has a photo. 🎉</p>
      ) : (
        <div className="card divide-y divide-stone-100">
          {shown.map((p) => (
            <PhotoRow key={p.id} p={{ ...p, icon: p.category_id ? icon.get(p.category_id) : null }} />
          ))}
        </div>
      )}
    </div>
  );
}
