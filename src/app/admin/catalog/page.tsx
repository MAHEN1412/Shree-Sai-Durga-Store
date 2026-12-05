import { requireAdminPage } from "@/lib/server/admin";
import { CatalogLoader } from "@/components/admin/CatalogLoader";
import { CATALOG } from "@/lib/catalog";
import { MASTER_CATALOG } from "@/lib/masterCatalog";

export const metadata = { title: "Full catalogue" };

export default async function CatalogPage() {
  await requireAdminPage();
  const total = MASTER_CATALOG.reduce((n, c) => n + c.subs.reduce((m, s) => m + s.items.length, 0), 0);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Set up full catalogue</h1>
        <p className="text-sm text-stone-500">
          Adds {MASTER_CATALOG.length} categories with their sub-categories, {CATALOG.length} common branded items with prices
          (shown in the shop), and {total} more products as hidden items. Then open the Price list, type prices and tick Show
          for what you stock.
        </p>
      </div>
      <CatalogLoader count={CATALOG.length} />
      {MASTER_CATALOG.map((c) => (
        <details key={c.name} className="card p-4">
          <summary className="cursor-pointer font-semibold">
            {c.icon} {c.name}{" "}
            <span className="text-sm font-normal text-stone-500">
              ({c.subs.reduce((m, s) => m + s.items.length, 0)})
            </span>
          </summary>
          <div className="mt-2 space-y-2 text-sm">
            {c.subs.map((s) => (
              <p key={s.name}>
                <b>{s.name}:</b> <span className="text-stone-600">{s.items.join(", ")}</span>
              </p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
