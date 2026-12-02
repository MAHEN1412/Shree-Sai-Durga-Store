import { createPublicClient } from "@/lib/supabase/public";
import { ShopBrowser } from "@/components/ShopBrowser";
import { OfferStrip } from "@/components/OfferStrip";
import type { Category, Offer, Product } from "@/lib/types";

// Pre-built and served from Netlify's cache. Rebuilt within a minute, and right
// away whenever the admin changes products, offers or settings. Prices and stock
// also update live on the phone (ShopBrowser listens for changes).
export const revalidate = 60;

export default async function HomePage() {
  const db = createPublicClient();
  const [{ data: categories }, { data: products }, { data: allOffers }] = await Promise.all([
    db.from("categories").select("*").eq("is_active", true).order("sort_order").returns<Category[]>(),
    db.from("products").select("*").eq("is_active", true).order("name").returns<Product[]>(),
    db.from("offers").select("*").eq("is_active", true).eq("show_banner", true).order("created_at", { ascending: false }).returns<Offer[]>(),
  ]);

  return (
    <div className="space-y-5">
      <OfferStrip offers={allOffers ?? []} />
      <ShopBrowser categories={categories ?? []} initialProducts={products ?? []} />
    </div>
  );
}
