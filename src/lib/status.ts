import type { InvoiceStatus } from "./db";

export const STATUS: Record<InvoiceStatus, { label: string; tone: string }> = {
  entwurf: { label: "Entwurf", tone: "gray" },
  gesendet: { label: "Gesendet", tone: "blue" },
  ueberfaellig: { label: "Überfällig", tone: "red" },
  bezahlt: { label: "Bezahlt", tone: "green" },
  storniert: { label: "Storniert", tone: "gray" },
};

// Derived display status: a sent invoice past its due date reads as overdue.
export function effectiveStatus(status: InvoiceStatus, dueDate: string | null, today: string): InvoiceStatus {
  if (status === "gesendet" && dueDate && dueDate < today) return "ueberfaellig";
  return status;
}
