"use client";

import { saveFoundPhoto, setProductImage } from "@/app/admin/actions";
import { uploadProductPhoto } from "@/lib/client/photo";

/** Searches Open Food Facts straight from the phone (no server time limit). Photos are CC BY-SA. */
export type FoundPhoto = { code: string; name: string; brand: string; quantity: string; image: string; thumb: string };

type Raw = {
  code?: string;
  product_name?: string;
  brands?: string | string[];
  quantity?: string;
  image_front_url?: string;
  image_front_small_url?: string;
  image_url?: string;
  image_small_url?: string;
};

const FIELDS = "code,product_name,brands,quantity,image_front_url,image_front_small_url,image_url,image_small_url";

function clean(list: Raw[]): FoundPhoto[] {
  const seen = new Set<string>();
  const out: FoundPhoto[] = [];
  for (const p of list) {
    const image = p.image_front_url || p.image_url;
    if (!image || seen.has(image)) continue;
    seen.add(image);
    out.push({
      code: p.code ?? "",
      name: p.product_name ?? "",
      brand: Array.isArray(p.brands) ? p.brands.join(", ") : p.brands ?? "",
      quantity: p.quantity ?? "",
      image,
      thumb: p.image_front_small_url || p.image_small_url || image,
    });
  }
  return out.slice(0, 12);
}

async function get(url: string, ms: number) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

/** Tries the fast search first, then India-only, then everywhere. */
export async function searchPhotos(query: string): Promise<FoundPhoto[]> {
  const q = encodeURIComponent(query.trim().slice(0, 80));
  if (!q) return [];
  const tries = [
    `https://search.openfoodfacts.org/search?q=${q}&page_size=30&fields=${FIELDS}`,
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=30&tagtype_0=countries&tag_contains_0=contains&tag_0=india&fields=${FIELDS}`,
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=30&fields=${FIELDS}`,
  ];
  let failed = 0;
  for (const url of tries) {
    try {
      const j = await get(url, 15000);
      const found = clean((j.hits ?? j.products ?? []) as Raw[]);
      if (found.length) return found;
    } catch {
      failed++;
    }
  }
  if (failed === tries.length) throw new Error("Photo search is not reachable right now. Check internet and try again.");
  return [];
}

/** Shorter search words: brand + main word work better than the full name. */
export function searchWords(name: string) {
  return name
    .replace(/\(.*?\)/g, " ")
    .replace(/\b\d+(\.\d+)?\s*(kg|g|gm|ml|l|ltr|pack|pcs?)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Saves a chosen photo: the server copies it; if that fails, the phone downloads and uploads it. */
export async function savePickedPhoto(productId: string, image: string): Promise<string> {
  const r = await saveFoundPhoto(productId, image);
  if ("ok" in r && r.url) return r.url;
  try {
    const blob = await (await fetch(image, { signal: AbortSignal.timeout(15000) })).blob();
    const url = await uploadProductPhoto(new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" }));
    const s = await setProductImage(productId, url);
    if ("error" in s) throw new Error(s.error);
    return url;
  } catch {
    throw new Error("error" in r ? r.error : "Could not save this photo. Try another one.");
  }
}
