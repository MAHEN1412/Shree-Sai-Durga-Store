import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/supabase/server";
import { displayPhone } from "@/lib/phoneAuth";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/account");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="card p-5">
        <div className="text-lg font-bold">{profile?.full_name || "Customer"}</div>
        <div className="text-sm text-stone-500">{displayPhone(profile?.phone)}</div>
        {profile?.address && (
          <p className="mt-3 text-sm">
            <span className="font-semibold">Saved address:</span> {profile.address}
            {profile.landmark ? `, near ${profile.landmark}` : ""} {profile.pincode}
          </p>
        )}
      </div>
      <div className="card divide-y divide-stone-100">
        <Link href="/orders" className="block px-5 py-3 font-medium">
          📦 My orders
        </Link>
        {profile?.role === "admin" && (
          <Link href="/admin" className="block px-5 py-3 font-medium">
            🛠️ Shop admin panel
          </Link>
        )}
      </div>
      <form action="/auth/signout" method="post">
        <button className="btn btn-outline w-full">Log out</button>
      </form>
    </div>
  );
}
