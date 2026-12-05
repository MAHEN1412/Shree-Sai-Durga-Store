"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { setProductImage } from "@/app/admin/actions";
import { uploadProductPhoto } from "@/lib/client/photo";
import { savePickedPhoto, searchPhotos, searchWords, type FoundPhoto } from "@/lib/client/openFoodFacts";
import { ProductImage } from "@/components/ProductCard";

type P = { id: string; name: string; unit: string | null; icon?: string | null };

/** One product at a time: matching photos load by themselves; tap one, or take a photo; then the next item. */
export function QuickPhotos({ items }: { items: P[] }) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(0);
  const [found, setFound] = useState<FoundPhoto[] | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const p = items[i];

  async function search(q: string) {
    setFound(null);
    setErr(null);
    setBusy("Finding photos…");
    try {
      setFound(await searchPhotos(q));
    } catch (x) {
      setErr((x as Error).message);
      setFound([]);
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    if (!p) return;
    const q = searchWords(p.name);
    setQuery(q);
    search(q);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = (saved: boolean) => {
    if (saved) setDone((d) => d + 1);
    setI((x) => x + 1);
    window.scrollTo({ top: 0 });
  };

  async function pick(f: FoundPhoto) {
    setBusy("Saving…");
    setErr(null);
    try {
      await savePickedPhoto(p.id, f.image);
      next(true);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("Saving…");
    setErr(null);
    try {
      const u = await uploadProductPhoto(file);
      const r = await setProductImage(p.id, u);
      if ("error" in r) throw new Error(r.error);
      next(true);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!p) {
    return (
      <div className="card space-y-3 p-8 text-center">
        <div className="text-5xl">🎉</div>
        <p className="text-lg font-bold">All done — {done} photos added</p>
        <Link href="/admin/photos" className="btn btn-primary">
          Back to Photos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm text-stone-500">
        <span>
          {i + 1} / {items.length}
        </span>
        <span className="text-green-700">✓ {done} saved</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full bg-indigo-600" style={{ width: `${(i / items.length) * 100}%` }} />
      </div>

      <div className="card flex items-center gap-3 p-4">
        <ProductImage product={{ name: p.name, image_url: null }} icon={p.icon} className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <div className="text-lg font-bold leading-tight">{p.name}</div>
          <div className="text-sm text-stone-500">{p.unit}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="btn btn-primary cursor-pointer py-3 text-base">
          📷 Take photo
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={!!busy} />
        </label>
        <button className="btn btn-outline py-3 text-base" onClick={() => next(false)} disabled={!!busy}>
          Skip ⏭
        </button>
      </div>

      <section className="card space-y-2 p-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <input className="input py-1.5 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-outline px-3 py-1.5 text-sm" disabled={!!busy}>
            Search
          </button>
        </form>
        {busy && <p className="py-2 text-center text-sm text-indigo-600">{busy}</p>}
        {err && <p className="text-sm text-red-600">{err}</p>}
        {found && found.length === 0 && !err && (
          <p className="py-3 text-center text-sm text-stone-500">No ready photos. Take a photo, or search just the brand name.</p>
        )}
        {!!found?.length && (
          <>
            <p className="text-xs text-stone-500">Tap the photo that matches. If none match, take a photo or skip.</p>
            <div className="grid grid-cols-3 gap-2">
              {found.map((f) => (
                <button
                  key={f.image}
                  onClick={() => pick(f)}
                  disabled={!!busy}
                  className="overflow-hidden rounded-lg border border-stone-200 bg-white text-left active:scale-95"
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
        <p className="text-[10px] text-stone-400">Ready photos: Open Food Facts contributors, CC BY-SA.</p>
      </section>
    </div>
  );
}
