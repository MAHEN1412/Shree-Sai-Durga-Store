import "server-only";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/supabase/server";

/** For admin pages: sends non-admins away. Returns a Supabase client acting as the admin. */
export async function requireAdminPage() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/admin");
  // The admin area never shows the shop: a non-admin sees a clear "admin only" page.
  if (profile?.role !== "admin") redirect("/owner-only");
  return { supabase, user, profile };
}

/** For admin server actions: throws instead of redirecting. Row Level Security also blocks non-admins. */
export async function requireAdminAction() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user || profile?.role !== "admin") throw new Error("Only the shop admin can do this");
  return supabase;
}
