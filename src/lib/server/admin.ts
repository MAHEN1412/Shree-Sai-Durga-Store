import "server-only";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/supabase/server";
import { getAppKind } from "@/lib/server/appKind";

/** For admin pages: sends non-admins away. Returns a Supabase client acting as the admin. */
export async function requireAdminPage() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/admin");
  if (profile?.role !== "admin") redirect((await getAppKind()) === "admin" ? "/owner-only" : "/?notadmin=1");
  return { supabase, user, profile };
}

/** For admin server actions: throws instead of redirecting. Row Level Security also blocks non-admins. */
export async function requireAdminAction() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user || profile?.role !== "admin") throw new Error("Only the shop admin can do this");
  return supabase;
}
