"use client";

import { TE, TE_PATTERNS } from "./te";

export type Lang = "en" | "te";
const KEY = "ssd-lang";

export function getLang(): Lang {
  try {
    return localStorage.getItem(KEY) === "te" ? "te" : "en";
  } catch {
    return "en";
  }
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  location.reload();
}

/** Runs in <head> before the page shows, so Telugu users don't see English flash. */
export const LANG_BOOT_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="te"){var h=document.documentElement;h.lang="te";h.dataset.lang="te";setTimeout(function(){h.dataset.tr="1"},2500)}}catch(e){}`;

// ── Translation lookup ──
const esc = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
const PATTERNS: [RegExp, string][] = TE_PATTERNS.map(([en, te]) => [
  new RegExp("^" + esc(en).replace(/\\?\{\\?\}|\{\}/g, "(.+?)") + "$"),
  te,
]);
const EDGE = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u;

function exact(s: string): string | undefined {
  if (TE[s] !== undefined) return TE[s];
  const m = s.match(EDGE); // "← Orders", "Saved ✓", "📦 Stock"
  if (m && (m[1] || m[3]) && m[2] && TE[m[2]] !== undefined) return m[1] + TE[m[2]] + m[3];
}

export function translate(core: string): string | undefined {
  const hit = exact(core);
  if (hit !== undefined) return hit;
  for (const [re, te] of PATTERNS) {
    const m = core.match(re);
    if (m && !m.slice(1).some((g) => g.includes("·"))) return te.replace(/\{(\d)\}/g, (_, i) => exact(m[Number(i) + 1]) ?? m[Number(i) + 1]);
  }
}

/** Keeps spaces around the text. */
export function tr(s: string): string {
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  if (!/\p{L}/u.test(m[2])) return s;
  const core = m[2].replace(/\s+/g, " ");
  let t = translate(core);
  // "1 kg · sell ₹120 · cost ₹98": translate each part
  if (t === undefined && core.includes("·")) {
    const parts = core.split(/(\s*·\s*)/);
    const done = parts.map((p) => (/\p{L}/u.test(p) ? translate(p.trim()) ?? p : p));
    if (done.some((d, i) => d !== parts[i])) t = done.join("");
  }
  return t === undefined ? s : m[1] + t + m[3];
}

// ── Applying to the page ──
const original = new WeakMap<Node, string>();
const written = new WeakMap<Node, string>();
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "NOSCRIPT", "CODE"]);
const ATTRS = ["placeholder", "title", "aria-label"];

function orig(n: Node): string {
  const v = n.nodeValue ?? "";
  if (written.get(n) !== v) original.set(n, v); // React (or the page) changed it: new English text
  return original.get(n) ?? v;
}
function write(n: Node, v: string) {
  written.set(n, v);
  if (n.nodeValue !== v) n.nodeValue = v;
}
function skipped(el: Element | null): boolean {
  return !el || SKIP.has(el.tagName) || !!el.closest("[data-no-tr],[contenteditable=true]");
}

function doElementText(el: Element) {
  if (skipped(el)) return;
  const texts: Node[] = [];
  let onlyText = true;
  el.childNodes.forEach((c) => {
    if (c.nodeType === 3) texts.push(c);
    else if (c.nodeType === 1) onlyText = false;
  });
  if (!texts.length) return;
  // "Only {n} left" arrives as several text pieces: translate them as one sentence when possible.
  if (onlyText && texts.length > 1) {
    const whole = texts.map(orig).join("");
    const t = tr(whole);
    if (t !== whole) {
      texts.forEach((n, i) => write(n, i === 0 ? t : ""));
      return;
    }
  }
  texts.forEach((n) => write(n, tr(orig(n))));
}

function doAttrs(el: Element) {
  if (el.closest("[data-no-tr]")) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const key = `data-en-${a}`;
    const en = el.getAttribute(key) && el.getAttribute(`data-te-${a}`) === v ? el.getAttribute(key)! : v;
    const t = tr(en);
    if (t !== v) {
      el.setAttribute(key, en);
      el.setAttribute(`data-te-${a}`, t);
      el.setAttribute(a, t);
    }
  }
}

function doTree(root: Node) {
  if (root.nodeType === 3) {
    if (root.parentElement) doElementText(root.parentElement);
    return;
  }
  if (root.nodeType !== 1) return;
  const el = root as Element;
  doElementText(el);
  doAttrs(el);
  el.querySelectorAll("*").forEach((e) => {
    doElementText(e);
    doAttrs(e);
  });
}

function doTitle() {
  const t = document.title;
  const parts = t.split(" · ").map((p) => tr(p));
  const nt = parts.join(" · ");
  if (nt !== t) document.title = nt;
}

let started = false;
export function startTranslating() {
  if (started || getLang() !== "te") return;
  started = true;

  const w = window as unknown as Record<string, (m?: string, d?: string) => unknown>;
  for (const f of ["alert", "confirm", "prompt"]) {
    const real = w[f].bind(window);
    w[f] = (m?: string, d?: string) => real(m == null ? m : tr(String(m)), d);
  }

  doTree(document.body);
  doTitle();
  document.documentElement.dataset.tr = "1";

  let queue = new Set<Node>();
  let scheduled = false;
  const flush = () => {
    scheduled = false;
    const q = queue;
    queue = new Set();
    q.forEach((n) => n.isConnected && doTree(n));
    doTitle();
  };
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") queue.add(m.target);
      else if (m.type === "attributes") queue.add(m.target);
      else {
        queue.add(m.target);
        m.addedNodes.forEach((n) => queue.add(n));
      }
    }
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(flush);
    }
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });
}
