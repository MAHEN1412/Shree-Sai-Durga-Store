"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";

/** Product list that updates live when the admin changes a product or stock is sold. */
export function useLiveProducts(initial: Product[]) {
  const [products, setProducts] = useState(initial);
  useEffect(() => setProducts(initial), [initial]);
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("shop-products-" + Math.random().toString(36).slice(2))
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
  return products;
}
