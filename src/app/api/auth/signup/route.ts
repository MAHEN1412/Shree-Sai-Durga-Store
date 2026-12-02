import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { isValidPin, loginEmail, normalizePhone, pinPassword } from "@/lib/phoneAuth";

/** Explains in plain words if the secret Supabase key on Netlify is missing or is the wrong key. */
function serviceKeyProblem(): string | null {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const fix = " Fix: Netlify → Environment variables → SUPABASE_SERVICE_ROLE_KEY = Supabase 'service_role' key (Legacy API keys tab, starts with eyJ), then Deploys → Trigger deploy.";
  if (!key) return "Setup problem: SUPABASE_SERVICE_ROLE_KEY is empty." + fix;
  if (key.startsWith("sb_publishable_")) return "Setup problem: SUPABASE_SERVICE_ROLE_KEY has the PUBLISHABLE key, not the secret one." + fix;
  if (key.startsWith("eyJ")) {
    try {
      const role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
      if (role !== "service_role") return `Setup problem: SUPABASE_SERVICE_ROLE_KEY is the '${role}' key, not 'service_role'.` + fix;
    } catch {
      return "Setup problem: SUPABASE_SERVICE_ROLE_KEY is not a complete key (copy it again)." + fix;
    }
  }
  return null;
}

/** Safe description of the secret key (type and length only, never the key itself). */
function describeKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const t = key.trim();
  const kind = t.startsWith("sb_secret_") ? "sb_secret" : t.startsWith("sb_publishable_") ? "sb_publishable" : t.startsWith("eyJ") ? "eyJ (JWT)" : t ? "unknown" : "EMPTY";
  const spaces = key !== t ? ", has spaces at start/end" : "";
  return `${kind}, ${t.length} characters${spaces}; URL ${process.env.NEXT_PUBLIC_SUPABASE_URL ?? "missing"}`;
}

/** Creates a customer account from name + mobile + PIN. The app then logs in normally. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { name?: string; phone?: string; pin?: string };
  const name = (body.name ?? "").trim().slice(0, 80);
  const phone = normalizePhone(body.phone ?? "");
  const pin = body.pin ?? "";

  if (!name) return NextResponse.json({ error: "Please enter your name" }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Enter a valid 10-digit mobile number" }, { status: 400 });
  if (!isValidPin(pin)) return NextResponse.json({ error: "PIN must be 4 to 6 digits" }, { status: 400 });

  const keyProblem = serviceKeyProblem();
  if (keyProblem) return NextResponse.json({ error: keyProblem }, { status: 500 });

  const admin = createServiceClient();
  const { error } = await admin.auth.admin.createUser({
    email: loginEmail(phone),
    password: pinPassword(phone, pin),
    email_confirm: true, // no email is ever sent
    user_metadata: { phone, full_name: name },
  });

  if (error) {
    const exists = /already|registered|exists/i.test(error.message);
    if (!exists && /bearer|jwt|apikey|api key|unauthori|invalid.*key/i.test(error.message)) {
      return NextResponse.json({ error: `${error.message}. [Server key: ${describeKey()}]` }, { status: 500 });
    }
    return NextResponse.json(
      { error: exists ? "This mobile number already has an account. Please log in." : error.message },
      { status: exists ? 409 : 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
