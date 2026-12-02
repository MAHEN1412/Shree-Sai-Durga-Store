"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { addAdmin, removeAdmin } from "@/app/admin/actions";

export function AddAdminForm() {
  const [state, action, pending] = useActionState(addAdmin, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state && "ok" in state) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="card space-y-3 p-4">
      <h2 className="font-bold">Add an admin</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Name</label>
          <input name="name" className="input" placeholder="e.g. Ravi (shop staff)" />
        </div>
        <div>
          <label className="label">Mobile number</label>
          <div className="flex">
            <span className="flex items-center rounded-l-[0.625rem] border border-r-0 border-stone-300 bg-stone-100 px-3 text-sm">+91</span>
            <input name="phone" required inputMode="numeric" maxLength={10} className="input rounded-l-none" placeholder="98765 43210" />
          </div>
        </div>
      </div>
      <div>
        <label className="label">PIN for them (4–6 digits)</label>
        <input name="pin" inputMode="numeric" maxLength={6} className="input" placeholder="Needed if they don't have an account yet" />
        <p className="mt-1 text-xs text-stone-500">
          They log in to the SSD Admin app with this mobile number and PIN. If they already have a customer account, leave it
          empty to keep their PIN.
        </p>
      </div>
      {state && "error" in state && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{state.error}</p>}
      {state && "ok" in state && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">Admin added ✓</p>}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Adding…" : "Add admin"}
      </button>
    </form>
  );
}

export function RemoveAdminButton({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-600"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Remove admin access for ${name}? They become a normal customer.`)) return;
        start(async () => {
          const r = await removeAdmin(userId);
          if ("error" in r) alert(r.error);
        });
      }}
    >
      {pending ? "…" : "Remove"}
    </button>
  );
}
