"use client";

import Link from "next/link";
import { ProductCard } from "./ProductCard";
import { useFavourites } from "@/lib/favourites";
import { useLiveProducts } from "@/lib/useLiveProducts";
import type { Category, Product } from "@/lib/types";

export function FavouritesList({ categories, initialProducts }: { categories: Category[]; initialProducts: Product[] }) {
  const products = useLiveProducts(initialProducts);
  const favs = useFavourites();
  const icon = new Map(categories.map((c) => [c.id, c.icon]));
  const items = favs.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">❤️ Favourites</h1>
      {items.length === 0 ? (
        <div className="card space-y-3 p-8 text-center">
          <div className="text-4xl">🤍</div>
          <p className="text-stone-600">Tap the heart on any item to keep it here for quick re-ordering.</p>
          <Link href="/" className="btn btn-primary">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} icon={p.category_id ? icon.get(p.category_id) : null} />
          ))}
        </div>
      )}
    </div>
  );
}
