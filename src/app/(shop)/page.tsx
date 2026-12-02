import { createClient } from "@/lib/supabase/server";
import { ShopBrowser } from "@/components/ShopBrowser";
import { OfferStrip } from "@/components/OfferStrip";
import type { Category, Offer, Product } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const now = Date.now();
  const [{ data: categories }, { data: products }, { data: allOffers }] = await Promise.all([
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order").returns<Category[]>(),
    supabase.from("products").select("*").eq("is_active", true).order("name").returns<Product[]>(),
    supabase
      .from("offers")
      .select("*")
      .eq("is_active", true)
      .eq("show_banner", true)
      .order("created_at", { ascending: false })
      .returns<Offer[]>(),
  ]);
  const offers = (allOffers ?? []).filter(
    (o) => (!o.starts_at || Date.parse(o.starts_at) <= now) && (!o.ends_at || Date.parse(o.ends_at) >= now),
  );

  return (
    <div className="space-y-5">
      <OfferStrip offers={offers} />
      <ShopBrowser categories={categories ?? []} products={products ?? []} />
    </div>
  );
}
