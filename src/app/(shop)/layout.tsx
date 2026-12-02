import Link from "next/link";
import { createClient, getUserAndProfile } from "@/lib/supabase/server";
import { CartLink, BottomNav } from "@/components/ShopNav";
import type { Settings } from "@/lib/types";
import { getAppKind } from "@/lib/server/appKind";
import { LiveCatalogRefresh } from "@/components/LiveCatalogRefresh";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Load the shop settings at the same time as the login check (saves a round trip).
  const [{ user, profile }, app, settingsRes] = await Promise.all([
    getUserAndProfile(),
    getAppKind(),
    createClient().then((sb) => sb.from("settings").select("*").eq("id", 1).single<Settings>()),
  ]);

  // SSD Admin app: only its login screen is shown here, without the shop's menus.
  if (app === "admin") {
    return (
      <>
        <header className="bg-slate-900 px-4 py-3 text-white">
          <div className="mx-auto flex max-w-5xl items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">🛡️</div>
            <div className="leading-tight">
              <div className="text-sm font-bold">SSD Admin</div>
              <div className="text-xs text-white/60">Shop owner login</div>
            </div>
          </div>
        </header>
        <main className="admin-theme w-full flex-1 px-4 pb-10 pt-4">{children}</main>
      </>
    );
  }

  const settings = settingsRes.data;
  // The customer app never shows the admin button, even to the owner.
  const isAdmin = (profile?.role === "admin" || profile?.role === "super_admin") && app !== "customer";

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
            {isAdmin && (
              <Link href="/admin" className="rounded-lg bg-accent-400 px-3 py-1.5 font-semibold text-stone-900">
                Admin
              </Link>
            )}
            <Link href="/orders" className="hidden rounded-lg px-3 py-1.5 hover:bg-white/10 sm:block">
              My orders
            </Link>
            {user ? (
              <Link href="/account" className="hidden rounded-lg px-3 py-1.5 hover:bg-white/10 sm:block">
                Account
              </Link>
            ) : (
              <Link href="/login" className="rounded-lg px-3 py-1.5 hover:bg-white/10">
                Login
              </Link>
            )}
            <CartLink />
          </nav>
        </div>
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
      <BottomNav loggedIn={!!user} />
      <LiveCatalogRefresh />
    </>
  );
}
