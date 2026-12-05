"use client";

import { useState } from "react";
import { quickUpdateProduct } from "@/app/admin/actions";

type P = { id: string; name: string; unit: string; price: number; mrp: number | null; stock_qty: number; is_active: boolean };

/** One item on the Price list: pack size, price, MRP, stock, show in shop. */
export function PriceRow({ p }: { p: P }) {
  const [unit, setUnit] = useState(p.unit ?? "");
  const [price, setPrice] = useState(Number(p.price) > 0 ? String(p.price) : "");
  const [mrp, setMrp] = useState(p.mrp != null ? String(p.mrp) : "");
  const [stock, setStock] = useState(String(p.stock_qty ?? 0));
  const [show, setShow] = useState(p.is_active);
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>("idle");
  const dirty = () => state !== "saving" && setState("idle");

  async function save(nextShow = show) {
    setState("saving");
    const r = await quickUpdateProduct(p.id, {
      unit,
      price: price === "" ? 0 : Number(price),
      mrp: mrp === "" ? null : Number(mrp),
      stock_qty: stock === "" ? null : Number(stock),
      is_active: nextShow,
    });
    if ("error" in r) {
      setState(r.error);
      if (nextShow !== show) setShow(show);
    } else {
      setShow(nextShow);
      setState("saved");
    }
  }

  const num = (v: string, set: (s: string) => void) => {
    set(v.replace(/[^\d.]/g, ""));
    dirty();
  };

  return (
    <div className={`space-y-2 px-4 py-3 ${show ? "" : "bg-stone-50"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold">{p.name}</div>
          <div className={`text-xs ${show ? "text-green-700" : "text-stone-500"}`}>{show ? "● In shop" : "○ Hidden"}</div>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5" checked={show} onChange={(e) => save(e.target.checked)} />
          Show
        </label>
      </div>
      <div className="grid grid-cols-4 gap-2 text-[11px] text-stone-500">
        <span>Pack size</span>
        <span>Price ₹</span>
        <span>MRP ₹</span>
        <span>Stock</span>
      </div>
      <div className="-mt-1 grid grid-cols-4 gap-2">
        <input className="input px-2 py-1.5 text-sm" placeholder="1 kg" value={unit} onChange={(e) => (setUnit(e.target.value), dirty())} />
        <input className="input px-2 py-1.5 text-sm" inputMode="decimal" placeholder="Price ₹" value={price} onChange={(e) => num(e.target.value, setPrice)} />
        <input className="input px-2 py-1.5 text-sm" inputMode="decimal" placeholder="MRP ₹" value={mrp} onChange={(e) => num(e.target.value, setMrp)} />
        <input className="input px-2 py-1.5 text-sm" inputMode="numeric" placeholder="Stock" value={stock} onChange={(e) => num(e.target.value, setStock)} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs ${state === "saved" ? "text-green-700" : state === "idle" || state === "saving" ? "text-stone-400" : "text-red-600"}`}>
          {state === "saved" ? "Saved ✓" : state === "saving" ? "Saving…" : state === "idle" ? "" : state}
        </span>
        <button className="btn btn-outline px-3 py-1 text-sm" onClick={() => save()} disabled={state === "saving"}>
          Save
        </button>
      </div>
    </div>
  );
}
