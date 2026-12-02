import { requireSuperAdminPage } from "@/lib/server/admin";
import { SettingsForm } from "@/components/admin/SettingsForm";
import type { Settings } from "@/lib/types";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase } = await requireSuperAdminPage();
  const { data: settings } = await supabase.from("settings").select("*").eq("id", 1).single<Settings>();
  if (!settings) return <p>Settings row missing — run supabase/schema.sql again.</p>;
  return <SettingsForm settings={settings} />;
}
