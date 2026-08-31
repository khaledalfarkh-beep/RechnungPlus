import Link from "next/link";
import { Download, FileText, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, EmptyState, btn } from "@/components/ui";
import { createInvoiceAction } from "@/lib/actions";
import { listInvoices } from "@/lib/data";
import { euro } from "@/lib/money";
import { formatDe, todayIso } from "@/lib/dates";
import { requireSession } from "@/lib/session";
import { withBase } from "@/lib/base";
import { STATUS, effectiveStatus } from "@/lib/status";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await requireSession();
  const { db } = session;
  const { status } = await searchParams;
  const today = todayIso();
  const invoices = listInvoices(db, { kind: "rechnung" });
  const filtered = status ? invoices.filter((i) => effectiveStatus(i.status, i.due_date, today) === status) : invoices;

  const filters = [
    { key: "", label: "Alle" },
    { key: "entwurf", label: "Entwürfe" },
    { key: "gesendet", label: "Offen" },
    { key: "ueberfaellig", label: "Überfällig" },
    { key: "bezahlt", label: "Bezahlt" },
  ];

  return (
    <AppShell session={session} active="rechnungen">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Belege</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Rechnungen</h1>
        </div>
        <div className="flex gap-2">
          <a href={withBase("/api/export/rechnungen")} className={btn.secondary}><Download size={15} /> Excel</a>
          <form action={createInvoiceAction}>
            <input type="hidden" name="kind" value="rechnung" />
            <button className={btn.primary}><Plus size={16} /> Neue Rechnung</button>
          </form>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <Link key={f.key} href={f.key ? `/rechnungen?status=${f.key}` : "/rechnungen"}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${(status ?? "") === f.key ? "bg-pine text-white" : "border border-line bg-card text-muted hover:text-ink"}`}>
            {f.label}
          </Link>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        {filtered.length === 0 && <EmptyState title="Keine Rechnungen" hint="Neue Rechnung über den Button oben erstellen." />}
        {filtered.map((i) => {
          const eff = effectiveStatus(i.status, i.due_date, today);
          return (
            <Link key={i.id} href={`/rechnungen/${i.id}`} className="flex items-center gap-4 border-b border-line-soft px-5 py-3.5 transition last:border-0 hover:bg-line-soft/40">
              <FileText size={18} className="shrink-0 text-muted" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{i.number ?? "Entwurf"}<span className="ml-2 font-normal text-muted">{i.customer_name ?? "kein Kunde"}</span></p>
                <p className="font-mono text-[11px] text-muted">{i.issue_date ? formatDe(i.issue_date) : "—"}{i.due_date ? ` · fällig ${formatDe(i.due_date)}` : ""}</p>
              </div>
              <span className="font-mono text-sm tabular-nums">{euro(i.gross_total)}</span>
              <Badge tone={STATUS[eff]?.tone ?? "gray"}>{STATUS[eff]?.label ?? eff}</Badge>
            </Link>
          );
        })}
      </Card>
    </AppShell>
  );
}
