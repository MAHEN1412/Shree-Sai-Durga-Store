"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Item = { href: string; label: string; icon: string; superOnly?: boolean };

const MAIN: Item[] = [
  { href: "/admin", label: "Home", icon: "📊" },
  { href: "/admin/orders", label: "Orders", icon: "📦" },
  { href: "/admin/products", label: "Products", icon: "🏷️" },
  { href: "/admin/inventory", label: "Stock", icon: "📋" },
];
const MORE: Item[] = [
  { href: "/admin/wallet", label: "Wallet & khata", icon: "👛" },
  { href: "/admin/pricelist", label: "Price list", icon: "₹" },
  { href: "/admin/photos", label: "Photos", icon: "📷" },
  { href: "/admin/reports", label: "Reports", icon: "📈" },
  { href: "/admin/offers", label: "Offers", icon: "🎁" },
  { href: "/admin/customers", label: "Customers", icon: "👥" },
  { href: "/admin/categories", label: "Categories", icon: "🗂️" },
  { href: "/download", label: "Share app", icon: "📲" },
  { href: "/admin/team", label: "Team (admins)", icon: "🛡️", superOnly: true },
  { href: "/admin/settings", label: "Shop settings", icon: "⚙️", superOnly: true },
];

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

/** Desktop: left sidebar with everything. */
export function AdminSidebarNav({ isSuper }: { isSuper: boolean }) {
  const path = usePathname();
  const items = [...MAIN, ...MORE].filter((i) => !i.superOnly || isSuper);
  return (
    <nav className="hidden flex-col gap-1 px-3 md:flex">
      {items.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
            isActive(path, l.href) ? "bg-indigo-500 font-semibold text-white" : "text-slate-300 hover:bg-white/10"
          }`}
        >
          <span>{l.icon}</span>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Phone: app-style bottom tabs + a "More" sheet. */
export function AdminBottomNav({ isSuper }: { isSuper: boolean }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const moreItems = MORE.filter((i) => !i.superOnly || isSuper);
  const moreActive = moreItems.some((i) => isActive(path, i.href));

  return (
    <>
      {more && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMore(false)}>
          <div
            className="absolute inset-x-0 bottom-16 mx-3 grid grid-cols-3 gap-2 rounded-2xl bg-white p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {moreItems.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMore(false)}
                className={`flex flex-col items-center gap-1 rounded-xl p-3 text-center text-xs font-medium ${
                  isActive(path, l.href) ? "bg-indigo-50 text-indigo-700" : "text-slate-700"
                }`}
              >
                <span className="text-2xl">{l.icon}</span>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        {MAIN.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            onClick={() => setMore(false)}
            className={`flex flex-col items-center py-2 text-[11px] ${
              isActive(path, t.href) && !more ? "font-semibold text-indigo-300" : "text-slate-400"
            }`}
          >
            <span className="text-xl leading-none">{t.icon}</span>
            {t.label}
          </Link>
        ))}
        <button
          onClick={() => setMore(!more)}
          className={`flex flex-col items-center py-2 text-[11px] ${more || moreActive ? "font-semibold text-indigo-300" : "text-slate-400"}`}
        >
          <span className="text-xl leading-none">☰</span>
          More
        </button>
      </nav>
    </>
  );
}
