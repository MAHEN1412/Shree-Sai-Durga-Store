"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";

export function SettingsForm({ settings: s }: { settings: Settings }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  return (
    <form action={action} className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Shop settings</h1>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">Shop details</h2>
        <Field name="shop_name" label="Shop name" defaultValue={s.shop_name} required />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="shop_phone" label="Shop phone (customers can call)" defaultValue={s.shop_phone} placeholder="+91 98765 43210" />
          <Field name="upi_id" label="Shop UPI ID (for payment at the door)" defaultValue={s.upi_id} placeholder="shop@upi" />
        </div>
        <Field name="shop_address" label="Shop address" defaultValue={s.shop_address} />
        <Field name="announcement" label="Message bar at the top of the shop" defaultValue={s.announcement} placeholder="Free home delivery above ₹299" />
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="is_open" defaultChecked={s.is_open} className="h-4 w-4 accent-brand-700" />
          Shop is open and taking orders
        </label>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="font-bold">Delivery and payment rules</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="min_order" label="Minimum order (₹)" type="number" defaultValue={s.min_order} required />
          <Field name="delivery_fee" label="Delivery fee (₹)" type="number" defaultValue={s.delivery_fee} required />
          <Field name="free_delivery_above" label="Free delivery above (₹) — empty = never free" type="number" defaultValue={s.free_delivery_above} />
          <Field name="cod_limit" label="Max pay-on-delivery order (₹) — empty = no limit" type="number" defaultValue={s.cod_limit} />
        </div>
      </section>

      {state && "error" in state && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state && "ok" in state && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">Settings saved ✓</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}

function Field(props: {
  name: string;
  label: string;
  defaultValue: string | number | null;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label">{props.label}</label>
      <input
        name={props.name}
        type={props.type ?? "text"}
        step={props.type === "number" ? "1" : undefined}
        min={props.type === "number" ? "0" : undefined}
        required={props.required}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue ?? ""}
        className="input"
      />
    </div>
  );
}
