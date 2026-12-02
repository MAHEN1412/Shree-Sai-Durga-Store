"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartCount, useCart } from "@/lib/cart";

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

/** Bottom tab bar on phones, like a native app. */
export function BottomNav({ loggedIn }: { loggedIn: boolean }) {
  const path = usePathname();
  const count = cartCount(useCart());
  const tabs = [
    { href: "/", label: "Shop", icon: "🏪" },
    { href: "/cart", label: "Cart", icon: "🛒", badge: count },
    { href: "/orders", label: "Orders", icon: "📦" },
    { href: loggedIn ? "/account" : "/login", label: loggedIn ? "Account" : "Login", icon: "👤" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden">
      {tabs.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`relative flex flex-col items-center py-2 text-xs ${active ? "font-semibold text-brand-700" : "text-stone-500"}`}
          >
            <span className="text-xl leading-none">{t.icon}</span>
            {t.label}
            {!!t.badge && (
              <span className="absolute right-[28%] top-1 min-w-4 rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
                {t.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
