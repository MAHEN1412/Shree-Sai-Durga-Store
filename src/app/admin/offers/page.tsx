import { requireAdminPage } from "@/lib/server/admin";
import { OfferForm, OfferDeleteButton } from "@/components/admin/OfferForm";
import { offerLabel, rupees } from "@/lib/format";
import type { Offer } from "@/lib/types";

export const metadata = { title: "Offers" };

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : null;

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { supabase } = await requireAdminPage();
  const { data: offers } = await supabase.from("offers").select("*").order("created_at", { ascending: false }).returns<Offer[]>();
  const editing = offers?.find((o) => o.id === edit);
  const now = Date.now();

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Offers & coupons</h1>
        <p className="text-sm text-stone-500">
          Offers with a banner show at the top of the shop. Offers with a code can be applied at checkout. The discount is checked
          again when the order is placed.
        </p>
        {offers?.map((o) => {
          const expired = o.ends_at && Date.parse(o.ends_at) < now;
          const live = o.is_active && !expired && (!o.starts_at || Date.parse(o.starts_at) <= now);
          return (
            <div key={o.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{o.title}</div>
                  <div className="text-sm text-stone-600">
                    {offerLabel(o)}
                    {Number(o.min_order) > 0 && ` · min order ${rupees(o.min_order)}`}
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${live ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-600"}`}>
                  {live ? "Live" : expired ? "Expired" : o.is_active ? "Scheduled" : "Off"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-stone-500">
                {o.code && <span className="rounded border border-dashed border-stone-400 px-1.5 font-mono font-bold text-stone-800">{o.code}</span>}
                {o.show_banner && <span>Banner on home</span>}
                {(o.starts_at || o.ends_at) && (
                  <span>
                    {day(o.starts_at) ?? "Now"} → {day(o.ends_at) ?? "no end"}
                  </span>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <a href={`/admin/offers?edit=${o.id}`} className="btn btn-outline py-1.5 text-sm">
                  Edit
                </a>
                <OfferDeleteButton id={o.id} />
              </div>
            </div>
          );
        })}
        {!offers?.length && <p className="py-8 text-center text-stone-500">No offers yet.</p>}
      </div>
      <div>
        <OfferForm key={editing?.id ?? "new"} offer={editing} />
      </div>
    </div>
  );
}
