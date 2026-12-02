"use client";

import { useTransition } from "react";
import { resetCustomerPin } from "@/app/admin/actions";

export function ResetPinButton({ userId, name }: { userId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="rounded-md border border-stone-300 px-2 py-1 text-xs font-semibold"
      disabled={pending}
      onClick={() => {
        const pin = prompt(`New PIN for ${name} (4 to 6 digits):`);
        if (!pin) return;
        start(async () => {
          const r = await resetCustomerPin(userId, pin.trim());
          alert("error" in r ? r.error : `PIN changed. Tell ${name} the new PIN: ${pin.trim()}`);
        });
      }}
    >
      {pending ? "Saving…" : "Reset PIN"}
    </button>
  );
}
