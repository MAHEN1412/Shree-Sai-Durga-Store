"use client";

import { useState, useTransition } from "react";
import { approveTopup, rejectTopup, setCreditLimit, walletEntry } from "@/app/admin/actions";
import { rupees } from "@/lib/format";

export function TopupButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (f: () => Promise<{ ok: true } | { error: string }>) =>
    start(async () => {
      const r = await f();
      setErr("error" in r ? r.error : null);
    });
  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1 py-1.5 text-sm" disabled={pending} onClick={() => run(() => approveTopup(id))}>
          ✅ Received
        </button>
        <button
          className="btn btn-outline py-1.5 text-sm text-red-600"
          disabled={pending}
          onClick={() => confirm("Reject this top-up? (money not received)") && run(() => rejectTopup(id))}
        >
          Reject
        </button>
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

/** One customer: credit limit, khata payment received, correction. */
export function CustomerWallet({ id, balance, limit }: { id: string; balance: number; limit: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [lim, setLim] = useState(String(limit));
  const amt = Number(amount) || 0;
  const run = (f: () => Promise<{ ok: true } | { error: string }>, ok: string) =>
    start(async () => {
      const r = await f();
      setMsg("error" in r ? r.error : ok);
      if (!("error" in r)) {
        setAmount("");
        setNote("");
      }
    });

  return (
    <div className="space-y-3 rounded-xl bg-stone-50 p-3">
      <div className="grid grid-cols-2 gap-2">
        <input className="input py-1.5" inputMode="decimal" placeholder="Amount ₹" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
        <input className="input py-1.5" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary flex-1 py-1.5 text-sm" disabled={pending || !amt} onClick={() => run(() => walletEntry(id, amt, "payment", note || "Paid at shop"), `Added ${rupees(amt)} ✓`)}>
          💵 Payment received
        </button>
        <button className="btn btn-outline py-1.5 text-sm" disabled={pending || !amt} onClick={() => run(() => walletEntry(id, amt, "adjust", note || "Added by shop"), `Added ${rupees(amt)} ✓`)}>
          + Add
        </button>
        <button className="btn btn-outline py-1.5 text-sm" disabled={pending || !amt} onClick={() => confirm(`Take ${rupees(amt)} out of this wallet?`) && run(() => walletEntry(id, -amt, "adjust", note || "Removed by shop"), `Removed ${rupees(amt)} ✓`)}>
          − Remove
        </button>
      </div>
      <div className="flex items-center gap-2 border-t border-stone-200 pt-3">
        <label className="text-sm">Khata (credit) limit ₹</label>
        <input className="input w-28 py-1.5" inputMode="numeric" value={lim} onChange={(e) => setLim(e.target.value.replace(/\D/g, ""))} />
        <button className="btn btn-outline py-1.5 text-sm" disabled={pending} onClick={() => run(() => setCreditLimit(id, Number(lim) || 0), "Limit saved ✓")}>
          Save
        </button>
      </div>
      <p className="text-xs text-stone-500">
        {balance < 0 ? `Owes ${rupees(-balance)}.` : `Balance ${rupees(balance)}.`} Limit 0 = no credit (prepaid only).
      </p>
      {msg && <p className={`text-sm ${/✓/.test(msg) ? "text-green-700" : "text-red-600"}`}>{msg}</p>}
    </div>
  );
}
