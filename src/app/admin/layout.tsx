import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { AdminNav } from "@/components/admin/AdminNav";
import { NewOrderAlerts } from "@/components/admin/NewOrderAlerts";
import { getAppKind } from "@/lib/server/appKind";

export const metadata = { title: { default: "Admin", template: "%s · Admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  const inAdminApp = (await getAppKind()) === "admin";
  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="sticky top-0 z-30 bg-stone-900 text-white md:h-screen md:w-56 md:shrink-0 print:hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          <img src="/icons/icon-192.png" alt="" className="h-8 w-8 rounded-lg" />
          <div className="leading-tight">
            <div className="text-sm font-bold">SSD Kirana</div>
            <div className="text-xs text-white/60">Shop admin</div>
          </div>
          {inAdminApp ? (
            <form action="/auth/signout" method="post" className="ml-auto md:hidden">
              <button className="rounded-md px-2 py-1 text-xs text-white/70 hover:bg-white/10">Log out</button>
            </form>
          ) : (
            <Link href="/" className="ml-auto rounded-md px-2 py-1 text-xs text-white/70 hover:bg-white/10 md:hidden">
              View shop ↗
            </Link>
          )}
        </div>
        <AdminNav />
        {!inAdminApp && (
          <Link href="/" className="mx-3 mt-4 hidden rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 md:block">
            View shop ↗
          </Link>
        )}
        <form action="/auth/signout" method="post" className="mx-3 mt-1 hidden md:block">
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-white/70 hover:bg-white/10">Log out</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6 print:p-0">
        <NewOrderAlerts />
        {children}
      </main>
    </div>
  );
}
