import { LoginForm } from "@/components/LoginForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only allow redirects inside this site.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const supabase = await createClient();
  const { data: settings } = await supabase.from("settings").select("shop_phone").eq("id", 1).maybeSingle();
  return <LoginForm next={safeNext} shopPhone={settings?.shop_phone ?? null} />;
}
