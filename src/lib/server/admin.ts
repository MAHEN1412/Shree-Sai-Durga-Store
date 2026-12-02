import "server-only";
import { redirect } from "next/navigation";
import { createServiceClient, getUserAndProfile } from "@/lib/supabase/server";
import { OWNER_PHONES } from "@/lib/supabase/config";

/** For admin pages: sends non-admins away. Returns a Supabase client acting as the admin. */
/** Makes the shop owner's number admin automatically (no SQL needed). */
async function promoteOwner(userId: string, phone: string | null | undefined) {
  if (!phone || !OWNER_PHONES.includes(phone)) return false;
  const { error } = await createServiceClient().from("profiles").update({ role: "admin" }).eq("id", userId);
  return !error;
}

export async function requireAdminPage() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/admin");
  if (profile && profile.role !== "admin" && (await promoteOwner(user.id, profile.phone))) {
    profile.role = "admin";
  }
  // The admin area never shows the shop: a non-admin sees a clear "admin only" page.
  if (profile?.role !== "admin") redirect("/owner-only");
  return { supabase, user, profile };
}

/** For admin server actions: throws instead of redirecting. Row Level Security also blocks non-admins. */
export async function requireAdminAction() {
  const { supabase, user, profile } = await getUserAndProfile();
  if (user && profile && profile.role !== "admin" && (await promoteOwner(user.id, profile.phone))) {
    profile.role = "admin";
  }
  if (!user || profile?.role !== "admin") throw new Error("Only the shop admin can do this");
  return supabase;
}
