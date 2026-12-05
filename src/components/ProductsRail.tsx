"use client";

import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import { useLiveProducts } from "@/lib/useLiveProducts";
import { subRank } from "@/lib/subOrder";
import type { Category, Product } from "@/lib/types";

/** Products tab: categories down the left side, that category's products on the right. */
export function ProductsRail({ categories, initialProducts }: { categories: Category[]; initialProducts: Product[] }) {
  const products = useLiveProducts(initialProducts);
  const withItems = useMemo(
    () => categories.filter((c) => products.some((p) => p.category_id === c.id)),
    [categories, products],
  );
  const [cat, setCat] = useState<string | null>(null);
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("cat");
    if (c) setCat(c);
  }, []);
  const active = cat ?? withItems[0]?.id ?? null;
  const items = products.filter((p) => p.category_id === active);
  const current = categories.find((c) => c.id === active);

  return (
    <div className="-mx-4 -mt-4 flex min-h-[70vh]">
      <nav className="sticky top-[124px] max-h-[calc(100vh-190px)] self-start w-[84px] shrink-0 overflow-y-auto border-r border-stone-200 bg-white">
        {withItems.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setCat(c.id);
              window.scrollTo({ top: 0 });
            }}
            className={`relative flex w-full flex-col items-center gap-1 px-1 py-3 text-center ${
              c.id === active ? "bg-brand-50 font-semibold text-brand-800" : "text-stone-600"
            }`}
          >
            {c.id === active && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-brand-700" />}
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-50 text-2xl">{c.icon || "🛒"}</span>
            <span className="line-clamp-2 text-[11px] leading-tight">{c.name}</span>
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1 space-y-3 p-3">
        <h1 className="text-lg font-bold">
          {current?.icon} {current?.name ?? "Products"}{" "}
          <span className="text-sm font-normal text-stone-500">({items.length})</span>
        </h1>
        {items.length === 0 ? (
          <p className="py-16 text-center text-stone-500">No products found.</p>
        ) : (
          groupBySub(items).map(([sub, list]) => (
            <section key={sub} className="space-y-2">
              {sub && <h2 className="pt-1 text-sm font-bold text-stone-700">{sub}</h2>}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {list.map((p) => (
                  <ProductCard key={p.id} product={p} icon={current?.icon} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

/** Keeps the owner's sub-category order (first seen), items without one last. */
function groupBySub(items: Product[]): [string, Product[]][] {
  const m = new Map<string, Product[]>();
  for (const p of items) {
    const k = p.subcategory ?? "";
    m.set(k, [...(m.get(k) ?? []), p]);
  }
  const named = [...m].filter(([k]) => k).sort((a, b) => subRank(a[0]) - subRank(b[0]));
  const rest = m.get("");
  return rest ? [...named, [named.length ? "More" : "", rest]] : named;
}
