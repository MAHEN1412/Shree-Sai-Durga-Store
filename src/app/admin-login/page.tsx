import { LoginForm } from "@/components/LoginForm";
import { createPublicClient } from "@/lib/supabase/public";
import { LangSwitch } from "@/components/LangSwitch";

export const metadata = { title: "Admin login" };

/** Login screen of the SSD Admin app (its own dark look, no shop menus). */
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/admin") ? next : "/admin";
  const { data: settings } = await createPublicClient().from("settings").select("shop_phone").eq("id", 1).maybeSingle();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-slate-900">
      <header className="px-4 py-3 text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">🛡️</div>
          <div className="leading-tight">
            <div className="text-sm font-bold">SSD Admin</div>
            <div className="text-xs text-white/60">Shop owner login</div>
          </div>
          <LangSwitch className="ml-auto" />
        </div>
      </header>
      <main className="admin-theme flex-1 rounded-t-3xl px-4 pb-10 pt-2">
        <LoginForm next={safeNext} shopPhone={settings?.shop_phone ?? null} />
      </main>
    </div>
  );
}
