"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { adjustStock } from "@/app/admin/actions";
import { rupees } from "@/lib/format";
import type { Product } from "@/lib/types";

type Mode = null | "in" | "out" | "count";

const OUT_REASONS = [
  { value: "damage", label: "Damaged" },
  { value: "expired", label: "Expired" },
  { value: "own_use", label: "Own use" },
  { value: "correction", label: "Correction" },
] as const;

export function StockRow({ product: p }: { product: Product }) {
  const [mode, setMode] = useState<Mode>(null);
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState(p.cost_price != null ? String(p.cost_price) : "");
  const [reason, setReason] = useState<(typeof OUT_REASONS)[number]["value"]>("damage");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const color = p.stock_qty === 0 ? "text-red-600" : p.stock_qty <= p.low_stock_at ? "text-orange-600" : "text-stone-900";
  const margin =
    p.cost_price != null && Number(p.price) > 0
      ? Math.round(((Number(p.price) - Number(p.cost_price)) / Number(p.price)) * 100)
      : null;

  function open(m: Mode) {
    setMode(mode === m ? null : m);
    setQty(m === "count" ? String(p.stock_qty) : "");
    setNote("");
    setMsg(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Math.floor(Number(qty));
    if (!Number.isFinite(n) || n < 0 || qty.trim() === "") return setMsg("Enter a number");
    let change = n;
    let r: Parameters<typeof adjustStock>[2] = "purchase";
    if (mode === "out") {
      change = -n;
      r = reason;
    } else if (mode === "count") {
      change = n - p.stock_qty;
      r = "count";
      if (change === 0) return setMsg("Count matches — nothing to change ✓");
    }
    const costNum = mode === "in" && cost.trim() !== "" ? Number(cost) : null;
    start(async () => {
      const res = await adjustStock(p.id, change, r, note, costNum);
      if ("error" in res) setMsg(res.error);
      else {
        setMsg(
          mode === "count" ? `Stock set to ${n} ✓` : mode === "in" ? `Added ${n} ✓` : `Removed ${n} ✓`,
        );
        setMode(null);
      }
    });
  }

  return (
    <div className={`px-4 py-3 ${p.is_active ? "" : "bg-stone-50"}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-[55%]">
          <div className="truncate font-semibold">
            {p.name} {!p.is_active && <span className="text-xs font-normal text-stone-400">(hidden)</span>}
          </div>
          <div className="text-xs text-stone-500">
            {p.unit}
            {p.sku && ` · ${p.sku}`} · sell {rupees(p.price)}
            {p.cost_price != null && ` · cost ${rupees(p.cost_price)}`}
            {margin != null && ` · ${margin}% margin`}
          </div>
        </div>
        <div className="w-20 text-right">
          <div className={`text-lg font-bold ${color}`}>{p.stock_qty}</div>
          <div className="text-[11px] text-stone-400">in stock</div>
        </div>
        <div className="grid w-full grid-cols-4 gap-1 sm:flex sm:w-auto">
          <button className={`btn px-2.5 py-1.5 text-xs ${mode === "in" ? "btn-primary" : "btn-outline"}`} onClick={() => open("in")}>
            + In
          </button>
          <button className={`btn px-2.5 py-1.5 text-xs ${mode === "out" ? "btn-primary" : "btn-outline"}`} onClick={() => open("out")}>
            − Out
          </button>
          <button className={`btn px-2.5 py-1.5 text-xs ${mode === "count" ? "btn-primary" : "btn-outline"}`} onClick={() => open("count")}>
            Count
          </button>
          <Link href={`/admin/inventory/history?product=${p.id}`} className="btn btn-outline px-2.5 py-1.5 text-xs" title="History">
            📜
          </Link>
        </div>
      </div>

      {mode && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-stone-50 p-3">
          <div className="w-28">
            <label className="label">
              {mode === "in" ? "Qty received" : mode === "out" ? "Qty to remove" : "Actual count"}
            </label>
            <input className="input" inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
          </div>
          {mode === "in" && (
            <div className="w-32">
              <label className="label">Cost price ₹ (each)</label>
              <input className="input" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d.]/g, ""))} />
            </div>
          )}
          {mode === "out" && (
            <div className="w-36">
              <label className="label">Reason</label>
              <select className="input" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
                {OUT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="min-w-40 flex-1">
            <label className="label">{mode === "in" ? "Supplier / bill no. (optional)" : "Note (optional)"}</label>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </form>
      )}
      {msg && <p className="mt-1 text-right text-xs text-stone-600">{msg}</p>}
    </div>
  );
}
