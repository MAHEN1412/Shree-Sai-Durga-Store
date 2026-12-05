import "server-only";
import crypto from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { rupees } from "@/lib/format";

/*
 * Firebase Cloud Messaging (free) — rings the SSD Admin app for every new order,
 * even when the app is closed. Needs three settings from the Firebase service account:
 * FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.
 */

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID ?? "";
const CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL ?? "";
const PRIVATE_KEY = (process.env.FIREBASE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");

export const pushConfigured = () => Boolean(PROJECT_ID && CLIENT_EMAIL && PRIVATE_KEY);

let cached: { token: string; expires: number } | null = null;

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

/** Google OAuth access token for the service account (cached ~55 minutes). */
async function accessToken() {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: CLIENT_EMAIL,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signature = crypto.createSign("RSA-SHA256").update(`${header}.${claims}`).sign(PRIVATE_KEY);
  const jwt = `${header}.${claims}.${b64url(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) throw new Error(`Google token error ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expires: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

/** Sends "New order" to every admin phone. Never throws: an order must not fail because of an alert. */
export async function notifyAdminsOfOrder(orderId: string) {
  if (!pushConfigured()) return;
  try {
    const db = createServiceClient();
    const [{ data: order }, { data: tokens }] = await Promise.all([
      db.from("orders").select("order_no, total, customer_name, payment_mode").eq("id", orderId).single(),
      db.from("push_tokens").select("token"),
    ]);
    if (!order || !tokens?.length) return;

    const title = `🛎️ New order #${order.order_no}`;
    const how = order.payment_mode === "cod" ? "Pay on delivery" : order.payment_mode === "upi" ? "UPI to shop" : order.payment_mode === "wallet" ? "Wallet" : "Paid online";
    const body = `${order.customer_name} · ${rupees(order.total)} · ${how}`;
    const auth = await accessToken();

    await Promise.all(
      tokens.map(async ({ token }) => {
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token,
              notification: { title, body },
              data: { open_path: "/admin/orders", order_id: orderId },
              android: {
                priority: "HIGH",
                notification: { channel_id: "new_orders", sound: "default", tag: orderId },
              },
            },
          }),
        });
        // Phone uninstalled the app or the token changed: forget it.
        if (res.status === 404 || res.status === 400) {
          const text = await res.text();
          if (/UNREGISTERED|INVALID_ARGUMENT|not a valid FCM registration token/i.test(text)) {
            await db.from("push_tokens").delete().eq("token", token);
          }
        }
      }),
    );
  } catch (e) {
    console.error("Push notification failed:", e);
  }
}
