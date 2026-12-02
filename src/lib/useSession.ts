"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";

/** Login state for the shop header, read in the browser (keeps the shop page cacheable). */
type SessionState = { ready: boolean; loggedIn: boolean; role: string | null; inCustomerApp: boolean };

let state: SessionState = { ready: false, loggedIn: false, role: null, inCustomerApp: false };
const listeners = new Set<() => void>();
let started = false;

function set(next: Partial<SessionState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

async function loadRole(userId: string | undefined) {
  if (!userId) return set({ ready: true, loggedIn: false, role: null });
  const { data } = await createClient().from("profiles").select("role").eq("id", userId).maybeSingle();
  set({ ready: true, loggedIn: true, role: data?.role ?? "customer" });
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  set({ inCustomerApp: navigator.userAgent.includes("SSDKiranaApp/customer") });
  const supabase = createClient();
  supabase.auth.getSession().then(({ data }) => loadRole(data.session?.user.id));
  supabase.auth.onAuthStateChange((_e, session) => {
    loadRole(session?.user.id);
  });
}

export function useSession(): SessionState {
  useEffect(start, []);
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}
