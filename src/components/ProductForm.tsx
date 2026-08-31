"use client";
import { useActionState } from "react";
import { saveProductAction } from "@/lib/actions";
import { btn, field, Label } from "./ui";
import type { Product } from "@/lib/db";

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProductAction, null);
  const p = product;
  return (
    <form action={action} className="max-w-xl space-y-6">
      {p && <input type="hidden" name="id" value={p.id} />}
      <section className="rounded-2xl border border-line bg-card p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><Label>Bezeichnung *</Label><input name="name" required defaultValue={p?.name} className={field} /></label>
          <label className="sm:col-span-2"><Label>Beschreibung</Label><textarea name="description" rows={2} defaultValue={p?.description ?? ""} className={field} /></label>
          <label><Label>Einheit</Label><input name="unit" defaultValue={p?.unit ?? "Stück"} className={field} /></label>
          <label><Label>Nettopreis (€)</Label><input name="net_price" defaultValue={p?.net_price ?? "0"} className={`${field} font-mono`} /></label>
          <label>
            <Label>USt-Satz</Label>
            <select name="tax_rate" defaultValue={String(p?.tax_rate ?? 19)} className={field}>
              <option value="19">19 %</option><option value="7">7 %</option><option value="0">0 %</option>
            </select>
          </label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={p ? !!p.active : true} className="h-4 w-4" /> Aktiv</label>
        </div>
      </section>
      {state?.error && <p className="rounded-xl bg-red-soft px-4 py-2.5 text-sm font-medium text-red">{state.error}</p>}
      <button className={btn.primary} disabled={pending}>{pending ? "Wird gespeichert …" : "Speichern"}</button>
    </form>
  );
}
