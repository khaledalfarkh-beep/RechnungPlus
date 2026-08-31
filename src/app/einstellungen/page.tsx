import { AppShell } from "@/components/AppShell";
import { field, Label, btn } from "@/components/ui";
import { saveSettingsAction } from "@/lib/actions";
import { allSettings } from "@/lib/data";
import { requireSession } from "@/lib/session";

export default async function SettingsPage() {
  const session = await requireSession();
  const s = allSettings(session.db);
  const F = (name: string, label: string, extra = "") => (
    <label className={extra}><Label>{label}</Label><input name={name} defaultValue={s[name] ?? ""} className={field} /></label>
  );
  return (
    <AppShell session={session} active="einstellungen">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">Mandant: {session.tenant}</p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-semibold tracking-tight">Einstellungen</h1>
      <form action={saveSettingsAction} className="max-w-3xl space-y-6">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Unternehmen (Absender)</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {F("company_name", "Firmenname", "sm:col-span-2")}
            {F("company_street", "Straße & Nr.", "sm:col-span-2")}
            {F("company_zip", "PLZ")}
            {F("company_city", "Ort")}
            {F("company_country", "Land")}
            {F("company_ceo", "Geschäftsführung")}
            {F("company_email", "E-Mail")}
            {F("company_phone", "Telefon")}
            {F("company_vat_id", "USt-IdNr.")}
            {F("company_tax_no", "Steuernummer")}
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Bankverbindung</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {F("bank_name", "Bank")}
            {F("bank_bic", "BIC")}
            {F("bank_iban", "IBAN", "sm:col-span-2")}
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-sm font-semibold tracking-wide">Rechnung</h3>
          <label className="mb-4 flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="small_business" defaultChecked={s.small_business === "on"} className="h-4 w-4" />
            Kleinunternehmer nach §19 UStG (Standard ohne USt)
          </label>
          <label className="block"><Label>Fußzeile (optional)</Label><input name="invoice_footer" defaultValue={s.invoice_footer ?? ""} className={field} /></label>
        </section>
        <button className={btn.primary}>Speichern</button>
      </form>
    </AppShell>
  );
}
