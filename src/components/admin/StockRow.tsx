"use client";

import { useState, useTransition } from "react";
import { setStock } from "@/app/admin/actions";
import type { Product } from "@/lib/types";

export function StockRow({ product: p }: { product: Product }) {
  const [value, setValue] = useState(String(p.stock_qty));
  const [add, setAdd] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const save = (qty: number) =>
    start(async () => {
      const r = await setStock(p.id, qty);
      setMsg("error" in r ? r.error : "Saved ✓");
      if (!("error" in r)) {
        setValue(String(qty));
        setAdd("");
      }
      setTimeout(() => setMsg(null), 2000);
    });

  const color = p.stock_qty === 0 ? "text-red-600" : p.stock_qty <= p.low_stock_at ? "text-orange-600" : "text-stone-800";

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{p.name}</div>
        <div className="text-xs text-stone-500">
          {p.unit} · <span className={`font-semibold ${color}`}>{p.stock_qty} now</span>
          {!p.is_active && " · hidden"}
        </div>
      </div>
      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(add);
          if (Number.isInteger(n) && n !== 0) save(Math.max(0, p.stock_qty + n));
        }}
      >
        <input
          className="input w-20 py-1.5"
          inputMode="numeric"
          placeholder="+ add"
          value={add}
          onChange={(e) => setAdd(e.target.value.replace(/[^\d-]/g, ""))}
        />
        <button className="btn btn-outline px-3 py-1.5" disabled={pending || !add}>
          Add
        </button>
      </form>
      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          save(Math.max(0, Math.floor(Number(value) || 0)));
        }}
      >
        <span className="text-xs text-stone-500">Set to</span>
        <input className="input w-20 py-1.5" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
        <button className="btn btn-primary px-3 py-1.5" disabled={pending || value === String(p.stock_qty)}>
          Save
        </button>
      </form>
      {msg && <span className="w-full text-right text-xs text-stone-500">{msg}</span>}
    </div>
  );
}
