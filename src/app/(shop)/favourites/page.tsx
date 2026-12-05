import { createPublicClient } from "@/lib/supabase/public";
import { FavouritesList } from "@/components/FavouritesList";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Favourites" };
export const revalidate = 60;

export default async function FavouritesPage() {
  const db = createPublicClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    db.from("categories").select("*").eq("is_active", true).returns<Category[]>(),
    db.from("products").select("*").eq("is_active", true).order("name").returns<Product[]>(),
  ]);
  return <FavouritesList categories={categories ?? []} initialProducts={products ?? []} />;
}
