"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Keeps the customer's shop screen up to date: when the admin changes a category,
 * offer or shop setting, the page refreshes by itself. Also refreshes when the
 * app comes back to the screen after a while.
 */
export function LiveCatalogRefresh() {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const refresh = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 600); // many changes at once → one refresh
    };
    const supabase = createClient();
    const channel = supabase.channel("live-catalogue");
    // (products update live inside ShopBrowser and the cart, without reloading the page)
    for (const table of ["categories", "offers", "settings"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
    }
    channel.subscribe();

    let hiddenAt = 0;
    const onVisible = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (Date.now() - hiddenAt > 30_000) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router]);

  return null;
}
