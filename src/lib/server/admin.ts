import "server-only";
import { redirect } from "next/navigation";
import { createServiceClient, getUserAndProfile } from "@/lib/supabase/server";
import { OWNER_PHONES } from "@/lib/supabase/config";

export const isAdminRole = (role?: string | null) => role === "admin" || role === "super_admin";

/** The owner's number becomes super admin automatically (no SQL needed). */
async function promoteOwner(userId: string, phone: string | null | undefined, role: string | undefined) {
  if (role === "super_admin" || !phone || !OWNER_PHONES.includes(phone)) return false;
  const { error } = await createServiceClient().from("profiles").update({ role: "super_admin" }).eq("id", userId);
  return !error;
}

async function loadAdmin() {
  const ctx = await getUserAndProfile();
  const { user, profile } = ctx;
  if (user && profile && (await promoteOwner(user.id, profile.phone, profile.role))) profile.role = "super_admin";
  return ctx;
}

/** For admin pages: sends non-admins away. Returns a Supabase client acting as the admin. */
export async function requireAdminPage() {
  const { supabase, user, profile } = await loadAdmin();
  if (!user) redirect("/admin-login?next=/admin");
  // The admin area never shows the shop: a non-admin sees a clear "admin only" page.
  if (!isAdminRole(profile?.role)) redirect("/owner-only");
  return { supabase, user, profile: profile!, isSuper: profile!.role === "super_admin" };
}

/** For pages only the super admin may open (Team, Settings). */
export async function requireSuperAdminPage() {
  const ctx = await requireAdminPage();
  if (!ctx.isSuper) redirect("/admin");
  return ctx;
}

/** For admin server actions: throws instead of redirecting. Row Level Security also blocks non-admins. */
export async function requireAdminAction() {
  const { supabase, user, profile } = await loadAdmin();
  if (!user || !isAdminRole(profile?.role)) throw new Error("Only the shop admin can do this");
  return supabase;
}

export async function requireSuperAdminAction() {
  const { user, profile } = await loadAdmin();
  if (!user || profile?.role !== "super_admin") throw new Error("Only the super admin can do this");
  return { userId: user.id };
}
