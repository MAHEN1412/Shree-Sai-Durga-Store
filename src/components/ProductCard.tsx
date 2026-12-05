"use client";

import { cart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { favourites, useFavourites } from "@/lib/favourites";
import type { Product } from "@/lib/types";

const TINTS = ["from-amber-50 to-orange-100", "from-emerald-50 to-green-100", "from-sky-50 to-blue-100", "from-rose-50 to-pink-100", "from-violet-50 to-purple-100", "from-lime-50 to-yellow-100"];

export function ProductImage({
  product,
  icon,
  className = "",
}: {
  product: Pick<Product, "name" | "image_url">;
  icon?: string | null;
  className?: string;
}) {
  if (product.image_url) {
    return <img src={product.image_url} alt={product.name} loading="lazy" className={`bg-white object-contain ${className}`} />;
  }
  // No photo yet: a soft tile with the category icon and the brand word.
  const tint = TINTS[[...product.name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];
  const brand = product.name.split(/\s+/)[0];
  return (
    <div className={`flex flex-col items-center justify-center gap-1 bg-gradient-to-br ${tint} ${className}`}>
      <span className="text-[2.2em] leading-none">{icon || "🛒"}</span>
      <span className="max-w-[90%] truncate text-[0.7em] font-semibold uppercase tracking-wide text-stone-500" data-no-tr>
        {brand}
      </span>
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

export function ProductCard({ product: p, icon }: { product: Product; icon?: string | null }) {
  const off = p.mrp && Number(p.mrp) > Number(p.price) ? Math.round((1 - Number(p.price) / Number(p.mrp)) * 100) : 0;
  const low = p.stock_qty > 0 && p.stock_qty <= p.low_stock_at;
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative">
        <ProductImage product={p} icon={icon} className="aspect-square w-full p-1 text-2xl" />
        <FavButton id={p.id} />
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded-md bg-brand-700 px-1.5 py-0.5 text-xs font-bold text-white">
            {off}% OFF
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</div>
        <div className="text-xs text-stone-500">{p.unit}</div>
        {off > 0 && <div className="text-[11px] font-semibold text-brand-700">Save {rupees(Number(p.mrp) - Number(p.price))}</div>}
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

function FavButton({ id }: { id: string }) {
  const on = useFavourites().includes(id);
  return (
    <button
      type="button"
      onClick={() => favourites.toggle(id)}
      aria-label={on ? "Remove from favourites" : "Add to favourites"}
      className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-base shadow-sm"
    >
      {on ? "❤️" : "🤍"}
    </button>
  );
}
