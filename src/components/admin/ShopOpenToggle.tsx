"use client";

import { useTransition } from "react";
import { setShopOpen } from "@/app/admin/actions";

export function ShopOpenToggle({ open }: { open: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => void (await setShopOpen(!open)))}
      className={`btn ${open ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${open ? "bg-green-600" : "bg-red-600"}`} />
      {pending ? "Saving…" : open ? "Shop is OPEN — tap to close" : "Shop is CLOSED — tap to open"}
    </button>
  );
}
