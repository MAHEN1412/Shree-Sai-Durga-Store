import { getUserAndProfile } from "@/lib/supabase/server";
import { displayPhone } from "@/lib/phoneAuth";

export const metadata = { title: "Shop owner only" };

/** Shown in the SSD Admin app when the logged-in number is not the shop admin. */
export default async function OwnerOnlyPage() {
  const { profile } = await getUserAndProfile();
  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-stone-900 p-6">
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 text-center">
        <img src="/icons/icon-192.png" alt="" className="mx-auto h-14 w-14 rounded-xl" />
        <h1 className="text-xl font-bold">SSD Admin is only for the shop owner</h1>
        <p className="text-sm text-stone-600">
          {profile?.phone ? (
            <>
              You are logged in as <b>{displayPhone(profile.phone)}</b>, which is not an admin number.
            </>
          ) : (
            "This number is not an admin."
          )}{" "}
          To order groceries, please use the <b>SSD Kirana</b> app.
        </p>
        <form action="/auth/signout" method="post">
          <button className="btn btn-primary w-full py-3">Log out and use another number</button>
        </form>
      </div>
    </div>
  );
}
