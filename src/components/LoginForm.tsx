"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions";
import { btn, field, Label } from "./ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-pine-ink p-12 text-white lg:flex">
        <p className="font-display text-xl font-bold tracking-tight">
          Rechnung<span className="text-pine-bright">Plus</span>
        </p>
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight">
            Rechnungen, die
            <br />
            das Gesetz erfüllen.
          </h1>
          <p className="mt-4 max-w-sm text-white/60">
            XRechnung und ZUGFeRD auf Knopfdruck — konform zur E-Rechnungspflicht,
            mit Versand, Zahlungs-Tracking und KI-Unterstützung.
          </p>
        </div>
        <p className="font-mono text-xs text-white/40">E-Rechnung für den deutschen Mittelstand</p>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, #7f9dff 0%, transparent 70%)" }} />
      </div>

      <div className="flex flex-1 items-center justify-center p-8">
        <form action={action} className="w-full max-w-sm">
          <p className="mb-8 font-display text-xl font-bold lg:hidden">
            Rechnung<span className="text-pine">Plus</span>
          </p>
          <h2 className="font-display text-2xl font-semibold">Anmelden</h2>
          <p className="mb-8 mt-1 text-sm text-muted">Willkommen zurück.</p>
          <label className="block">
            <Label>E-Mail</Label>
            <input name="email" type="email" required autoComplete="email" className={field} placeholder="name@firma.de" />
          </label>
          <label className="mt-4 block">
            <Label>Passwort</Label>
            <input name="password" type="password" required autoComplete="current-password" className={field} />
          </label>
          {state?.error && <p className="mt-4 rounded-xl bg-red-soft px-4 py-2.5 text-sm font-medium text-red">{state.error}</p>}
          <button className={`${btn.primary} mt-6 w-full`} disabled={pending}>
            {pending ? "Wird angemeldet …" : "Anmelden"}
          </button>
        </form>
      </div>
    </div>
  );
}
