"use client";

import { useEffect } from "react";
import { startTranslating } from "@/lib/i18n/runtime";

/** Shows the whole app in Telugu when the user picked it. */
export function LangRuntime() {
  useEffect(() => startTranslating(), []);
  return null;
}
