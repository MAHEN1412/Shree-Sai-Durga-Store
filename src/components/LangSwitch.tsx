"use client";

import { useEffect, useState } from "react";
import { getLang, setLang, type Lang } from "@/lib/i18n/runtime";

/** "తెలుగు" / "English" button. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const [lang, setL] = useState<Lang | null>(null);
  useEffect(() => setL(getLang()), []);
  return (
    <button
      type="button"
      data-no-tr
      onClick={() => setLang(lang === "te" ? "en" : "te")}
      className={`rounded-lg border border-white/30 px-2 py-1 text-xs font-semibold ${lang ? "" : "invisible"} ${className}`}
      aria-label="Language / భాష"
    >
      {lang === "te" ? "English" : "తెలుగు"}
    </button>
  );
}
