import { requireAdminPage } from "@/lib/server/admin";
import { CatalogLoader } from "@/components/admin/CatalogLoader";
import { CATALOG, CATALOG_CATEGORIES } from "@/lib/catalog";
import { rupees } from "@/lib/format";

export const metadata = { title: "Common items" };

export default async function CatalogPage() {
  await requireAdminPage();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Add common items</h1>
        <p className="text-sm text-stone-500">
          {CATALOG.length} popular kirana items with today&apos;s usual prices. Check each price against the MRP on your
          pack, and change any that differ.
        </p>
      </div>
      <CatalogLoader count={CATALOG.length} />
      {CATALOG_CATEGORIES.map((c) => {
        const items = CATALOG.filter((i) => i.cat === c.name);
        if (!items.length) return null;
        return (
          <section key={c.name} className="card divide-y divide-stone-100">
            <h2 className="px-4 py-2.5 font-semibold">
              {c.icon} {c.name}
            </h2>
            {items.map((i) => (
              <div key={i.name + i.unit} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                <span className="min-w-0">
                  {i.name} <span className="text-stone-400">· {i.unit}</span>
                </span>
                <span className="shrink-0 text-right">
                  <b>{rupees(i.price)}</b>
                  {i.mrp && i.mrp > i.price && <span className="ml-1 text-xs text-stone-400 line-through">{rupees(i.mrp)}</span>}
                </span>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
