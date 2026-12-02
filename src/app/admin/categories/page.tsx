import { requireAdminPage } from "@/lib/server/admin";
import { CategoryEditor } from "@/components/admin/CategoryEditor";
import type { Category } from "@/lib/types";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdminPage();
  const [{ data: categories }, { data: counts }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").returns<Category[]>(),
    supabase.from("products").select("category_id"),
  ]);
  const countBy = new Map<string, number>();
  (counts ?? []).forEach((p) => p.category_id && countBy.set(p.category_id, (countBy.get(p.category_id) ?? 0) + 1));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Categories</h1>
      <CategoryEditor />
      <div className="space-y-2">
        {categories?.map((c) => (
          <CategoryEditor key={c.id} category={c} productCount={countBy.get(c.id) ?? 0} />
        ))}
      </div>
    </div>
  );
}
