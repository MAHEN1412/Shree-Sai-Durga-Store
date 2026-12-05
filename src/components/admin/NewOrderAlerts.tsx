"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { rupees } from "@/lib/format";
import { savePushToken } from "@/app/admin/actions";

type NewOrder = { id: string; order_no: number; total: number; customer_name: string };

declare global {
  interface Window {
    /** Present only inside the Android app (see android/…/MainActivity.java). */
    SSDApp?: { isApp(): boolean; notifyOrder(title: string, body: string): void };
    /** Firebase token of this admin phone, set by the Android admin app when Firebase is set up. */
    __ssdPushToken?: string;
  }
}

/**
 * Listens for new orders while any admin page is open. Rings every few seconds
 * until the admin opens the order, so no order is missed.
 */
export function NewOrderAlerts() {
  const router = useRouter();
  const [queue, setQueue] = useState<NewOrder[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const seen = useRef(new Set<string>());
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const handle = (row: Record<string, unknown>) => {
      if (row.status !== "placed" || seen.current.has(row.id as string)) return;
      seen.current.add(row.id as string);
      const o = row as unknown as NewOrder;
      setQueue((q) => [...q, o]);
      if (window.__ssdPushToken) {
        // Firebase already rings this phone for the order; don't show a second notification.
      } else if (window.SSDApp) {
        // Inside the Android admin app without Firebase: show a phone notification while the app is running.
        window.SSDApp.notifyOrder(`New order #${o.order_no}`, `${o.customer_name} · ${rupees(o.total)}`);
      } else if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`New order #${o.order_no}`, { body: `${o.customer_name} · ${rupees(o.total)}`, icon: "/icons/icon-192.png" });
      }
      router.refresh();
    };
    const channel = supabase
      .channel("admin-orders")
      // place_order() inserts the order and then fills in its totals, so we alert on the
      // UPDATE that carries the total: right away for pay-on-delivery, after payment for online.
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, (p) => {
        const r = p.new;
        if (r.status === "placed" && Number(r.total) > 0 && (r.payment_mode === "online" ? r.payment_status === "paid" : r.payment_status === "unpaid")) {
          handle(r);
        } else {
          router.refresh();
        }
      })
      // A customer says they paid a wallet top-up: ask the shop to check its UPI app.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "wallet_topups" }, (p) => {
        const t = p.new as { amount: number };
        const title = "👛 Wallet top-up to confirm";
        const body = `${rupees(t.amount)} — check your UPI app, then confirm in Wallet & khata`;
        if (window.SSDApp) window.SSDApp.notifyOrder(title, body);
        else if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, icon: "/icons/icon-192.png" });
        router.refresh();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  // Android admin app: register this phone for Firebase order alerts (works even when the app is closed).
  useEffect(() => {
    let sent = "";
    const register = () => {
      const t = window.__ssdPushToken;
      if (t && t !== sent) {
        sent = t;
        savePushToken(t);
      }
    };
    register();
    window.addEventListener("ssd-push-token", register);
    return () => window.removeEventListener("ssd-push-token", register);
  }, []);

  // Ring while there are unopened new orders.
  useEffect(() => {
    if (!queue.length || !soundOn || !audio.current) return;
    const ring = () => {
      const ctx = audio.current!;
      [0, 0.25, 0.5].forEach((t) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.4, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.2);
      });
    };
    ring();
    const timer = setInterval(ring, 5000);
    return () => clearInterval(timer);
  }, [queue.length, soundOn]);

  function enableSound() {
    audio.current ??= new AudioContext();
    audio.current.resume();
    setSoundOn(true);
    if (!window.SSDApp && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
  }

  return (
    <>
      {!soundOn && (
        <button
          onClick={enableSound}
          className="mb-4 flex w-full items-center justify-between gap-2 rounded-xl bg-accent-400 px-4 py-2.5 text-left text-sm font-semibold text-stone-900 print:hidden"
        >
          <span>🔔 Tap here to turn on new-order sound</span>
        </button>
      )}
    <div className="fixed bottom-4 right-4 z-50 flex max-w-xs flex-col items-end gap-2 print:hidden">
      {queue.map((o) => (
        <Link
          key={o.id}
          href={`/admin/orders?open=${o.id}`}
          onClick={() => setQueue((q) => q.filter((x) => x.id !== o.id))}
          className="w-72 animate-pulse rounded-xl bg-brand-700 p-3 text-white shadow-xl"
        >
          <div className="font-bold">🛎️ New order #{o.order_no}</div>
          <div className="text-sm text-white/85">
            {o.customer_name} · {rupees(o.total)} — tap to open
          </div>
        </Link>
      ))}
    </div>
    </>
  );
}
