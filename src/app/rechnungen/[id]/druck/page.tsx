import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PrintButton } from "@/components/PrintButton";
import { allSettings, getCustomer, getInvoice, getInvoiceItems } from "@/lib/data";
import { requireSession } from "@/lib/session";

export const metadata = { title: "Rechnung – Druck" };

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { db } = session;
  const { id } = await params;
  const invoice = getInvoice(db, Number(id));
  if (!invoice) notFound();
  const items = getInvoiceItems(db, invoice.id);
  const customer = invoice.customer_id ? getCustomer(db, invoice.customer_id) : undefined;

  return (
    <div className="min-h-screen bg-[#eef1f7] py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] justify-end px-4 no-print"><PrintButton /></div>
      <InvoiceDocument invoice={invoice} items={items} customer={customer} settings={allSettings(db)} />
    </div>
  );
}
