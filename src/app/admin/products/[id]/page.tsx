import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/server/admin";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();
  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle<Product>(),
    supabase.from("categories").select("*").order("sort_order").returns<Category[]>(),
  ]);
  if (!product) notFound();
  return <ProductForm product={product} categories={categories ?? []} />;
}
