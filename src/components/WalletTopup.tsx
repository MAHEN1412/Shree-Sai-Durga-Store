"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { requestTopup } from "@/app/(shop)/wallet/actions";
import { rupees } from "@/lib/format";
import { upiLink } from "@/lib/upi";

/** Add money: choose amount → pay the shop's UPI ID → the shop confirms. */
export function WalletTopup({ upiId, shopName, phone }: { upiId: string | null; shopName: string; phone: string }) {
  const router = useRouter();
  const [amount, setAmount] = useState("500");
  const [step, setStep] = useState<"choose" | "pay" | "sent">("choose");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amt = Number(amount) || 0;

  if (!upiId) {
    return <p className="text-sm text-stone-500">To add money, pay at the shop (cash or UPI) and the shop will add it to your wallet.</p>;
  }

  async function sent() {
    setBusy(true);
    setError(null);
    const r = await requestTopup(amt, ref);
    setBusy(false);
    if ("error" in r) return setError(r.error);
    setStep("sent");
    router.refresh();
  }

  if (step === "sent") {
    return (
      <div className="space-y-2 text-center">
        <div className="text-3xl">⏳</div>
        <p className="font-semibold">Request sent for {rupees(amt)}</p>
        <p className="text-sm text-stone-500">The shop will check its UPI app and add it to your wallet, usually within minutes.</p>
        <button className="btn btn-outline" onClick={() => setStep("choose")}>
          Add more
        </button>
      </div>
    );
  }

  if (step === "pay") {
    return (
      <div className="space-y-3">
        <a
          href={upiLink({ upiId, shopName, amount: amt, note: `Wallet ${phone}` })}
          className="btn btn-primary w-full py-3 text-base"
        >
          📱 Pay {rupees(amt)} with GPay / PhonePe / Paytm
        </a>
        <p className="text-center text-xs text-stone-500">
          UPI ID: <span className="font-mono font-semibold">{upiId}</span>
        </p>
        <div>
          <label className="label">UPI reference no. (optional)</label>
          <input className="input" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="12-digit UTR from your UPI app" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy} onClick={sent}>
          {busy ? "Please wait…" : "✅ I have paid"}
        </button>
        <button className="block w-full text-center text-sm text-stone-500" onClick={() => setStep("choose")}>
          ← Change amount
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {[100, 200, 500, 1000].map((v) => (
          <button
            key={v}
            onClick={() => setAmount(String(v))}
            className={`rounded-xl border py-2 text-sm font-semibold ${amt === v ? "border-brand-700 bg-brand-50 text-brand-800" : "border-stone-200 bg-white"}`}
          >
            ₹{v}
          </button>
        ))}
      </div>
      <input className="input text-lg" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="Amount ₹" />
      <button className="btn btn-primary w-full py-3" disabled={amt < 10} onClick={() => setStep("pay")}>
        Add {rupees(amt)}
      </button>
    </div>
  );
}
