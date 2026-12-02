"use client";

import { useEffect, useState } from "react";
import { appBuildFromUserAgent } from "@/lib/appKind";

/** Inside the Android apps: offers the newer version when one is published. */
export function AppUpdateBanner() {
  const [update, setUpdate] = useState<{ url: string; version: string } | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    const mine = appBuildFromUserAgent(ua);
    if (mine < 0) return; // not in the app
    const isAdmin = ua.includes("SSDKiranaApp/admin");
    fetch("/api/app-version")
      .then((r) => r.json())
      .then((r: { build: number; version: string; adminUrl: string; customerUrl: string }) => {
        if (r.build && r.build > mine) setUpdate({ url: isAdmin ? r.adminUrl : r.customerUrl, version: r.version });
      })
      .catch(() => {});
  }, []);

  if (!update) return null;
  return (
    <a
      href={update.url}
      className="sticky top-0 z-[60] block bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white print:hidden"
    >
      ⬆️ New app version {update.version} is ready. Tap to download, then open it to install.
    </a>
  );
}
