"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { useCartDetails } from "@/lib/useCartDetails";
import { payWithRazorpay } from "@/lib/payWithRazorpay";
import { BillSummary } from "./BillSummary";
import type { PaymentMode } from "@/lib/types";

type Initial = { name: string; phone: string; address: string; landmark: string; pincode: string };

type Wallet = { balance: number; limit: number; available: number } | null;

export function CheckoutForm({ initial, onlineEnabled, wallet }: { initial: Initial; onlineEnabled: boolean; wallet: Wallet }) {
  const d = useCartDetails();
  const router = useRouter();
  const [form, setForm] = useState({ ...initial, note: "" });
  const [choice, setChoice] = useState<PaymentMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (d.loading) return <p className="py-16 text-center text-stone-500">Loading…</p>;
  if (d.lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <p>Your cart is empty.</p>
        <Link href="/" className="btn btn-primary mt-4">
          Go shopping
        </Link>
      </div>
    );
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const codBlocked =
    d.settings?.cod_limit != null && d.totals != null && d.totals.total > Number(d.settings.cod_limit);
  const upiEnabled = Boolean(d.settings?.upi_id);
  const total = d.totals?.total ?? 0;
  const walletOk = wallet != null && wallet.available >= total && total > 0;
  const defaultMode: PaymentMode = walletOk && wallet!.balance >= total ? "wallet" : upiEnabled ? "upi" : onlineEnabled ? "online" : "cod";
  const mode: PaymentMode = choice ?? defaultMode;
  const setMode = (m: PaymentMode) => setChoice(m);

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, "").slice(-10))) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: d.lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
          payment_mode: mode,
          name: form.name,
          phone: form.phone.replace(/\D/g, "").slice(-10),
          address: form.address,
          landmark: form.landmark,
          pincode: form.pincode,
          note: form.note,
          coupon: d.offer?.code ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not place the order");
      const orderId: string = data.orderId;

      if (mode === "online") {
        let target: string;
        try {
          const result = await payWithRazorpay(orderId, d.settings?.shop_name ?? "Shree Sai Durga Kirana");
          target = `/orders/${orderId}${result === "paid" ? "?placed=1" : ""}`;
        } catch (err) {
          // The order exists but payment failed: the order page lets them retry.
          target = `/orders/${orderId}?payerror=${encodeURIComponent((err as Error).message)}`;
        }
        cart.clear();
        router.push(target);
      } else {
        cart.clear();
        router.push(`/orders/${orderId}?placed=1`); // for UPI, the order page shows the pay button
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={placeOrder} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <section className="card space-y-3 p-4">
          <h2 className="text-lg font-bold">Delivery address</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Full name</label>
              <input className="input" required value={form.name} onChange={set("name")} autoComplete="name" />
            </div>
            <div>
              <label className="label">Mobile number</label>
              <input className="input" required inputMode="numeric" value={form.phone} onChange={set("phone")} placeholder="10-digit mobile" autoComplete="tel" />
            </div>
          </div>
          <div>
            <label className="label">House no., street, area</label>
            <textarea className="input" required rows={2} value={form.address} onChange={set("address")} autoComplete="street-address" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Landmark (optional)</label>
              <input className="input" value={form.landmark} onChange={set("landmark")} />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input className="input" inputMode="numeric" maxLength={6} value={form.pincode} onChange={set("pincode")} autoComplete="postal-code" />
            </div>
          </div>
          <div>
            <label className="label">Note for the shop (optional)</label>
            <input className="input" value={form.note} onChange={set("note")} placeholder="e.g. call before coming" />
          </div>
        </section>

        <section className="card space-y-2 p-4">
          <h2 className="text-lg font-bold">Payment</h2>
          {wallet && (
            <PayOption
              checked={mode === "wallet"}
              disabled={!walletOk}
              onChange={() => setMode("wallet")}
              title="👛 Pay from wallet"
              subtitle={
                walletOk
                  ? wallet.balance >= total
                    ? `Balance ${rupees(wallet.balance)} · after this order ${rupees(wallet.balance - total)}`
                    : `Khata: ${rupees(total - Math.max(wallet.balance, 0))} will be added to your due`
                  : `Balance ${rupees(wallet.balance)}${wallet.limit ? ` · credit up to ${rupees(wallet.limit)}` : ""} — not enough`
              }
            />
          )}
          {upiEnabled && (
            <PayOption
              checked={mode === "upi"}
              onChange={() => setMode("upi")}
              title="Pay now by UPI"
              subtitle="GPay, PhonePe, Paytm, BHIM — straight to the shop"
            />
          )}
          {onlineEnabled && (
            <PayOption
              checked={mode === "online"}
              onChange={() => setMode("online")}
              title="Pay online"
              subtitle="Cards, net banking, UPI (Razorpay)"
            />
          )}
          <PayOption
            checked={mode === "cod"}
            disabled={codBlocked}
            onChange={() => setMode("cod")}
            title="Pay on delivery"
            subtitle={
              codBlocked
                ? `Available for orders up to ${rupees(d.settings?.cod_limit)}`
                : "Cash or UPI to the delivery person"
            }
          />
        </section>
      </div>

      <aside className="space-y-3">
        <div className="card space-y-3 p-4">
          <h2 className="font-bold">Order summary</h2>
          <ul className="space-y-1 text-sm">
            {d.lines.map((l) => (
              <li key={l.product.id} className="flex justify-between gap-2">
                <span className="truncate">
                  {l.qty} × {l.product.name}
                </span>
                <span>{rupees(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          {d.totals && (
            <BillSummary
              subtotal={d.subtotal}
              discount={d.totals.discount}
              fee={d.totals.fee}
              total={d.totals.total}
              offerCode={d.offer?.code}
              freeAbove={d.settings?.free_delivery_above}
            />
          )}
          {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <button
            className="btn btn-primary w-full py-3"
            disabled={busy || d.hasProblem || d.belowMin || (mode === "cod" && codBlocked) || (mode === "wallet" && !walletOk) || !d.settings?.is_open}
          >
            {busy ? "Placing order…" : mode === "cod" ? "Place order" : `Place order & pay ${rupees(d.totals?.total)}`}
          </button>
          <Link href="/cart" className="block text-center text-sm text-stone-500">
            ← Back to cart
          </Link>
        </div>
      </aside>
    </form>
  );
}

function PayOption(props: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  title: string;
  subtitle: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
        props.checked ? "border-brand-700 bg-brand-50" : "border-stone-200"
      } ${props.disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <input type="radio" name="pay" checked={props.checked} disabled={props.disabled} onChange={props.onChange} className="h-4 w-4 accent-brand-700" />
      <div>
        <div className="font-semibold">{props.title}</div>
        <div className="text-xs text-stone-500">{props.subtitle}</div>
      </div>
    </label>
  );
}
