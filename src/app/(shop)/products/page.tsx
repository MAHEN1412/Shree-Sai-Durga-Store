import { createPublicClient } from "@/lib/supabase/public";
import { ProductsRail } from "@/components/ProductsRail";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Products" };
export const revalidate = 60;

export default async function ProductsPage() {
  const db = createPublicClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    db.from("categories").select("*").eq("is_active", true).order("sort_order").returns<Category[]>(),
    db.from("products").select("*").eq("is_active", true).order("name").returns<Product[]>(),
  ]);
  return <ProductsRail categories={categories ?? []} initialProducts={products ?? []} />;
}
