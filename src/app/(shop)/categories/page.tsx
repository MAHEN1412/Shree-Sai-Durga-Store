import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "All categories" };
export const revalidate = 60;

/** Category groups shown as headings, like big grocery apps. Categories not listed go under "More". */
const GROUPS: { title: string; names: string[] }[] = [
  {
    title: "Grocery & Kitchen",
    names: [
      "Milk & Dairy", "Ghee & Cooking Oils", "Rice & Rice Products", "Atta, Flour & Baking Ingredients",
      "Pulses, Dals & Legumes", "Spices & Masalas", "Salt, Sugar & Sweeteners", "Dry Fruits, Nuts & Seeds",
      "Dry Grocery & Pantry Essentials", "Organic & Natural Foods",
    ],
  },
  {
    title: "Snacks & Drinks",
    names: [
      "Breakfast & Cereals", "Bakery & Bread", "Snacks & Namkeen", "Chocolates & Confectionery",
      "Noodles, Pasta & Ready-to-Cook", "Pickles, Chutneys & Condiments", "Beverages & Drinks", "Tea, Coffee & Milk Mixes",
      "Frozen & Refrigerated Foods", "Sauces, Spreads & Cooking Essentials", "Baking & Dessert Ingredients", "Sweets & Traditional Foods",
    ],
  },
  { title: "Baby, Personal & Home Care", names: ["Baby Food & Infant Care", "Personal Care & Hygiene", "Cleaning & Household"] },
];

const TINTS = ["bg-amber-50", "bg-emerald-50", "bg-sky-50", "bg-rose-50", "bg-violet-50", "bg-lime-50", "bg-orange-50", "bg-teal-50"];

export default async function AllCategoriesPage() {
  const db = createPublicClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    db.from("categories").select("*").eq("is_active", true).order("sort_order").returns<Category[]>(),
    db.from("products").select("id,category_id,image_url").eq("is_active", true).returns<Pick<Product, "id" | "category_id" | "image_url">[]>(),
  ]);
  const count = new Map<string, number>();
  const photos = new Map<string, string[]>();
  for (const p of products ?? []) {
    if (!p.category_id) continue;
    count.set(p.category_id, (count.get(p.category_id) ?? 0) + 1);
    if (p.image_url) photos.set(p.category_id, [...(photos.get(p.category_id) ?? []), p.image_url].slice(0, 4));
  }
  const live = (categories ?? []).filter((c) => count.get(c.id));
  const used = new Set<string>();
  const sections = GROUPS.map((g) => {
    const cats = g.names.map((n) => live.find((c) => c.name === n)).filter(Boolean) as Category[];
    cats.forEach((c) => used.add(c.id));
    return { title: g.title, cats };
  });
  const rest = live.filter((c) => !used.has(c.id));
  if (rest.length) sections.push({ title: "More", cats: rest });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">All categories</h1>
      {sections
        .filter((s) => s.cats.length)
        .map((s) => (
          <section key={s.title} className="space-y-3">
            <h2 className="text-base font-bold">{s.title}</h2>
            <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-6 lg:grid-cols-8">
              {s.cats.map((c, i) => {
                const pics = photos.get(c.id) ?? [];
                return (
                  <Link key={c.id} href={`/products?cat=${c.id}`} className="flex flex-col items-center gap-1.5 text-center">
                    <div className={`aspect-square w-full overflow-hidden rounded-2xl ${TINTS[i % TINTS.length]} p-1.5`}>
                      {pics.length >= 2 ? (
                        <div className="grid h-full w-full grid-cols-2 gap-0.5">
                          {pics.slice(0, 4).map((u) => (
                            <img key={u} src={u} alt="" loading="lazy" className="h-full w-full rounded-md bg-white object-contain" />
                          ))}
                        </div>
                      ) : pics.length === 1 ? (
                        <img src={pics[0]} alt="" loading="lazy" className="h-full w-full rounded-lg bg-white object-contain" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-3xl">{c.icon || "🛒"}</div>
                      )}
                    </div>
                    <span className="line-clamp-2 text-[11px] font-medium leading-tight text-stone-700">{c.name}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
    </div>
  );
}
