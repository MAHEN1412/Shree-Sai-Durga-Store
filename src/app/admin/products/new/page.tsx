import { requireAdminPage } from "@/lib/server/admin";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Category } from "@/lib/types";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const { supabase } = await requireAdminPage();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order").returns<Category[]>();
  return <ProductForm categories={categories ?? []} />;
}
