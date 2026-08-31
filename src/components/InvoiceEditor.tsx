"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveInvoiceAction } from "@/lib/actions";
import { btn, field, Label } from "./ui";
import { computeTotals, euro } from "@/lib/money";
import type { Customer, Invoice, InvoiceItem, Product } from "@/lib/db";

interface Row {
  name: string;
  desc: string;
  qty: string;
  unit: string;
  price: string;
  rate: string;
}

const RATES = [19, 7, 0];

export function InvoiceEditor({
  invoice,
  items,
  customers,
  products,
}: {
  invoice: Invoice;
  items: InvoiceItem[];
  customers: Customer[];
  products: Product[];
}) {
  const [rows, setRows] = useState<Row[]>(
    items.length
      ? items.map((i) => ({ name: i.name, desc: i.description ?? "", qty: String(i.quantity), unit: i.unit, price: String(i.net_price), rate: String(i.tax_rate) }))
      : [{ name: "", desc: "", qty: "1", unit: "Stück", price: "0", rate: "19" }]
  );
  const [rc, setRc] = useState(!!invoice.reverse_charge);
  const [ku, setKu] = useState(!!invoice.small_business);

  const totals = useMemo(
    () =>
      computeTotals(
        rows.map((r) => ({ quantity: Number(r.qty.replace(",", ".")) || 0, net_price: Number(r.price.replace(",", ".")) || 0, tax_rate: Number(r.rate) || 0 })),
        { reverseCharge: rc, smallBusiness: ku }
      ),
    [rows, rc, ku]
  );

  function setRow(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }
  function pickProduct(i: number, pid: string) {
    const p = products.find((x) => x.id === Number(pid));
    if (p) setRow(i, { name: p.name, desc: p.description ?? "", unit: p.unit, price: String(p.net_price), rate: String(p.tax_rate) });
  }

  return (
    <form action={saveInvoiceAction} className="space-y-6">
      <input type="hidden" name="id" value={invoice.id} />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Empfänger</h3>
          <label className="block">
            <Label>Kunde</Label>
            <select name="customer_id" defaultValue={invoice.customer_id ?? ""} required className={field}>
              <option value="">— Kunde wählen —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.city ? `, ${c.city}` : ""}</option>
              ))}
            </select>
          </label>
        </section>
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Daten</h3>
          <div className="grid grid-cols-2 gap-3">
            <label><Label>Rechnungsdatum</Label><input name="issue_date" type="date" defaultValue={invoice.issue_date ?? ""} className={field} /></label>
            <label><Label>Leistungsdatum</Label><input name="service_date" type="date" defaultValue={invoice.service_date ?? ""} className={field} /></label>
            <label><Label>Zahlungsziel (Tage)</Label><input name="payment_terms_days" type="number" defaultValue={invoice.payment_terms_days} className={`${field} font-mono`} /></label>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-5">
        <h3 className="mb-4 text-sm font-semibold tracking-wide">Positionen</h3>
        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="rounded-xl border border-line-soft p-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <input name="item_name" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} placeholder="Bezeichnung" className={field} />
                  {products.length > 0 && (
                    <select onChange={(e) => { pickProduct(i, e.target.value); e.target.value = ""; }} defaultValue="" className="mt-1.5 w-full rounded-lg border border-line-soft bg-card px-2 py-1 text-xs text-muted">
                      <option value="">＋ aus Artikel übernehmen …</option>
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name} · {euro(p.net_price)}</option>)}
                    </select>
                  )}
                </div>
                <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className={btn.ghost} title="Zeile entfernen"><Trash2 size={15} /></button>
              </div>
              <input name="item_desc" value={r.desc} onChange={(e) => setRow(i, { desc: e.target.value })} placeholder="Beschreibung (optional)" className={`${field} mt-2 text-sm`} />
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                <label><Label>Menge</Label><input name="item_qty" value={r.qty} onChange={(e) => setRow(i, { qty: e.target.value })} className={`${field} font-mono`} /></label>
                <label><Label>Einheit</Label><input name="item_unit" value={r.unit} onChange={(e) => setRow(i, { unit: e.target.value })} className={field} /></label>
                <label><Label>Einzelpreis netto</Label><input name="item_price" value={r.price} onChange={(e) => setRow(i, { price: e.target.value })} className={`${field} font-mono`} /></label>
                <label>
                  <Label>USt %</Label>
                  <select name="item_rate" value={r.rate} onChange={(e) => setRow(i, { rate: e.target.value })} className={field} disabled={rc || ku}>
                    {RATES.map((x) => <option key={x} value={x}>{x} %</option>)}
                  </select>
                </label>
                <div>
                  <Label>Summe netto</Label>
                  <div className="rounded-xl bg-line-soft px-3 py-2.5 text-right font-mono text-sm tabular-nums">
                    {euro((Number(r.qty.replace(",", ".")) || 0) * (Number(r.price.replace(",", ".")) || 0))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setRows((rs) => [...rs, { name: "", desc: "", qty: "1", unit: "Stück", price: "0", rate: "19" }])} className={`${btn.secondary} mt-3`}>
          <Plus size={15} /> Position hinzufügen
        </button>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5 space-y-3">
          <h3 className="text-sm font-semibold tracking-wide">Optionen &amp; Texte</h3>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="reverse_charge" checked={rc} onChange={(e) => { setRc(e.target.checked); if (e.target.checked) setKu(false); }} className="h-4 w-4" />
            Reverse-Charge (Steuerschuldnerschaft des Leistungsempfängers)
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="small_business" checked={ku} onChange={(e) => { setKu(e.target.checked); if (e.target.checked) setRc(false); }} className="h-4 w-4" />
            Kleinunternehmer nach §19 UStG (keine USt)
          </label>
          <label className="block"><Label>Einleitungstext</Label><textarea name="intro" rows={2} defaultValue={invoice.intro ?? ""} className={field} placeholder="Vielen Dank für Ihren Auftrag …" /></label>
          <label className="block"><Label>Schlusstext</Label><textarea name="outro" rows={2} defaultValue={invoice.outro ?? ""} className={field} /></label>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Summen</h3>
          <div className="space-y-1.5 font-mono text-sm">
            <div className="flex justify-between"><span className="text-muted">Netto</span><span className="tabular-nums">{euro(totals.net)}</span></div>
            {totals.groups.filter((g) => g.rate > 0).map((g) => (
              <div key={g.rate} className="flex justify-between text-muted"><span>zzgl. {g.rate} % USt</span><span className="tabular-nums">{euro(g.tax)}</span></div>
            ))}
            {(rc || ku) && <p className="text-xs text-muted">{ku ? "Gemäß §19 UStG wird keine Umsatzsteuer berechnet." : "Steuerschuldnerschaft des Leistungsempfängers (Reverse-Charge)."}</p>}
            <div className="mt-2 flex justify-between border-t border-line pt-2 text-base font-semibold text-ink"><span>Gesamt</span><span className="tabular-nums">{euro(totals.gross)}</span></div>
          </div>
          <button className={`${btn.primary} mt-5 w-full`}>Entwurf speichern</button>
        </section>
      </div>
    </form>
  );
}
