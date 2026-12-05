import "server-only";

/**
 * Open Food Facts: free public product database. Photos are CC BY-SA (reuse allowed with credit).
 * https://world.openfoodfacts.org — we only read, and send a clear User-Agent as they ask.
 */
export type FoundPhoto = { code: string; name: string; brand: string; quantity: string; image: string; thumb: string };

const UA = "SSDKirana/1.0 (shreesaidurgastore.netlify.app)";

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

function clean(list: Raw[]): FoundPhoto[] {
  const out: FoundPhoto[] = [];
  const seen = new Set<string>();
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
  return out.slice(0, 9);
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`search failed (${res.status})`);
  return res.json();
}

const FIELDS = "code,product_name,brands,quantity,image_front_url,image_front_small_url,image_url,image_small_url";

export async function searchOpenFoodFacts(query: string): Promise<FoundPhoto[]> {
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const tries = [
    // products sold in India first
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&tagtype_0=countries&tag_contains_0=contains&tag_0=india&fields=${FIELDS}`,
    // newer search service
    `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=24&fields=${FIELDS}`,
    // anywhere
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&fields=${FIELDS}`,
  ];
  let lastError: unknown = null;
  for (const url of tries) {
    try {
      const j = await getJson(url);
      const found = clean((j.products ?? j.hits ?? []) as Raw[]);
      if (found.length) return found;
    } catch (e) {
      lastError = e;
    }
  }
  if (lastError) throw lastError;
  return [];
}

/** Only photos from Open Food Facts' image server are accepted. */
export function isOpenFoodFactsImage(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "images.openfoodfacts.org" || u.hostname.endsWith(".openfoodfacts.org"));
  } catch {
    return false;
  }
}

export async function downloadImage(url: string): Promise<{ bytes: ArrayBuffer; type: string }> {
  const res = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Could not download the photo");
  const type = res.headers.get("content-type") ?? "image/jpeg";
  if (!type.startsWith("image/")) throw new Error("That is not a photo");
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > 5_000_000) throw new Error("Photo is too large");
  return { bytes, type };
}
