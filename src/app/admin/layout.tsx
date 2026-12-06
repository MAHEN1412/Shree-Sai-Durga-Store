import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { AdminBottomNav, AdminSidebarNav } from "@/components/admin/AdminNav";
import { NewOrderAlerts } from "@/components/admin/NewOrderAlerts";
import { getAppKind } from "@/lib/server/appKind";
import { headers } from "next/headers";
import { appBuildFromUserAgent } from "@/lib/appKind";
import { LangSwitch } from "@/components/LangSwitch";
import { AutoCatalogSetup } from "@/components/admin/AutoCatalogSetup";

export const metadata = { title: { default: "Admin", template: "%s · Admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile, isSuper, supabase } = await requireAdminPage();
  // Full catalogue not in the shop yet? It is added automatically (under this admin's login).
  const { count: catalogueCats } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("name", "Personal Care & Hygiene");
  const inAdminApp = (await getAppKind()) === "admin";
  const appBuild = appBuildFromUserAgent((await headers()).get("user-agent"));

  return (
    <div className="admin-theme flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="sticky top-0 z-30 bg-slate-900 text-white md:h-screen md:w-60 md:shrink-0 print:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-lg">🛡️</div>
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-bold">SSD Admin</div>
            <div className="truncate text-xs text-slate-400">
              {profile.full_name || "Admin"} · {isSuper ? "Super admin" : "Admin"}
              {appBuild > 0 && ` · app v1.0.${appBuild}`}
            </div>
          </div>
          <LangSwitch className="ml-auto text-slate-200 md:hidden" />
          <div className="flex items-center gap-1 md:hidden">
            {!inAdminApp && (
              <Link href="/" className="rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/10">
                Shop ↗
              </Link>
            )}
            <form action="/auth/signout?to=admin" method="post">
              <button className="rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/10">Log out</button>
            </form>
          </div>
        </div>
        <AdminSidebarNav isSuper={isSuper} />
        <div className="mt-4 hidden space-y-1 px-3 md:block">
          <LangSwitch className="mx-3 mb-2 text-slate-200" />
          {!inAdminApp && (
            <Link href="/" className="block rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-white/10">
              View shop ↗
            </Link>
          )}
          <form action="/auth/signout?to=admin" method="post">
            <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-400 hover:bg-white/10">Log out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 pb-24 md:p-6 md:pb-6 print:p-0">
        {!catalogueCats && <AutoCatalogSetup />}
        <NewOrderAlerts />
        {children}
      </main>
      <AdminBottomNav isSuper={isSuper} />
    </div>
  );
}
