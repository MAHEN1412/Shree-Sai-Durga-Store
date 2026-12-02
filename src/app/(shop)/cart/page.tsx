"use client";

import Link from "next/link";
import { useState } from "react";
import { cart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { useCartDetails } from "@/lib/useCartDetails";
import { BillSummary } from "@/components/BillSummary";
import { ProductImage, QtyStepper } from "@/components/ProductCard";

export default function CartPage() {
  const d = useCartDetails();
  const [code, setCode] = useState("");

  if (d.loading) return <p className="py-16 text-center text-stone-500">Loading your cart…</p>;

  if (d.lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl">🛒</div>
        <h1 className="mt-3 text-xl font-bold">Your cart is empty</h1>
        <Link href="/" className="btn btn-primary mt-5">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card divide-y divide-stone-100">
        <h1 className="px-4 py-3 text-lg font-bold">Cart ({d.lines.length} items)</h1>
        {d.lines.map((l) => (
          <div key={l.product.id} className="flex items-center gap-3 px-4 py-3">
            <ProductImage product={l.product} className="h-12 w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="line-clamp-2 text-sm font-semibold leading-snug">{l.product.name}</div>
              <div className="text-xs text-stone-500">
                {l.product.unit} · {rupees(l.product.price)}
              </div>
              {l.problem && <div className="text-xs font-medium text-red-600">{l.problem}</div>}
            </div>
            <div className="w-[5.5rem] shrink-0">
              <QtyStepper productId={l.product.id} max={l.product.stock_qty} />
            </div>
            <div className="w-14 shrink-0 text-right text-sm font-semibold">{rupees(l.lineTotal)}</div>
          </div>
        ))}
      </section>

      <aside className="space-y-3">
        <div className="card p-4">
          <div className="label">Coupon code</div>
          {d.cart.coupon ? (
            <div className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2">
              <span className="font-mono font-bold">{d.cart.coupon.toUpperCase()}</span>
              <button className="text-sm font-semibold text-red-600" onClick={() => cart.setCoupon("")}>
                Remove
              </button>
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                cart.setCoupon(code.trim());
              }}
            >
              <input className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. WELCOME50" />
              <button className="btn btn-outline" disabled={!code.trim()}>
                Apply
              </button>
            </form>
          )}
          {(d.couponError || d.totals?.offerError) && (
            <p className="mt-1.5 text-xs text-red-600">{d.couponError ?? d.totals?.offerError}</p>
          )}
        </div>

        {d.totals && d.settings && (
          <div className="card space-y-4 p-4">
            <BillSummary
              subtotal={d.subtotal}
              discount={d.totals.discount}
              fee={d.totals.fee}
              total={d.totals.total}
              offerCode={d.offer?.code}
              freeAbove={d.settings.free_delivery_above}
            />
            {d.belowMin && (
              <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
                Minimum order is {rupees(d.settings.min_order)}. Add {rupees(Number(d.settings.min_order) - d.subtotal)} more.
              </p>
            )}
            {d.hasProblem && <p className="text-sm text-red-600">Please fix the items marked in red.</p>}
            {!d.settings.is_open && <p className="text-sm text-red-600">The shop is closed right now.</p>}
            <Link
              href="/checkout"
              aria-disabled={d.belowMin || d.hasProblem || !d.settings.is_open}
              className={`btn btn-primary w-full py-3 ${d.belowMin || d.hasProblem || !d.settings.is_open ? "pointer-events-none opacity-50" : ""}`}
            >
              Proceed to checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
