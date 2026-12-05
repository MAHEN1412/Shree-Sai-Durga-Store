"use client";

import { useState } from "react";
import { setProductImage } from "@/app/admin/actions";
import { uploadProductPhoto } from "@/lib/client/photo";
import { ProductImage } from "@/components/ProductCard";

/** One product on the Photos screen: tap the camera, take the picture, it is saved. */
export function PhotoRow({ p }: { p: { id: string; name: string; unit: string | null; image_url: string | null; icon?: string | null } }) {
  const [url, setUrl] = useState(p.image_url);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const u = await uploadProductPhoto(file);
      const r = await setProductImage(p.id, u);
      if ("error" in r) throw new Error(r.error);
      setUrl(u);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <ProductImage product={{ name: p.name, image_url: url }} icon={p.icon} className="h-16 w-16 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 text-sm font-semibold">{p.name}</div>
        <div className="text-xs text-stone-500">{p.unit}</div>
        {err && <div className="text-xs text-red-600">{err}</div>}
      </div>
      <label className={`btn shrink-0 cursor-pointer ${url ? "btn-outline" : "btn-primary"}`}>
        {busy ? "Uploading…" : url ? "✓ Retake" : "📷 Take photo"}
        <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={busy} />
      </label>
    </div>
  );
}
