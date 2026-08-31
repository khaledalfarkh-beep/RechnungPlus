import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, EmptyState, btn } from "@/components/ui";
import { listProducts } from "@/lib/data";
import { euro } from "@/lib/money";
import { requireSession } from "@/lib/session";

export default async function ProductsPage() {
  const session = await requireSession();
  const products = listProducts(session.db);
  return (
    <AppShell session={session} active="artikel">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Stammdaten</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Artikel &amp; Leistungen <span className="text-muted">({products.length})</span></h1>
        </div>
        <Link href="/artikel/neu" className={btn.primary}><Plus size={16} /> Artikel anlegen</Link>
      </div>
      <Card className="mt-6 max-w-3xl">
        {products.length === 0 && <EmptyState title="Noch keine Artikel" hint="Legen Sie wiederkehrende Leistungen an, um sie schnell in Rechnungen zu übernehmen." />}
        {products.map((p) => (
          <Link key={p.id} href={`/artikel/${p.id}`} className="flex items-center gap-4 border-b border-line-soft px-5 py-3.5 transition last:border-0 hover:bg-line-soft/40">
            <Package size={18} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{p.name}</p>
              <p className="truncate text-xs text-muted">{p.description || p.unit}</p>
            </div>
            <span className="font-mono text-sm tabular-nums">{euro(p.net_price)}</span>
            <Badge tone="gray">{p.tax_rate} %</Badge>
            {!p.active && <Badge tone="gray">inaktiv</Badge>}
          </Link>
        ))}
      </Card>
    </AppShell>
  );
}
