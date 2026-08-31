import type { Invoice, InvoiceItem } from "./db";

// All money is stored as floats but computed with 2-decimal rounding at the
// line and tax-group level (the EN 16931 rule: round per tax category, not once
// at the end), so gross always reconciles to the sum of grouped taxes.
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function lineNet(item: { quantity: number; net_price: number }): number {
  return round2(item.quantity * item.net_price);
}

export interface TaxGroup {
  rate: number;
  net: number;
  tax: number;
}

export interface Totals {
  net: number;
  tax: number;
  gross: number;
  groups: TaxGroup[];
}

export function computeTotals(
  items: Pick<InvoiceItem, "quantity" | "net_price" | "tax_rate">[],
  opts: { reverseCharge?: boolean; smallBusiness?: boolean } = {}
): Totals {
  const byRate = new Map<number, number>();
  for (const it of items) {
    const rate = opts.reverseCharge || opts.smallBusiness ? 0 : it.tax_rate;
    byRate.set(rate, round2((byRate.get(rate) ?? 0) + lineNet(it)));
  }
  const groups: TaxGroup[] = [...byRate.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([rate, net]) => ({ rate, net, tax: round2((net * rate) / 100) }));
  const net = round2(groups.reduce((s, g) => s + g.net, 0));
  const tax = round2(groups.reduce((s, g) => s + g.tax, 0));
  return { net, tax, gross: round2(net + tax), groups };
}

const EUR = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
export function euro(n: number): string {
  return EUR.format(n ?? 0);
}

export function num(n: number, digits = 2): string {
  return new Intl.NumberFormat("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n ?? 0);
}

export function invoiceOpen(inv: Invoice): number {
  return round2(inv.gross_total - inv.paid_amount);
}
