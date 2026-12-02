"use client";

import { useState } from "react";
import { cart } from "@/lib/cart";
import { offerLabel, rupees } from "@/lib/format";
import type { Offer } from "@/lib/types";

const COLORS = ["from-brand-700 to-brand-600", "from-orange-600 to-amber-500", "from-indigo-700 to-sky-600"];

export function OfferStrip({ offers: all }: { offers: Offer[] }) {
  const [applied, setApplied] = useState<string | null>(null);
  // date check happens here because the page itself is cached
  const now = Date.now();
  const offers = all.filter(
    (o) => (!o.starts_at || Date.parse(o.starts_at) <= now) && (!o.ends_at || Date.parse(o.ends_at) >= now),
  );
  if (!offers.length) return null;
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
      {offers.map((o, i) => (
        <div
          key={o.id}
          className={`min-w-[78%] snap-start rounded-2xl bg-gradient-to-br ${COLORS[i % COLORS.length]} p-4 text-white sm:min-w-[340px]`}
        >
          <div className="text-xs font-semibold uppercase tracking-wide text-white/80">{offerLabel(o)}</div>
          <div className="mt-1 text-lg font-bold">{o.title}</div>
          {o.description && <p className="mt-0.5 text-sm text-white/85">{o.description}</p>}
          {o.code && (
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-md border border-dashed border-white/70 px-2 py-1 font-mono text-sm font-bold">
                {o.code}
              </span>
              <button
                className="rounded-md bg-white/95 px-3 py-1 text-sm font-semibold text-stone-900"
                onClick={() => {
                  cart.setCoupon(o.code!);
                  setApplied(o.code);
                }}
              >
                {applied === o.code ? "Applied ✓" : "Apply"}
              </button>
              {Number(o.min_order) > 0 && (
                <span className="text-xs text-white/80">min {rupees(o.min_order)}</span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
