"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import type { Category, Product } from "@/lib/types";

export function ShopBrowser({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter(
      (p) => (!cat || p.category_id === cat) && (!term || p.name.toLowerCase().includes(term)),
    );
  }, [products, cat, q]);

  return (
    <div className="space-y-4">
      <input
        className="input py-3"
        type="search"
        placeholder="Search atta, oil, milk, biscuits…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!cat} onClick={() => setCat(null)}>
          🛍️ All
        </Chip>
        {categories.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.icon} {c.name}
          </Chip>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-stone-500">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium ${
        active ? "border-brand-700 bg-brand-700 text-white" : "border-stone-300 bg-white text-stone-700"
      }`}
    >
      {children}
    </button>
  );
}
