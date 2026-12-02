"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { deleteOffer, saveOffer } from "@/app/admin/actions";
import type { Offer } from "@/lib/types";

const toDateInput = (iso: string | null | undefined) =>
  iso ? new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10) : "";

export function OfferForm({ offer }: { offer?: Offer }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveOffer, null);
  const [type, setType] = useState(offer?.discount_type ?? "flat");

  useEffect(() => {
    if (state && "ok" in state) router.push("/admin/offers");
  }, [state, router]);

  return (
    <form action={action} className="card sticky top-4 space-y-3 p-4">
      <h2 className="text-lg font-bold">{offer ? "Edit offer" : "New offer"}</h2>
      <input type="hidden" name="id" value={offer?.id ?? ""} />
      <div>
        <label className="label">Title *</label>
        <input name="title" required defaultValue={offer?.title} className="input" placeholder="Diwali dhamaka" />
      </div>
      <div>
        <label className="label">Short description</label>
        <input name="description" defaultValue={offer?.description ?? ""} className="input" placeholder="10% off on all orders above ₹500" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Discount type</label>
          <select name="discount_type" value={type} onChange={(e) => setType(e.target.value as "flat" | "percent")} className="input">
            <option value="flat">₹ flat off</option>
            <option value="percent">% off</option>
          </select>
        </div>
        <div>
          <label className="label">{type === "percent" ? "Percent" : "Amount (₹)"}</label>
          <input name="discount_value" type="number" step="0.01" min="0" required defaultValue={offer?.discount_value ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Min order (₹)</label>
          <input name="min_order" type="number" step="1" min="0" defaultValue={offer?.min_order ?? 0} className="input" />
        </div>
        {type === "percent" && (
          <div>
            <label className="label">Max discount (₹)</label>
            <input name="max_discount" type="number" step="1" min="0" defaultValue={offer?.max_discount ?? ""} className="input" />
          </div>
        )}
      </div>
      <div>
        <label className="label">Coupon code (leave empty for a banner-only offer)</label>
        <input name="code" defaultValue={offer?.code ?? ""} className="input font-mono uppercase" placeholder="DIWALI10" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Starts</label>
          <input name="starts_at" type="date" defaultValue={toDateInput(offer?.starts_at)} className="input" />
        </div>
        <div>
          <label className="label">Ends</label>
          <input name="ends_at" type="date" defaultValue={toDateInput(offer?.ends_at)} className="input" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="show_banner" defaultChecked={offer?.show_banner ?? true} className="h-4 w-4 accent-brand-700" />
        Show as banner on the shop home page
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={offer?.is_active ?? true} className="h-4 w-4 accent-brand-700" />
        Offer is on
      </label>
      {state && "error" in state && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" disabled={pending}>
          {pending ? "Saving…" : "Save offer"}
        </button>
        {offer && (
          <a href="/admin/offers" className="btn btn-outline">
            New
          </a>
        )}
      </div>
    </form>
  );
}

export function OfferDeleteButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="btn btn-outline py-1.5 text-sm text-red-600"
      disabled={pending}
      onClick={() => confirm("Delete this offer?") && start(async () => void (await deleteOffer(id)))}
    >
      Delete
    </button>
  );
}
