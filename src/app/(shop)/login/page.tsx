import { LoginForm } from "@/components/LoginForm";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata = { title: "Login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only allow redirects inside this site.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const { data: settings } = await createPublicClient().from("settings").select("shop_phone").eq("id", 1).maybeSingle();
  return <LoginForm next={safeNext} shopPhone={settings?.shop_phone ?? null} />;
}
