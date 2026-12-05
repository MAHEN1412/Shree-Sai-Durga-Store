"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartCount, useCart } from "@/lib/cart";
import { useSession } from "@/lib/useSession";

export function CartLink() {
  const count = cartCount(useCart());
  return (
    <Link href="/cart" className="relative rounded-lg px-3 py-1.5 hover:bg-white/10" aria-label="Cart">
      <span className="text-lg">🛒</span>
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-accent-400 px-1 text-center text-xs font-bold text-stone-900">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Header links that depend on who is logged in (worked out in the browser). */
export function HeaderAccountLinks() {
  const s = useSession();
  const isAdmin = (s.role === "admin" || s.role === "super_admin") && !s.inCustomerApp;
  return (
    <>
      {isAdmin && (
        <Link href="/admin" className="rounded-lg bg-accent-400 px-3 py-1.5 font-semibold text-stone-900">
          Admin
        </Link>
      )}
      <Link href="/orders" className="hidden rounded-lg px-3 py-1.5 hover:bg-white/10 sm:block">
        My orders
      </Link>
      {s.loggedIn ? (
        <Link href="/account" className="hidden rounded-lg px-3 py-1.5 hover:bg-white/10 sm:block">
          Account
        </Link>
      ) : (
        <Link href="/login" className={`rounded-lg px-3 py-1.5 hover:bg-white/10 ${s.ready ? "" : "invisible"}`}>
          Login
        </Link>
      )}
    </>
  );
}

/** Bottom tab bar on phones, like a native app. */
export function BottomNav() {
  const path = usePathname();
  const count = cartCount(useCart());
  const { loggedIn } = useSession();
  const tabs = [
    { href: "/", label: "Home", icon: "🏠" },
    { href: "/categories", label: "Categories", icon: "🗂️" },
    { href: "/favourites", label: "Favourites", icon: "❤️" },
    { href: "/cart", label: "Cart", icon: "🛒", badge: count },
    { href: loggedIn ? "/account" : "/login", label: loggedIn ? "Account" : "Login", icon: "👤" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
      {tabs.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href) || (t.href === "/categories" && path.startsWith("/products"));
        return (
          <Link
            key={t.label}
            href={t.href}
            className={`relative flex flex-col items-center py-2 text-xs ${active ? "font-semibold text-brand-700" : "text-stone-500"}`}
          >
            <span className="text-xl leading-none">{t.icon}</span>
            {t.label}
            {!!t.badge && (
              <span className="absolute right-[22%] top-1 min-w-4 rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
                {t.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** "Deliver to" line under the header. */
export function DeliverTo() {
  const s = useSession();
  if (!s.ready) return <div className="h-7" />;
  return (
    <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 pb-2">
      <Link href={s.loggedIn ? "/account" : "/login"} className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-white/85">
        <span>📍</span>
        <span className="font-semibold">Deliver to</span>
        <span className="min-w-0 truncate">{s.address ?? (s.loggedIn ? "Add your address at checkout" : "Log in to set your address")}</span>
        <span>›</span>
      </Link>
      {s.loggedIn && s.wallet != null && (
        <Link
          href="/wallet"
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${s.wallet < 0 ? "bg-red-600 text-white" : "bg-white text-brand-800"}`}
        >
          👛 {s.wallet < 0 ? "−" : ""}₹{Math.abs(s.wallet).toLocaleString("en-IN")}
        </Link>
      )}
    </div>
  );
}
