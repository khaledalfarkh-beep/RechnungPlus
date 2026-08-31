import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data", "tenants");

const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'owner',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT,
  name TEXT NOT NULL,
  contact TEXT,
  email TEXT,
  street TEXT,
  zip TEXT,
  city TEXT,
  country TEXT NOT NULL DEFAULT 'DE',
  vat_id TEXT,
  leitweg_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'Stück',
  net_price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 19,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT,
  kind TEXT NOT NULL DEFAULT 'rechnung',
  customer_id INTEGER REFERENCES customers(id),
  status TEXT NOT NULL DEFAULT 'entwurf',
  issue_date TEXT,
  service_date TEXT,
  due_date TEXT,
  intro TEXT,
  outro TEXT,
  payment_terms_days INTEGER NOT NULL DEFAULT 14,
  reverse_charge INTEGER NOT NULL DEFAULT 0,
  small_business INTEGER NOT NULL DEFAULT 0,
  net_total REAL NOT NULL DEFAULT 0,
  tax_total REAL NOT NULL DEFAULT 0,
  gross_total REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  paid_date TEXT,
  sent_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoice_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  pos INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  description TEXT,
  quantity REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'Stück',
  net_price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 19
);
CREATE TABLE IF NOT EXISTS number_sequences (
  key TEXT PRIMARY KEY,
  next INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_inv ON invoice_items(invoice_id);
`;

export type InvoiceStatus = "entwurf" | "gesendet" | "bezahlt" | "ueberfaellig" | "storniert";
export type InvoiceKind = "rechnung" | "angebot";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  name: string | null;
  role: string;
  created_at: string;
}

export interface Customer {
  id: number;
  number: string | null;
  name: string;
  contact: string | null;
  email: string | null;
  street: string | null;
  zip: string | null;
  city: string | null;
  country: string;
  vat_id: string | null;
  leitweg_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  unit: string;
  net_price: number;
  tax_rate: number;
  active: number;
  created_at: string;
}

export interface Invoice {
  id: number;
  number: string | null;
  kind: InvoiceKind;
  customer_id: number | null;
  status: InvoiceStatus;
  issue_date: string | null;
  service_date: string | null;
  due_date: string | null;
  intro: string | null;
  outro: string | null;
  payment_terms_days: number;
  reverse_charge: number;
  small_business: number;
  net_total: number;
  tax_total: number;
  gross_total: number;
  paid_amount: number;
  paid_date: string | null;
  sent_date: string | null;
  created_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  pos: number;
  name: string;
  description: string | null;
  quantity: number;
  unit: string;
  net_price: number;
  tax_rate: number;
}

const registry = new Map<string, Database.Database>();

export function tenantDb(slug: string): Database.Database {
  const safe = slug.replace(/[^a-z0-9-]/g, "");
  if (!safe) throw new Error("invalid tenant slug");
  let db = registry.get(safe);
  if (!db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new Database(path.join(DATA_DIR, `${safe}.db`));
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec(DDL);
    registry.set(safe, db);
  }
  return db;
}
