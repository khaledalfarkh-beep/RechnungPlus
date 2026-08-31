import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar, Card, EmptyState, btn } from "@/components/ui";
import { listCustomers } from "@/lib/data";
import { requireSession } from "@/lib/session";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await requireSession();
  const { q } = await searchParams;
  const customers = listCustomers(session.db, q);
  return (
    <AppShell session={session} active="kunden">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Stammdaten</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Kunden <span className="text-muted">({customers.length})</span></h1>
        </div>
        <Link href="/kunden/neu" className={btn.primary}><Plus size={16} /> Kunde anlegen</Link>
      </div>
      <Card className="mt-6 max-w-3xl">
        {customers.length === 0 && <EmptyState title="Noch keine Kunden" hint="Legen Sie Ihren ersten Kunden an." />}
        {customers.map((c) => (
          <Link key={c.id} href={`/kunden/${c.id}`} className="flex items-center gap-4 border-b border-line-soft px-5 py-3.5 transition last:border-0 hover:bg-line-soft/40">
            <Avatar name={c.name} hue={(c.id * 53) % 360} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{c.name}{c.number && <span className="ml-2 font-mono text-xs font-normal text-muted">#{c.number}</span>}</p>
              <p className="truncate text-xs text-muted">{[c.city, c.email].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            {c.vat_id && <span className="font-mono text-xs text-muted max-sm:hidden">{c.vat_id}</span>}
          </Link>
        ))}
      </Card>
    </AppShell>
  );
}
