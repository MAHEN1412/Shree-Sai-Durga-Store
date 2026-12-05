"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { loadStarterCatalog } from "@/app/admin/actions";

/** Runs once, under the admin's own login, when the full catalogue is not in the shop yet. */
export function AutoCatalogSetup() {
  const router = useRouter();
  const started = useRef(false);
  const [state, setState] = useState<{ step: "working" | "done" | "error"; text?: string }>({ step: "working" });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const fd = new FormData();
    fd.set("stock", "10");
    fd.set("hide_samples", "on");
    loadStarterCatalog(null, fd).then((r) => {
      if ("error" in r) return setState({ step: "error", text: r.error });
      setState({ step: "done", text: String((r.added ?? 0) + (r.drafts ?? 0)) });
      router.refresh();
    });
  }, [router]);

  if (state.step === "working") {
    return (
      <div className="mb-4 rounded-xl bg-indigo-600 p-4 text-white">
        <div className="font-semibold">⏳ Adding all catalogue products to your shop…</div>
        <div className="text-sm text-white/80">This happens once and takes about a minute. Please keep this screen open.</div>
      </div>
    );
  }
  if (state.step === "error") {
    return (
      <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        Could not add the catalogue: {state.text}{" "}
        <Link href="/admin/catalog" className="font-semibold underline">Try again</Link>
      </div>
    );
  }
  return (
    <div className="mb-4 rounded-xl bg-green-600 p-4 text-white">
      <div className="font-semibold">✅ Catalogue added: {state.text} products</div>
      <div className="text-sm text-white/90">
        60 items with prices are now in the shop. The rest are in the Price list: type a price and tick Show.
      </div>
      <Link href="/admin/pricelist" className="mt-2 inline-block rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-green-700">
        ₹ Open Price list
      </Link>
    </div>
  );
}
