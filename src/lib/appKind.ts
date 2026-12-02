/**
 * Which app is showing the page. The Android apps add "SSDKiranaApp/admin" or
 * "SSDKiranaApp/customer" to their user agent (see android/…/MainActivity.java).
 */
export type AppKind = "admin" | "customer" | "web";

export function appKindFromUserAgent(ua: string | null | undefined): AppKind {
  if (!ua) return "web";
  if (ua.includes("SSDKiranaApp/admin")) return "admin";
  if (ua.includes("SSDKiranaApp/customer")) return "customer";
  return "web";
}

/** Pages the admin app may open; everything else goes to the admin panel. */
export function adminAppAllows(path: string) {
  return ["/admin", "/admin-login", "/login", "/owner-only", "/api", "/auth", "/download"].some((p) => path === p || path.startsWith(p + "/"));
}

/** App build number from the user agent ("SSDKiranaApp/admin/5" → 5). Old apps send none → 0. */
export function appBuildFromUserAgent(ua: string | null | undefined): number {
  const m = ua?.match(/SSDKiranaApp\/(?:admin|customer)(?:\/(\d+))?/);
  return m ? Number(m[1] ?? 0) : -1; // -1 = not the Android app
}
