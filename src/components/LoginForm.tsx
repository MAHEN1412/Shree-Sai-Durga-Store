"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isValidPin, loginEmail, normalizePhone, pinPassword } from "@/lib/phoneAuth";

export function LoginForm({ next, shopPhone }: { next: string; shopPhone: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const p = normalizePhone(phone);
    if (!p) return setError("Enter a valid 10-digit mobile number");
    if (!isValidPin(pin)) return setError("PIN must be 4 to 6 digits");
    if (mode === "signup") {
      if (!name.trim()) return setError("Please enter your name");
      if (pin !== pin2) return setError("The two PINs don't match");
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone: p, pin }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) setMode("login");
          throw new Error(data.error ?? "Could not create account");
        }
      }
      const { error } = await createClient().auth.signInWithPassword({
        email: loginEmail(p),
        password: pinPassword(p, pin),
      });
      if (error) {
        throw new Error(
          /invalid/i.test(error.message) ? "Wrong mobile number or PIN. New here? Tap 'Create account'." : error.message,
        );
      }
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const digits = (v: string) => v.replace(/\D/g, "");

  return (
    <div className="mx-auto max-w-sm py-6">
      <div className="card space-y-4 p-6">
        <div className="text-center">
          <img src="/icons/icon-192.png" alt="" className="mx-auto h-14 w-14 rounded-xl" />
          <h1 className="mt-3 text-xl font-bold">{mode === "login" ? "Login" : "Create account"}</h1>
          <p className="text-sm text-stone-500">
            {mode === "login" ? "Use your mobile number and PIN." : "Choose a 4-digit PIN you will remember."}
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-sm font-semibold">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={`rounded-lg py-2 ${mode === m ? "bg-white shadow-sm" : "text-stone-500"}`}
            >
              {m === "login" ? "Login" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <div>
              <label className="label">Your name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="label">Mobile number</label>
            <div className="flex">
              <span className="flex items-center rounded-l-[0.625rem] border border-r-0 border-stone-300 bg-stone-100 px-3 text-sm">+91</span>
              <input
                className="input rounded-l-none"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(digits(e.target.value))}
                placeholder="98765 43210"
              />
            </div>
          </div>
          <div>
            <label className="label">{mode === "login" ? "PIN" : "Choose PIN (4–6 digits)"}</label>
            <input
              className="input tracking-[0.4em]"
              type="password"
              inputMode="numeric"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(digits(e.target.value))}
            />
          </div>
          {mode === "signup" && (
            <div>
              <label className="label">Type PIN again</label>
              <input
                className="input tracking-[0.4em]"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={pin2}
                onChange={(e) => setPin2(digits(e.target.value))}
              />
            </div>
          )}
          {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Login" : "Create account"}
          </button>
        </form>

        {mode === "login" && (
          <p className="text-center text-xs text-stone-500">
            Forgot PIN? Call the shop{shopPhone ? (
              <>
                {" "}at{" "}
                <a className="font-semibold text-brand-700" href={`tel:${shopPhone}`}>
                  {shopPhone}
                </a>
              </>
            ) : null}{" "}
            and we will reset it.
          </p>
        )}
      </div>
    </div>
  );
}
