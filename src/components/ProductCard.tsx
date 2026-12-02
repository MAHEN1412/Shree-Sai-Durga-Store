"use client";

import { cart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductImage({ product, className = "" }: { product: Pick<Product, "name" | "image_url">; className?: string }) {
  if (product.image_url) {
    return <img src={product.image_url} alt={product.name} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div className={`flex items-center justify-center bg-brand-50 text-3xl font-bold text-brand-700 ${className}`}>
      {product.name.charAt(0).toUpperCase()}
    </div>
  );
}

export function QtyStepper({ productId, max }: { productId: string; max: number }) {
  const qty = useCart().items[productId] ?? 0;
  if (qty === 0) {
    return (
      <button className="btn btn-primary w-full py-2" disabled={max <= 0} onClick={() => cart.add(productId)}>
        {max <= 0 ? "Out of stock" : "Add"}
      </button>
    );
  }
  return (
    <div className="flex items-center justify-between rounded-[0.625rem] bg-brand-700 text-white">
      <button className="px-3 py-2 text-lg font-bold" onClick={() => cart.add(productId, -1)} aria-label="Remove one">
        −
      </button>
      <span className="font-semibold">{qty}</span>
      <button
        className="px-3 py-2 text-lg font-bold disabled:opacity-40"
        disabled={qty >= max}
        onClick={() => cart.add(productId)}
        aria-label="Add one"
      >
        +
      </button>
    </div>
  );
}

export function ProductCard({ product: p }: { product: Product }) {
  const off = p.mrp && Number(p.mrp) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.mrp)) * 100) : 0;
  const low = p.stock_qty > 0 && p.stock_qty <= p.low_stock_at;
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative">
        <ProductImage product={p} className="aspect-square w-full" />
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded-md bg-brand-700 px-1.5 py-0.5 text-xs font-bold text-white">
            {off}% OFF
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</div>
        <div className="text-xs text-stone-500">{p.unit}</div>
        <div className="mt-auto flex items-baseline gap-1.5 pt-1">
          <span className="font-bold">{rupees(p.price)}</span>
          {off > 0 && <span className="text-xs text-stone-400 line-through">{rupees(p.mrp)}</span>}
        </div>
        {low && <div className="text-xs font-medium text-orange-600">Only {p.stock_qty} left</div>}
        <div className="pt-1">
          <QtyStepper productId={p.id} max={p.stock_qty} />
        </div>
      </div>
    </div>
  );
}
