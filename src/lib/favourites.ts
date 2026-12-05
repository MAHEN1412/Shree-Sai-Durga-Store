"use client";

import { useSyncExternalStore } from "react";

/** Favourite products, kept on the phone (no login needed). */
const KEY = "ssd-favs";
let favs: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    favs = JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    favs = [];
  }
}

export const favourites = {
  toggle(id: string) {
    load();
    favs = favs.includes(id) ? favs.filter((x) => x !== id) : [id, ...favs];
    try {
      localStorage.setItem(KEY, JSON.stringify(favs));
    } catch {}
    listeners.forEach((l) => l());
  },
};

const EMPTY: string[] = [];
export function useFavourites(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => (load(), favs),
    () => EMPTY,
  );
}
