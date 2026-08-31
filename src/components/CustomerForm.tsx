"use client";
import { useActionState } from "react";
import { saveCustomerAction } from "@/lib/actions";
import { btn, field, Label } from "./ui";
import type { Customer } from "@/lib/db";

export function CustomerForm({ customer }: { customer?: Customer }) {
  const [state, action, pending] = useActionState(saveCustomerAction, null);
  const c = customer;
  return (
    <form action={action} className="max-w-2xl space-y-6">
      {c && <input type="hidden" name="id" value={c.id} />}
      <section className="rounded-2xl border border-line bg-card p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><Label>Name / Firma *</Label><input name="name" required defaultValue={c?.name} className={field} /></label>
          <label><Label>Kundennummer</Label><input name="number" defaultValue={c?.number ?? ""} className={`${field} font-mono`} /></label>
          <label><Label>Ansprechpartner</Label><input name="contact" defaultValue={c?.contact ?? ""} className={field} /></label>
          <label><Label>E-Mail</Label><input name="email" type="email" defaultValue={c?.email ?? ""} className={field} /></label>
          <label><Label>Land</Label><input name="country" defaultValue={c?.country ?? "DE"} className={field} /></label>
          <label className="sm:col-span-2"><Label>Straße &amp; Nr.</Label><input name="street" defaultValue={c?.street ?? ""} className={field} /></label>
          <label><Label>PLZ</Label><input name="zip" defaultValue={c?.zip ?? ""} className={field} /></label>
          <label><Label>Ort</Label><input name="city" defaultValue={c?.city ?? ""} className={field} /></label>
          <label><Label>USt-IdNr.</Label><input name="vat_id" defaultValue={c?.vat_id ?? ""} className={`${field} font-mono`} placeholder="DE…" /></label>
          <label><Label>Leitweg-ID (B2G)</Label><input name="leitweg_id" defaultValue={c?.leitweg_id ?? ""} className={`${field} font-mono`} /></label>
          <label className="sm:col-span-2"><Label>Notiz</Label><textarea name="notes" rows={2} defaultValue={c?.notes ?? ""} className={field} /></label>
        </div>
      </section>
      {state?.error && <p className="rounded-xl bg-red-soft px-4 py-2.5 text-sm font-medium text-red">{state.error}</p>}
      <button className={btn.primary} disabled={pending}>{pending ? "Wird gespeichert …" : "Speichern"}</button>
    </form>
  );
}
