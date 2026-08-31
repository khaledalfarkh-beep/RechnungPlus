import type Database from "better-sqlite3";
import type { Customer, Invoice, InvoiceItem, Product, User } from "./db";

// ---- users / sessions ----

export function getUserByEmail(db: Database.Database, email: string): User | undefined {
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim()) as User | undefined;
}
export function getUser(db: Database.Database, id: number): User | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
}
export function createSession(db: Database.Database, userId: number, token: string, expiresAt: string): void {
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expiresAt);
}
export function getSessionUser(db: Database.Database, token: string): User | undefined {
  return db
    .prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > datetime('now')")
    .get(token) as User | undefined;
}
export function deleteSession(db: Database.Database, token: string): void {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

// ---- settings ----

export function getSetting(db: Database.Database, key: string): string | undefined {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value;
}
export function setSetting(db: Database.Database, key: string, value: string): void {
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}
export function allSettings(db: Database.Database): Record<string, string> {
  const rows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

// ---- number sequences (GoBD: gapless, sequential) ----

export function nextNumber(db: Database.Database, key: string, prefix: string): string {
  const tx = db.transaction(() => {
    const row = db.prepare("SELECT next FROM number_sequences WHERE key = ?").get(key) as { next: number } | undefined;
    const n = row?.next ?? 1;
    db.prepare("INSERT INTO number_sequences (key, next) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET next = ?").run(key, n + 1, n + 1);
    return n;
  });
  const n = tx();
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(n).padStart(4, "0")}`;
}

// ---- customers ----

export function listCustomers(db: Database.Database, q?: string): Customer[] {
  if (q) {
    const like = `%${q}%`;
    return db.prepare("SELECT * FROM customers WHERE name LIKE ? OR city LIKE ? OR email LIKE ? ORDER BY name").all(like, like, like) as Customer[];
  }
  return db.prepare("SELECT * FROM customers ORDER BY name").all() as Customer[];
}
export function getCustomer(db: Database.Database, id: number): Customer | undefined {
  return db.prepare("SELECT * FROM customers WHERE id = ?").get(id) as Customer | undefined;
}

// ---- products ----

export function listProducts(db: Database.Database, activeOnly = false): Product[] {
  const sql = activeOnly ? "SELECT * FROM products WHERE active = 1 ORDER BY name" : "SELECT * FROM products ORDER BY active DESC, name";
  return db.prepare(sql).all() as Product[];
}
export function getProduct(db: Database.Database, id: number): Product | undefined {
  return db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Product | undefined;
}

// ---- invoices ----

export function listInvoices(db: Database.Database, opts: { status?: string; kind?: string } = {}): (Invoice & { customer_name: string | null })[] {
  let sql = "SELECT i.*, c.name AS customer_name FROM invoices i LEFT JOIN customers c ON c.id = i.customer_id WHERE 1=1";
  const p: string[] = [];
  if (opts.kind) { sql += " AND i.kind = ?"; p.push(opts.kind); }
  if (opts.status) { sql += " AND i.status = ?"; p.push(opts.status); }
  sql += " ORDER BY i.created_at DESC, i.id DESC";
  return db.prepare(sql).all(...p) as (Invoice & { customer_name: string | null })[];
}
export function getInvoice(db: Database.Database, id: number): Invoice | undefined {
  return db.prepare("SELECT * FROM invoices WHERE id = ?").get(id) as Invoice | undefined;
}
export function getInvoiceItems(db: Database.Database, invoiceId: number): InvoiceItem[] {
  return db.prepare("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY pos, id").all(invoiceId) as InvoiceItem[];
}
