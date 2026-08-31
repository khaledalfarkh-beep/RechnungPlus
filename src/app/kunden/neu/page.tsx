import { AppShell } from "@/components/AppShell";
import { CustomerForm } from "@/components/CustomerForm";
import { requireSession } from "@/lib/session";

export default async function NewCustomerPage() {
  const session = await requireSession();
  return (
    <AppShell session={session} active="kunden">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">Stammdaten</p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-semibold tracking-tight">Kunde anlegen</h1>
      <CustomerForm />
    </AppShell>
  );
}
