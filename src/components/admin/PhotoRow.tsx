"use client";

import { useState } from "react";
import { setProductImage } from "@/app/admin/actions";
import { savePickedPhoto, searchPhotos, searchWords } from "@/lib/client/openFoodFacts";
import { uploadProductPhoto } from "@/lib/client/photo";
import { ProductImage } from "@/components/ProductCard";

type Found = { code: string; name: string; brand: string; quantity: string; image: string; thumb: string };

/** One product on the Photos screen: take a photo, or find one in Open Food Facts and pick it. */
export function PhotoRow({ p }: { p: { id: string; name: string; unit: string | null; image_url: string | null; icon?: string | null } }) {
  const [url, setUrl] = useState(p.image_url);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [found, setFound] = useState<Found[] | null>(null);
  const [query, setQuery] = useState(searchWords(p.name));

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("Uploading…");
    setErr(null);
    try {
      const u = await uploadProductPhoto(file);
      const r = await setProductImage(p.id, u);
      if ("error" in r) throw new Error(r.error);
      setUrl(u);
      setFound(null);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function search(q = query) {
    setBusy("Searching…");
    setErr(null);
    try {
      setFound(await searchPhotos(q));
    } catch (x) {
      setErr((x as Error).message);
      setFound([]);
    } finally {
      setBusy(null);
    }
  }

  async function pick(f: Found) {
    setBusy("Saving…");
    setErr(null);
    try {
      setUrl(await savePickedPhoto(p.id, f.image));
      setFound(null);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3 px-4 py-3">
      <div className="flex items-center gap-3">
        <ProductImage product={{ name: p.name, image_url: url }} icon={p.icon} className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-sm font-semibold">{p.name}</div>
          <div className="text-xs text-stone-500">{p.unit}</div>
          {busy && <div className="text-xs text-indigo-600">{busy}</div>}
          {err && <div className="text-xs text-red-600">{err}</div>}
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <label className={`btn cursor-pointer px-3 py-1.5 text-sm ${url ? "btn-outline" : "btn-primary"}`}>
            {url ? "✓ Retake" : "📷 Take photo"}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={!!busy} />
          </label>
          <button className="btn btn-outline px-3 py-1.5 text-sm" disabled={!!busy} onClick={() => (found ? setFound(null) : search())}>
            {found ? "Close" : "🔎 Find photo"}
          </button>
        </div>
      </div>

      {found && (
        <div className="space-y-2 rounded-xl bg-stone-50 p-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              search();
            }}
          >
            <input className="input py-1.5 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button className="btn btn-outline px-3 py-1.5 text-sm" disabled={!!busy}>
              Search
            </button>
          </form>
          {found.length === 0 ? (
            <p className="py-3 text-center text-sm text-stone-500">No photos found. Try a shorter name (like the brand), or take a photo.</p>
          ) : (
            <>
              <p className="text-xs text-stone-500">Tap the photo that matches your product. Skip if none match.</p>
              <div className="grid grid-cols-3 gap-2">
                {found.map((f) => (
                  <button
                    key={f.image}
                    onClick={() => pick(f)}
                    disabled={!!busy}
                    className="overflow-hidden rounded-lg border border-stone-200 bg-white text-left"
                  >
                    <img src={f.thumb} alt={f.name} loading="lazy" className="aspect-square w-full object-contain p-1" />
                    <div className="p-1.5 text-[11px] leading-tight" data-no-tr>
                      <div className="line-clamp-2 font-semibold">{f.name || "Product"}</div>
                      <div className="truncate text-stone-500">{[f.brand, f.quantity].filter(Boolean).join(" · ")}</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="text-[10px] text-stone-400">Photos: Open Food Facts contributors, CC BY-SA.</p>
        </div>
      )}
    </div>
  );
}
