import type { Customer, Invoice, InvoiceItem } from "@/lib/db";
import { computeTotals, euro, num } from "@/lib/money";
import { formatDe } from "@/lib/dates";

// The actual German invoice layout — used both on screen and for print/PDF.
export function InvoiceDocument({
  invoice,
  items,
  customer,
  settings,
}: {
  invoice: Invoice;
  items: InvoiceItem[];
  customer: Customer | undefined;
  settings: Record<string, string>;
}) {
  const t = computeTotals(items, { reverseCharge: !!invoice.reverse_charge, smallBusiness: !!invoice.small_business });
  const s = settings;
  const seller = [s.company_street, [s.company_zip, s.company_city].filter(Boolean).join(" "), s.company_country].filter(Boolean);
  const isAngebot = invoice.kind === "angebot";

  return (
    <div className="mx-auto max-w-[210mm] bg-white p-[16mm] text-[13px] leading-relaxed text-[#1a1a1a] shadow-sm print:shadow-none" style={{ colorScheme: "light" }}>
      {/* sender line + logo area */}
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-lg font-bold text-[#131a2a]">{s.company_name || "Ihr Unternehmen"}</p>
          {s.company_ceo && <p className="text-[11px] text-[#666]">{s.company_ceo}</p>}
        </div>
        <div className="text-right text-[11px] text-[#666]">
          {seller.map((l, i) => <div key={i}>{l}</div>)}
          {s.company_email && <div>{s.company_email}</div>}
          {s.company_phone && <div>{s.company_phone}</div>}
        </div>
      </div>

      {/* recipient */}
      <div className="mt-12">
        <p className="mb-1 text-[9px] text-[#999]">{[s.company_name, s.company_street, [s.company_zip, s.company_city].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}</p>
        <div className="text-[13px]">
          <p className="font-semibold">{customer?.name ?? "—"}</p>
          {customer?.contact && <p>{customer.contact}</p>}
          {customer?.street && <p>{customer.street}</p>}
          {(customer?.zip || customer?.city) && <p>{[customer?.zip, customer?.city].filter(Boolean).join(" ")}</p>}
          {customer?.country && customer.country !== "DE" && <p>{customer.country}</p>}
        </div>
      </div>

      {/* title + meta */}
      <div className="mt-10 flex items-end justify-between">
        <h1 className="font-display text-2xl font-bold text-[#131a2a]">{isAngebot ? "Angebot" : "Rechnung"}{invoice.number ? ` ${invoice.number}` : ""}</h1>
        <table className="text-[12px]">
          <tbody>
            <tr><td className="pr-4 text-[#666]">{isAngebot ? "Angebotsdatum" : "Rechnungsdatum"}</td><td className="text-right">{invoice.issue_date ? formatDe(invoice.issue_date) : "—"}</td></tr>
            {invoice.service_date && <tr><td className="pr-4 text-[#666]">Leistungsdatum</td><td className="text-right">{formatDe(invoice.service_date)}</td></tr>}
            {customer?.number && <tr><td className="pr-4 text-[#666]">Kundennr.</td><td className="text-right">{customer.number}</td></tr>}
            {customer?.vat_id && <tr><td className="pr-4 text-[#666]">USt-IdNr. (Kunde)</td><td className="text-right">{customer.vat_id}</td></tr>}
          </tbody>
        </table>
      </div>

      {invoice.intro && <p className="mt-6 whitespace-pre-wrap">{invoice.intro}</p>}

      {/* line items */}
      <table className="mt-6 w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-y border-[#131a2a] text-left">
            <th className="py-2 pr-2 font-semibold">Pos.</th>
            <th className="py-2 pr-2 font-semibold">Bezeichnung</th>
            <th className="py-2 pr-2 text-right font-semibold">Menge</th>
            <th className="py-2 pr-2 text-right font-semibold">Einzel €</th>
            <th className="py-2 pr-2 text-right font-semibold">USt</th>
            <th className="py-2 text-right font-semibold">Betrag €</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it.id} className="border-b border-[#eee] align-top">
              <td className="py-2 pr-2 text-[#666]">{i + 1}</td>
              <td className="py-2 pr-2"><div className="font-medium">{it.name}</div>{it.description && <div className="text-[11px] text-[#666]">{it.description}</div>}</td>
              <td className="py-2 pr-2 text-right tabular-nums">{num(it.quantity)} {it.unit}</td>
              <td className="py-2 pr-2 text-right tabular-nums">{num(it.net_price)}</td>
              <td className="py-2 pr-2 text-right tabular-nums">{invoice.reverse_charge || invoice.small_business ? "—" : `${num(it.tax_rate, 0)} %`}</td>
              <td className="py-2 text-right tabular-nums">{num(it.quantity * it.net_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* totals */}
      <div className="mt-4 flex justify-end">
        <table className="text-[12px]">
          <tbody>
            <tr><td className="pr-8 text-[#666]">Nettobetrag</td><td className="text-right tabular-nums">{euro(t.net)}</td></tr>
            {t.groups.filter((g) => g.rate > 0).map((g) => (
              <tr key={g.rate}><td className="pr-8 text-[#666]">zzgl. {g.rate} % USt</td><td className="text-right tabular-nums">{euro(g.tax)}</td></tr>
            ))}
            <tr className="border-t border-[#131a2a] font-bold"><td className="pr-8 pt-1">Gesamtbetrag</td><td className="pt-1 text-right tabular-nums">{euro(t.gross)}</td></tr>
          </tbody>
        </table>
      </div>

      {(invoice.reverse_charge || invoice.small_business) ? (
        <p className="mt-4 text-[11px] text-[#666]">{invoice.small_business ? "Gemäß §19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmer)." : "Steuerschuldnerschaft des Leistungsempfängers (Reverse-Charge)."}</p>
      ) : null}

      <p className="mt-6 text-[12px]">
        {invoice.outro || (!isAngebot && invoice.due_date ? `Bitte überweisen Sie den Gesamtbetrag bis zum ${formatDe(invoice.due_date)} auf das unten genannte Konto.` : "")}
      </p>

      {/* footer: bank + legal */}
      <div className="mt-14 grid grid-cols-3 gap-4 border-t border-[#eee] pt-3 text-[10px] text-[#666]">
        <div>
          {s.company_name && <div className="font-medium text-[#333]">{s.company_name}</div>}
          {seller.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div>
          {s.company_vat_id && <div>USt-IdNr.: {s.company_vat_id}</div>}
          {s.company_tax_no && <div>Steuernr.: {s.company_tax_no}</div>}
          {s.company_ceo && <div>Geschäftsführung: {s.company_ceo}</div>}
        </div>
        <div>
          {s.bank_name && <div>{s.bank_name}</div>}
          {s.bank_iban && <div>IBAN: {s.bank_iban}</div>}
          {s.bank_bic && <div>BIC: {s.bank_bic}</div>}
        </div>
      </div>
      {s.invoice_footer && <p className="mt-2 text-center text-[10px] text-[#999]">{s.invoice_footer}</p>}
    </div>
  );
}
