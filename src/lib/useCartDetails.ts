"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/lib/cart";
import { estimateTotals } from "@/lib/format";
import type { Offer, Product, Settings } from "@/lib/types";

export type CartLine = { product: Product; qty: number; lineTotal: number; problem: string | null };

/** Loads live prices/stock for the cart, the shop settings and the typed coupon. */
export function useCartDetails() {
  const c = useCart();
  const ids = Object.keys(c.items);
  const idKey = ids.sort().join(",");
  const [products, setProducts] = useState<Product[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  // bumps when the admin changes a product, price, stock or setting → prices reload live
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("cart-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => setVersion((v) => v + 1))
      .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, () => setVersion((v) => v + 1))
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .single<Settings>()
      .then(({ data }) => setSettings(data));
  }, [version]);

  useEffect(() => {
    if (!idKey) {
      setProducts([]);
      return;
    }
    createClient()
      .from("products")
      .select("*")
      .in("id", idKey.split(","))
      .returns<Product[]>()
      .then(({ data }) => setProducts(data ?? []));
  }, [idKey, version]);

  useEffect(() => {
    const code = c.coupon.trim();
    if (!code) {
      setOffer(null);
      setCouponError(null);
      return;
    }
    createClient()
      .from("offers")
      .select("*")
      .ilike("code", code)
      .eq("is_active", true)
      .maybeSingle<Offer>()
      .then(({ data }) => {
        const now = Date.now();
        const valid =
          data && (!data.starts_at || Date.parse(data.starts_at) <= now) && (!data.ends_at || Date.parse(data.ends_at) >= now);
        setOffer(valid ? data : null);
        setCouponError(valid ? null : "This coupon is not valid");
      });
  }, [c.coupon]);

  const lines: CartLine[] = useMemo(() => {
    if (!products) return [];
    return Object.entries(c.items)
      .map(([id, qty]) => {
        const product = products.find((p) => p.id === id);
        if (!product) return null;
        const problem = !product.is_active
          ? "No longer available"
          : product.stock_qty <= 0
            ? "Out of stock"
            : qty > product.stock_qty
              ? `Only ${product.stock_qty} left`
              : null;
        return { product, qty, lineTotal: Number(product.price) * qty, problem };
      })
      .filter((l): l is CartLine => l !== null);
  }, [products, c.items]);

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const totals = settings ? estimateTotals(subtotal, settings, offer) : null;
  const loading = products === null || settings === null;
  const hasProblem = lines.some((l) => l.problem);
  const belowMin = settings ? subtotal < Number(settings.min_order) : false;

  return { cart: c, lines, subtotal, totals, settings, offer, couponError, loading, hasProblem, belowMin };
}
