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
  return ["/admin", "/admin-login", "/login", "/owner-only", "/api", "/auth"].some((p) => path === p || path.startsWith(p + "/"));
}
