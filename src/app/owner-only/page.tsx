import { getUserAndProfile } from "@/lib/supabase/server";
import { displayPhone } from "@/lib/phoneAuth";
import { getAppKind } from "@/lib/server/appKind";

export const metadata = { title: "Shop owner only" };

/** Shown in the SSD Admin app when the logged-in number is not the shop admin. */
export default async function OwnerOnlyPage() {
  const { profile } = await getUserAndProfile();
  const inAdminApp = (await getAppKind()) === "admin";
  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-stone-900 p-6">
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 text-center">
        <img src="/icons/icon-192.png" alt="" className="mx-auto h-14 w-14 rounded-xl" />
        <h1 className="text-xl font-bold">Admin panel is only for the shop owner</h1>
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
        <p className="rounded-lg bg-amber-50 p-2 text-left text-xs text-amber-900">
          Shop owner? Make this number the admin once in Supabase → SQL Editor:
          <br />
          <code className="break-all">
            update public.profiles set role = &apos;admin&apos; where phone = &apos;{profile?.phone ?? "91XXXXXXXXXX"}&apos;;
          </code>
          <br />
          Then reload this page.
        </p>
        <a href="/admin" className="btn btn-primary w-full py-3">I&apos;m now admin — open admin panel</a>
        <form action="/auth/signout" method="post">
          <button className="btn btn-outline w-full">Log out and use another number</button>
        </form>
        {!inAdminApp && (
          <a href="/" className="block text-sm text-stone-500">
            Go to the shop instead
          </a>
        )}
      </div>
    </div>
  );
}
