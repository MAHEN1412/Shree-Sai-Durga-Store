"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import { OfferStrip } from "./OfferStrip";
import { useLiveProducts } from "@/lib/useLiveProducts";
import { subRank } from "@/lib/subOrder";
import type { Category, Offer, Product } from "@/lib/types";

/** Home: search, category icons, offer banners, then one row of products per category. */
export function ShopBrowser({
  categories,
  initialProducts,
  offers,
}: {
  categories: Category[];
  initialProducts: Product[];
  offers: Offer[];
}) {
  const products = useLiveProducts(initialProducts);
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sub, setSub] = useState<string | null>(null);
  const catIcon = useMemo(() => new Map(categories.map((c) => [c.id, c.icon])), [categories]);
  const term = q.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          (!cat || p.category_id === cat) &&
          (!sub || p.subcategory === sub) &&
          (!term || p.name.toLowerCase().includes(term) || (p.subcategory ?? "").toLowerCase().includes(term)),
      ),
    [products, cat, sub, term],
  );
  const subs = useMemo(
    () => (cat ? [...new Set(products.filter((p) => p.category_id === cat && p.subcategory).map((p) => p.subcategory!))].sort((a, b) => subRank(a) - subRank(b)) : []),
    [products, cat],
  );
  const openCat = (id: string | null) => {
    setCat(id);
    setSub(null);
  };
  const card = (p: Product) => <ProductCard key={p.id} product={p} icon={p.category_id ? catIcon.get(p.category_id) : null} />;

  return (
    <div className="space-y-4">
      <div>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">🔍</span>
          <input
            className="input rounded-full py-3 pl-10"
            type="search"
            placeholder="Search atta, oil, milk, biscuits…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {/* Category icons */}
      <div className="-mx-4 flex gap-1 overflow-x-auto border-b border-stone-200 px-3">
        <CatTab active={!cat} onClick={() => openCat(null)} icon="🛍️" label="All" />
        {categories
          .filter((c) => products.some((p) => p.category_id === c.id))
          .map((c) => (
            <CatTab key={c.id} active={cat === c.id} onClick={() => openCat(c.id)} icon={c.icon || "🛒"} label={c.name} />
          ))}
      </div>

      {subs.length > 1 && !term && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <SubChip active={!sub} onClick={() => setSub(null)} label="All" />
          {subs.map((s) => (
            <SubChip key={s} active={sub === s} onClick={() => setSub(s)} label={s} />
          ))}
        </div>
      )}

      {term || cat ? (
        filtered.length === 0 ? (
          <p className="py-16 text-center text-stone-500">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{filtered.map(card)}</div>
        )
      ) : (
        <>
          <OfferStrip offers={offers} />
          {categories.map((c) => {
            const items = products.filter((p) => p.category_id === c.id);
            if (!items.length) return null;
            return (
              <section key={c.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">
                    {c.icon} {c.name}
                  </h2>
                  <button onClick={() => openCat(c.id)} className="text-sm font-semibold text-brand-700">
                    See all ›
                  </button>
                </div>
                <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
                  {items.slice(0, 12).map((p) => (
                    <div key={p.id} className="w-[44%] shrink-0 snap-start sm:w-44">
                      {card(p)}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
          {products.some((p) => !p.category_id) && (
            <section className="space-y-2">
              <h2 className="text-lg font-bold">🛒 More items</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {products.filter((p) => !p.category_id).map(card)}
              </div>
            </section>
          )}
          <Link href="/categories" className="btn btn-outline w-full py-3">
            See all categories ›
          </Link>
        </>
      )}
    </div>
  );
}

function CatTab({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: string; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-[76px] shrink-0 flex-col items-center gap-1 border-b-[3px] px-1 pb-2 pt-1 ${
        active ? "border-brand-700 font-semibold text-stone-900" : "border-transparent text-stone-600"
      }`}
    >
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${active ? "bg-brand-100" : "bg-white shadow-sm"}`}>
        {icon}
      </span>
      <span className="line-clamp-2 text-center text-[11px] leading-tight">{label}</span>
    </button>
  );
}

function SubChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-sm ${
        active ? "border-brand-700 bg-brand-700 text-white" : "border-stone-300 bg-white text-stone-700"
      }`}
    >
      {label}
    </button>
  );
}
