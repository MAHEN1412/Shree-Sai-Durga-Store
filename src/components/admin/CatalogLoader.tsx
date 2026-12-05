"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loadStarterCatalog } from "@/app/admin/actions";

export function CatalogLoader({ count }: { count: number }) {
  const [state, action, pending] = useActionState(loadStarterCatalog, null);
  if (state && "ok" in state) {
    return (
      <div className="card space-y-3 p-5 text-center">
        <div className="text-4xl">✅</div>
        <p className="font-semibold">
          Done: {state.added} added, {state.updated} updated.
        </p>
        {!!state.drafts && <p className="text-sm text-stone-600">{state.drafts} hidden items added to the Price list.</p>}
        <p className="text-sm text-stone-500">Next: set prices in the Price list, take photos, and check stock.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/admin/pricelist" className="btn btn-primary">₹ Price list</Link>
          <Link href="/admin/photos" className="btn btn-outline">📷 Take photos</Link>
          <Link href="/admin/inventory" className="btn btn-outline">Stock</Link>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="card space-y-4 p-4">
      <div>
        <label className="label">Starting stock for each priced item ({count} items)</label>
        <input name="stock" type="number" min={0} defaultValue={10} className="input max-w-[140px]" />
        <p className="mt-1 text-xs text-stone-500">Set 0 if you will count first. You can change each item later in Stock.</p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="hide_samples" defaultChecked /> Hide the 10 sample products from the first setup
      </label>
      {state && "error" in state && <p className="text-sm text-red-600">{state.error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending}>
        {pending ? "Adding… (takes up to a minute)" : "Set up full catalogue"}
      </button>
      <p className="text-xs text-stone-500">Items you already have (same name and pack size) only get the new prices. Nothing is deleted.</p>
    </form>
  );
}
