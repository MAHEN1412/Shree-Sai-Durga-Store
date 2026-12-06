import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Log out. From the admin (?to=admin) you land on the admin login; from the shop, on the shop. */
export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const toAdmin = new URL(request.url).searchParams.get("to") === "admin";
  return NextResponse.redirect(new URL(toAdmin ? "/admin-login" : "/", request.url), { status: 303 });
}
