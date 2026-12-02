"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { deleteCategory, saveCategory } from "@/app/admin/actions";
import type { Category } from "@/lib/types";

/** One row per category; with no category it is the "add new" form. */
export function CategoryEditor({ category, productCount = 0 }: { category?: Category; productCount?: number }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  const [deleting, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!category && state && "ok" in state) form.current?.reset();
  }, [state, category]);

  return (
    <form ref={form} action={action} className={`card flex flex-wrap items-end gap-2 p-3 ${category ? "" : "border-dashed bg-brand-50"}`}>
      <input type="hidden" name="id" value={category?.id ?? ""} />
      <div className="w-16">
        <label className="label">Icon</label>
        <input name="icon" defaultValue={category?.icon ?? ""} className="input text-center" placeholder="🥛" maxLength={4} />
      </div>
      <div className="min-w-40 flex-1">
        <label className="label">{category ? `Name (${productCount} products)` : "New category name"}</label>
        <input name="name" required defaultValue={category?.name} className="input" />
      </div>
      <div className="w-20">
        <label className="label">Order</label>
        <input name="sort_order" type="number" defaultValue={category?.sort_order ?? 0} className="input" />
      </div>
      <label className="flex items-center gap-1.5 pb-2.5 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={category?.is_active ?? true} className="h-4 w-4 accent-brand-700" />
        Visible
      </label>
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "…" : category ? "Save" : "Add"}
      </button>
      {category && (
        <button
          type="button"
          className="btn btn-outline text-red-600"
          disabled={deleting}
          onClick={() => {
            if (confirm(`Delete "${category.name}"? Its ${productCount} products will stay, without a category.`)) {
              start(async () => void (await deleteCategory(category.id)));
            }
          }}
        >
          Delete
        </button>
      )}
      {state && "error" in state && <p className="w-full text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
