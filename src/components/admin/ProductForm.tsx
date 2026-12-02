"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProduct } from "@/app/admin/actions";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";

/** Shrinks a photo to max 800px wide JPEG before upload, so it loads fast on mobile data. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read image"))), "image/jpeg", 0.82),
  );
}

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const blob = await compress(file);
      const supabase = createClient();
      const path = `products/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage.from("product-images").upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      setImageUrl(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{product ? "Edit product" : "Add product"}</h1>
        <Link href="/admin/products" className="text-sm text-stone-500">
          Cancel
        </Link>
      </div>
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="image_url" value={imageUrl} />

      <div className="card space-y-4 p-4">
        <div className="flex items-center gap-4">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone-100 text-xs text-stone-400">
            {imageUrl ? <img src={imageUrl} alt="" className="h-full w-full object-cover" /> : "No photo"}
          </div>
          <div className="space-y-1">
            <label className="btn btn-outline cursor-pointer">
              {uploading ? "Uploading…" : imageUrl ? "Change photo" : "📷 Add photo"}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={uploading} />
            </label>
            {imageUrl && (
              <button type="button" className="block text-xs text-red-600" onClick={() => setImageUrl("")}>
                Remove photo
              </button>
            )}
            {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
          </div>
        </div>

        <div>
          <label className="label">Product name *</label>
          <input name="name" required defaultValue={product?.name} className="input" placeholder="e.g. Fortune Sunflower Oil" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Category</label>
            <select name="category_id" defaultValue={product?.category_id ?? ""} className="input">
              <option value="">— None —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Pack size / unit *</label>
            <input name="unit" required defaultValue={product?.unit ?? "1 pc"} className="input" placeholder="1 kg, 500 g, 1 L, 1 pack" />
          </div>
          <div>
            <label className="label">Selling price (₹) *</label>
            <input name="price" required type="number" step="0.01" min="0" inputMode="decimal" defaultValue={product?.price} className="input" />
          </div>
          <div>
            <label className="label">MRP (₹)</label>
            <input name="mrp" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={product?.mrp ?? ""} className="input" />
          </div>
          <div>
            <label className="label">Cost price ₹ (what you pay, not shown to customers)</label>
            <input name="cost_price" type="number" step="0.01" min="0" inputMode="decimal" defaultValue={product?.cost_price ?? ""} className="input" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Item code (SKU)</label>
              <input name="sku" defaultValue={product?.sku ?? ""} className="input" placeholder="ATTA-5" />
            </div>
            <div>
              <label className="label">Barcode</label>
              <input name="barcode" inputMode="numeric" defaultValue={product?.barcode ?? ""} className="input" />
            </div>
          </div>
          <div>
            <label className="label">{product ? "Stock quantity * (or use Stock → In/Out)" : "Opening stock *"}</label>
            <input name="stock_qty" required type="number" min="0" step="1" inputMode="numeric" defaultValue={product?.stock_qty ?? 0} className="input" />
          </div>
          <div>
            <label className="label">Warn me when stock is at or below</label>
            <input name="low_stock_at" type="number" min="0" step="1" inputMode="numeric" defaultValue={product?.low_stock_at ?? 5} className="input" />
          </div>
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <textarea name="description" rows={2} defaultValue={product?.description ?? ""} className="input" />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="h-4 w-4 accent-brand-700" />
          Show this product to customers
        </label>
      </div>

      {state && "error" in state && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button className="btn btn-primary w-full py-3" disabled={pending || uploading}>
        {pending ? "Saving…" : "Save product"}
      </button>
    </form>
  );
}
