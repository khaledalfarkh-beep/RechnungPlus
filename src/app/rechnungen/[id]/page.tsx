import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Printer, Send, Trash2, Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, btn } from "@/components/ui";
import { InvoiceEditor } from "@/components/InvoiceEditor";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { deleteInvoiceAction, finalizeInvoiceAction, markPaidAction } from "@/lib/actions";
import { allSettings, getCustomer, getInvoice, getInvoiceItems, listCustomers, listProducts } from "@/lib/data";
import { euro } from "@/lib/money";
import { todayIso } from "@/lib/dates";
import { requireSession } from "@/lib/session";
import { STATUS, effectiveStatus } from "@/lib/status";
import { withBase } from "@/lib/base";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { db } = session;
  const { id } = await params;
  const invoice = getInvoice(db, Number(id));
  if (!invoice) notFound();
  const items = getInvoiceItems(db, invoice.id);
  const settings = allSettings(db);

  if (invoice.status === "entwurf") {
    return (
      <AppShell session={session} active="rechnungen">
        <Link href="/rechnungen" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-pine"><ArrowLeft size={13} /> Rechnungen</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Rechnung bearbeiten <Badge tone="gray">Entwurf</Badge></h1>
          <form action={deleteInvoiceAction}><input type="hidden" name="id" value={invoice.id} />
            <button className={btn.danger}><Trash2 size={15} /> Verwerfen</button>
          </form>
        </div>
        <div className="mt-6">
          <InvoiceEditor invoice={invoice} items={items} customers={listCustomers(db)} products={listProducts(db, true)} />
        </div>
        <div className="mt-6 flex justify-end border-t border-line pt-6">
          <form action={finalizeInvoiceAction}><input type="hidden" name="id" value={invoice.id} />
            <button className={btn.primary} disabled={!invoice.customer_id || items.length === 0}><Send size={16} /> Festschreiben &amp; Nummer vergeben</button>
          </form>
        </div>
        {(!invoice.customer_id || items.length === 0) && <p className="mt-2 text-right text-xs text-muted">Kunde und mindestens eine gespeicherte Position nötig, dann festschreiben.</p>}
      </AppShell>
    );
  }

  const eff = effectiveStatus(invoice.status, invoice.due_date, todayIso());
  const customer = invoice.customer_id ? getCustomer(db, invoice.customer_id) : undefined;

  return (
    <AppShell session={session} active="rechnungen">
      <div className="no-print">
        <Link href="/rechnungen" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-pine"><ArrowLeft size={13} /> Rechnungen</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{invoice.number} <Badge tone={STATUS[eff].tone}>{STATUS[eff].label}</Badge></h1>
          <div className="flex flex-wrap gap-2">
            <a href={withBase(`/rechnungen/${invoice.id}/xrechnung`)} className={btn.secondary}><Download size={15} /> XRechnung</a>
            <a href={withBase(`/rechnungen/${invoice.id}/druck`)} target="_blank" className={btn.secondary}><Printer size={15} /> PDF / Druck</a>
            {invoice.status !== "bezahlt" && (
              <form action={markPaidAction}><input type="hidden" name="id" value={invoice.id} />
                <button className={btn.primary}><Check size={16} /> Als bezahlt markieren</button>
              </form>
            )}
          </div>
        </div>
        <p className="mt-1 font-mono text-sm text-muted">Gesamt {euro(invoice.gross_total)} · offen {euro(invoice.gross_total - invoice.paid_amount)}</p>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl bg-line-soft/40 p-4 no-print lg:p-8">
        <InvoiceDocument invoice={invoice} items={items} customer={customer} settings={settings} />
      </div>
    </AppShell>
  );
}
