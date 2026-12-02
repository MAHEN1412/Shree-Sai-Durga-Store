import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { isValidPin, loginEmail, normalizePhone, pinPassword } from "@/lib/phoneAuth";

/** Creates a customer account from name + mobile + PIN. The app then logs in normally. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { name?: string; phone?: string; pin?: string };
  const name = (body.name ?? "").trim().slice(0, 80);
  const phone = normalizePhone(body.phone ?? "");
  const pin = body.pin ?? "";

  if (!name) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Enter a valid 10-digit mobile number" }, { status: 400 });
  if (!isValidPin(pin)) return NextResponse.json({ error: "PIN must be 4 to 6 digits" }, { status: 400 });

  const admin = createServiceClient();
  const { error } = await admin.auth.admin.createUser({
    email: loginEmail(phone),
    password: pinPassword(phone, pin),
    email_confirm: true, // no email is ever sent
    user_metadata: { phone, full_name: name },
  });

  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    return NextResponse.json(
      { error: exists ? "This mobile number already has an account. Please log in." : error.message },
      { status: exists ? 409 : 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
