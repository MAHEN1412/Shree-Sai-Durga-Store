import { requireAdminPage } from "@/lib/server/admin";
import { QuickPhotos } from "@/components/admin/QuickPhotos";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Quick photos" };

export default async function QuickPhotosPage() {
  const { supabase } = await requireAdminPage();
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from("products").select("id,name,unit,category_id,is_active,image_url").eq("is_active", true).is("image_url", null).order("name").returns<Product[]>(),
    supabase.from("categories").select("id,icon").returns<Pick<Category, "id" | "icon">[]>(),
  ]);
  const icon = new Map((categories ?? []).map((c) => [c.id, c.icon]));
  const items = (products ?? []).map((p) => ({ id: p.id, name: p.name, unit: p.unit, icon: p.category_id ? icon.get(p.category_id) : null }));
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <h1 className="text-xl font-bold">⚡ Quick photos</h1>
      <QuickPhotos items={items} />
    </div>
  );
}
