import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, CardHeader, EmptyState, btn } from "@/components/ui";
import { createInvoiceAction } from "@/lib/actions";
import { listInvoices } from "@/lib/data";
import { euro } from "@/lib/money";
import { formatDe, todayIso } from "@/lib/dates";
import { requireSession } from "@/lib/session";
import { STATUS } from "@/lib/status";

export default async function DashboardPage() {
  const session = await requireSession();
  const { db } = session;
  const invoices = listInvoices(db, { kind: "rechnung" });
  const today = todayIso();
  const month = today.slice(0, 7);

  const open = invoices.filter((i) => i.status === "gesendet" || i.status === "ueberfaellig");
  const overdue = open.filter((i) => (i.due_date ?? "") < today);
  const openSum = open.reduce((s, i) => s + (i.gross_total - i.paid_amount), 0);
  const overdueSum = overdue.reduce((s, i) => s + (i.gross_total - i.paid_amount), 0);
  const paidThisMonth = invoices.filter((i) => i.status === "bezahlt" && (i.paid_date ?? "").startsWith(month)).reduce((s, i) => s + i.gross_total, 0);
  const revenueMonth = invoices.filter((i) => (i.sent_date ?? "").startsWith(month) && i.status !== "storniert").reduce((s, i) => s + i.net_total, 0);

  return (
    <AppShell session={session} active="dashboard">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">Übersicht</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Guten Tag</h1>
        </div>
        <form action={createInvoiceAction}>
          <input type="hidden" name="kind" value="rechnung" />
          <button className={btn.primary}><Plus size={16} /> Neue Rechnung</button>
        </form>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Offen" value={euro(openSum)} sub={`${open.length} Rechnungen`} tone="blue" />
        <Kpi label="Überfällig" value={euro(overdueSum)} sub={`${overdue.length} Rechnungen`} tone="red" />
        <Kpi label="Bezahlt (Monat)" value={euro(paidThisMonth)} sub="eingegangen" tone="green" />
        <Kpi label="Umsatz (Monat)" value={euro(revenueMonth)} sub="netto, gestellt" tone="pine" />
      </div>

      <Card className="mt-6 max-w-4xl">
        <CardHeader title="Letzte Rechnungen" action={<Link href="/rechnungen" className="text-xs font-semibold text-pine hover:underline">Alle</Link>} />
        {invoices.length === 0 && <EmptyState title="Noch keine Rechnungen" hint="Erstellen Sie Ihre erste Rechnung über den Button oben." />}
        {invoices.slice(0, 8).map((i) => (
          <Link key={i.id} href={`/rechnungen/${i.id}`} className="flex items-center gap-3 border-b border-line-soft px-5 py-3 transition last:border-0 hover:bg-line-soft/40">
            <FileText size={16} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{i.number ?? "Entwurf"} · {i.customer_name ?? "—"}</p>
              <p className="font-mono text-[11px] text-muted">{i.issue_date ? formatDe(i.issue_date) : "—"}{i.due_date ? ` · fällig ${formatDe(i.due_date)}` : ""}</p>
            </div>
            <span className="font-mono text-sm tabular-nums">{euro(i.gross_total)}</span>
            <Badge tone={STATUS[i.status]?.tone ?? "gray"}>{STATUS[i.status]?.label ?? i.status}</Badge>
          </Link>
        ))}
      </Card>
    </AppShell>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: string }) {
  const bar: Record<string, string> = { blue: "bg-blue", red: "bg-red", green: "bg-green", pine: "bg-pine" };
  return (
    <Card className="p-5">
      <div className={`mb-3 h-1 w-8 rounded-full ${bar[tone] ?? "bg-pine"}`} />
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </Card>
  );
}
