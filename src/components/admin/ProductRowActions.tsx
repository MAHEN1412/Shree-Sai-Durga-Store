"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteProduct, setProductActive } from "@/app/admin/actions";

export function ProductRowActions({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 gap-1 text-xs">
      <Link href={`/admin/products/${id}`} className="rounded-md border border-stone-300 px-2 py-1 font-semibold">
        Edit
      </Link>
      <button
        disabled={pending}
        className="rounded-md border border-stone-300 px-2 py-1 font-semibold"
        onClick={() => start(async () => void (await setProductActive(id, !active)))}
      >
        {active ? "Hide" : "Show"}
      </button>
      <button
        disabled={pending}
        className="rounded-md border border-red-200 px-2 py-1 font-semibold text-red-600"
        onClick={() => {
          if (confirm("Delete this product? Old orders keep their bill details.")) {
            start(async () => {
              const r = await deleteProduct(id);
              if ("error" in r) alert(r.error);
            });
          }
        }}
      >
        Delete
      </button>
    </div>
  );
}
