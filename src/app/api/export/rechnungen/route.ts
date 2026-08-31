import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getSession } from "@/lib/session";
import { listInvoices } from "@/lib/data";
import { formatDe, todayIso } from "@/lib/dates";
import { STATUS, effectiveStatus } from "@/lib/status";

export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse("Nicht angemeldet", { status: 401 });
  const today = todayIso();
  const invoices = listInvoices(session.db, { kind: "rechnung" });

  const rows = invoices.map((i) => ({
    "Nummer": i.number ?? "Entwurf",
    "Kunde": i.customer_name ?? "",
    "Datum": i.issue_date ? formatDe(i.issue_date) : "",
    "Fällig": i.due_date ? formatDe(i.due_date) : "",
    "Netto": i.net_total,
    "USt": i.tax_total,
    "Brutto": i.gross_total,
    "Bezahlt": i.paid_amount,
    "Offen": i.gross_total - i.paid_amount,
    "Status": STATUS[effectiveStatus(i.status, i.due_date, today)]?.label ?? i.status,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 14 }, { wch: 28 }, { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 11 }, { wch: 11 }, { wch: 11 }, { wch: 11 }, { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rechnungen");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="rechnungen-${today}.xlsx"`,
    },
  });
}
