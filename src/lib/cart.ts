"use client";

import { useSyncExternalStore } from "react";

/** Cart kept on the phone/browser: product id → quantity, plus the coupon typed in. */
export type CartState = { items: Record<string, number>; coupon: string };

const KEY = "ssd-cart-v1";
const EMPTY: CartState = { items: {}, coupon: "" };
let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    state = EMPTY;
  }
}

function save(next: CartState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: cart still works for this visit */
  }
  listeners.forEach((l) => l());
}

export const cart = {
  get() {
    load();
    return state;
  },
  setQty(productId: string, qty: number) {
    load();
    const items = { ...state.items };
    if (qty <= 0) delete items[productId];
    else items[productId] = Math.min(qty, 100);
    save({ ...state, items });
  },
  add(productId: string, by = 1) {
    cart.setQty(productId, (cart.get().items[productId] ?? 0) + by);
  },
  setCoupon(coupon: string) {
    load();
    save({ ...state, coupon });
  },
  clear() {
    save(EMPTY);
  },
};

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartState {
  return useSyncExternalStore(subscribe, cart.get, () => EMPTY);
}

export function cartCount(c: CartState) {
  return Object.values(c.items).reduce((a, b) => a + b, 0);
}
