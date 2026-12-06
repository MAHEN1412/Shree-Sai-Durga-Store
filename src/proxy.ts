import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { adminAppAllows, appKindFromUserAgent } from "@/lib/appKind";

// Keeps the Supabase login session fresh and sends logged-out visitors to /login
// when they open checkout, their orders, or the admin panel.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const app = appKindFromUserAgent(request.headers.get("user-agent"));

  // The two Android apps are kept separate:
  // SSD Admin shows only the admin panel; SSD Kirana (customers) never shows it.
  if (app === "admin" && !adminAppAllows(path)) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  if (app === "customer" && (path === "/admin" || path.startsWith("/admin/") || path === "/owner-only" || path === "/admin-login")) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  // The admin app has its own dark login screen.
  if (app === "admin" && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin-login";
    return NextResponse.rewrite(url);
  }

  const needsLogin = ["/checkout", "/orders", "/admin", "/account", "/wallet"].some(
    (p) => path === p || path.startsWith(p + "/"),
  );
  // Public pages (shop, cart, login) skip the login check entirely, so they are
  // served straight from the cache: much faster.
  if (!needsLogin) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Refreshes the login if needed; checks the token locally (fast).
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? { id: data.claims.sub } : null;

  if (!user) {
    const url = request.nextUrl.clone();
    // Admin pages get the dark SSD Admin login, never the shop's login.
    url.pathname = path === "/admin" || path.startsWith("/admin/") ? "/admin-login" : "/login";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/razorpay/webhook|icons|sw.js|manifest.webmanifest|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)",
  ],
};
