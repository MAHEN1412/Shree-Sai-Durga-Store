import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { BottomNav, CartLink, DeliverTo, HeaderAccountLinks } from "@/components/ShopNav";
import { ActiveOrderBar } from "@/components/ActiveOrderBar";
import { LiveCatalogRefresh } from "@/components/LiveCatalogRefresh";
import { LangSwitch } from "@/components/LangSwitch";
import type { Settings } from "@/lib/types";

/**
 * Shop frame. It uses no login cookies on the server, so shop pages can be
 * pre-built and served from Netlify's cache near the customer. Who is logged in
 * is worked out in the browser (HeaderAccountLinks).
 */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { data: settings } = await createPublicClient().from("settings").select("*").eq("id", 1).maybeSingle<Settings>();

  return (
    <>
      <header className="sticky top-0 z-30 bg-brand-800 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <img src="/icons/icon-192.png" alt="" className="h-9 w-9 rounded-lg" />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-bold">Shree Sai Durga</div>
              <div className="truncate text-xs text-white/75">Kirana and General Store</div>
            </div>
          </Link>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <LangSwitch className="mr-1" />
            <HeaderAccountLinks />
            <CartLink />
          </nav>
        </div>
        <DeliverTo />
        {settings && !settings.is_open ? (
          <div className="bg-red-600 px-4 py-1.5 text-center text-sm font-medium">
            The shop is closed right now. You can browse, but ordering is paused.
          </div>
        ) : settings?.announcement ? (
          <div className="bg-accent-400 px-4 py-1.5 text-center text-sm font-medium text-stone-900">
            {settings.announcement}
          </div>
        ) : null}
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-4 sm:pb-10">{children}</main>
      <p className="-mt-16 pb-24 text-center text-[10px] text-stone-400 sm:mt-0 sm:pb-6" data-no-tr>
        Some product photos: Open Food Facts contributors (openfoodfacts.org), CC BY-SA.
      </p>
      <ActiveOrderBar />
      <BottomNav />
      <LiveCatalogRefresh />
    </>
  );
}
