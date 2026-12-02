import { requireSuperAdminPage } from "@/lib/server/admin";
import { AddAdminForm, RemoveAdminButton } from "@/components/admin/TeamControls";
import { displayPhone } from "@/lib/phoneAuth";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const { supabase, user } = await requireSuperAdminPage();
  const { data: team } = await supabase
    .from("profiles")
    .select("*")
    .in("role", ["super_admin", "admin"])
    .order("role", { ascending: false })
    .returns<Profile[]>();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-sm text-stone-500">
          Admins can run the shop from the SSD Admin app: orders, products, stock, offers, reports and customers. Only the
          super admin can change shop settings and add or remove admins.
        </p>
      </div>

      <div className="card divide-y divide-stone-100">
        {team?.map((m) => (
          <div key={m.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
              {(m.full_name || "?").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">
                {m.full_name || "No name"} {m.id === user.id && <span className="text-xs font-normal text-stone-400">(you)</span>}
              </div>
              <div className="text-xs text-stone-500">{displayPhone(m.phone)}</div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                m.role === "super_admin" ? "bg-indigo-600 text-white" : "bg-indigo-100 text-indigo-800"
              }`}
            >
              {m.role === "super_admin" ? "Super admin" : "Admin"}
            </span>
            {m.role === "admin" && <RemoveAdminButton userId={m.id} name={m.full_name || "this admin"} />}
          </div>
        ))}
      </div>

      <AddAdminForm />
    </div>
  );
}
