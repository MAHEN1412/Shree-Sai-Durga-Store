"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ProductCard } from "./ProductCard";
import type { Category, Product } from "@/lib/types";

export function ShopBrowser({ categories, initialProducts }: { categories: Category[]; initialProducts: Product[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const [products, setProducts] = useState(initialProducts);

  // New page data (after a refresh) replaces the list.
  useEffect(() => setProducts(initialProducts), [initialProducts]);

  // Live: a product added or changed by the admin, or stock sold, shows instantly.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("shop-products")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, (p) => {
        setProducts((list) => {
          if (p.eventType === "DELETE") return list.filter((x) => x.id !== (p.old as Product).id);
          const row = p.new as Product;
          const rest = list.filter((x) => x.id !== row.id);
          if (!row.is_active) return rest;
          return [...rest, row].sort((a, b) => a.name.localeCompare(b.name));
        });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const [q, setQ] = useState("");
  const catIcon = useMemo(() => new Map(categories.map((c) => [c.id, c.icon])), [categories]);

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
            <ProductCard key={p.id} product={p} icon={p.category_id ? catIcon.get(p.category_id) : null} />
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
