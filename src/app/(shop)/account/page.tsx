import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/supabase/server";
import { displayPhone } from "@/lib/phoneAuth";
import { getAppKind } from "@/lib/server/appKind";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/account");
  const showAdmin = (profile?.role === "admin" || profile?.role === "super_admin") && (await getAppKind()) !== "customer";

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
        <Link href="/wallet" className="block px-5 py-3 font-medium">
          👛 Wallet &amp; khata
        </Link>
        <Link href="/download" className="block px-5 py-3 font-medium">
          📲 Get the app / share with friends
        </Link>
        {showAdmin && (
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
