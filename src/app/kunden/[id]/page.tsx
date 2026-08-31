import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CustomerForm } from "@/components/CustomerForm";
import { Badge, btn } from "@/components/ui";
import { deleteCustomerAction } from "@/lib/actions";
import { getCustomer, listInvoices } from "@/lib/data";
import { requireSession } from "@/lib/session";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const customer = getCustomer(session.db, Number(id));
  if (!customer) notFound();
  const invCount = listInvoices(session.db).filter((i) => i.customer_id === customer.id).length;
  return (
    <AppShell session={session} active="kunden">
      <Link href="/kunden" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-pine"><ArrowLeft size={13} /> Kunden</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{customer.name}</h1>
        {invCount === 0 ? (
          <form action={deleteCustomerAction}><input type="hidden" name="id" value={customer.id} /><button className={btn.danger}><Trash2 size={15} /> Löschen</button></form>
        ) : <Badge tone="gray">{invCount} Rechnungen</Badge>}
      </div>
      <div className="mt-6"><CustomerForm customer={customer} /></div>
    </AppShell>
  );
}
