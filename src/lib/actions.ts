"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tenantDb } from "./db";
import {
  getInvoice,
  getInvoiceItems,
  getUserByEmail,
  nextNumber,
  setSetting,
} from "./data";
import { verifyPassword } from "./password";
import { computeTotals } from "./money";
import { currentTenant, endSession, requireSession, startSession } from "./session";
import { todayIso, addDays } from "./dates";

// ---- auth ----

export async function loginAction(_prev: { error?: string } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const tenant = await currentTenant();
  const db = tenantDb(tenant);
  const user = getUserByEmail(db, email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "E-Mail oder Passwort ist falsch." };
  }
  await startSession(db, user.id);
  redirect("/");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

// ---- customers ----

export async function saveCustomerAction(_prev: { error?: string } | null, formData: FormData) {
  const { db } = await requireSession();
  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const get = (k: string) => String(formData.get(k) ?? "").trim() || null;
  const name = get("name");
  if (!name) return { error: "Name ist ein Pflichtfeld." };
  const f = {
    number: get("number"), name, contact: get("contact"), email: get("email"),
    street: get("street"), zip: get("zip"), city: get("city"),
    country: get("country") ?? "DE", vat_id: get("vat_id"), leitweg_id: get("leitweg_id"), notes: get("notes"),
  };
  let cid = id;
  if (id) {
    db.prepare(`UPDATE customers SET number=@number,name=@name,contact=@contact,email=@email,street=@street,
      zip=@zip,city=@city,country=@country,vat_id=@vat_id,leitweg_id=@leitweg_id,notes=@notes WHERE id=@id`).run({ ...f, id });
  } else {
    const info = db.prepare(`INSERT INTO customers (number,name,contact,email,street,zip,city,country,vat_id,leitweg_id,notes)
      VALUES (@number,@name,@contact,@email,@street,@zip,@city,@country,@vat_id,@leitweg_id,@notes)`).run(f);
    cid = Number(info.lastInsertRowid);
  }
  revalidatePath("/kunden");
  redirect(`/kunden/${cid}`);
}

export async function deleteCustomerAction(formData: FormData) {
  const { db } = await requireSession();
  const id = Number(formData.get("id"));
  const used = db.prepare("SELECT COUNT(*) c FROM invoices WHERE customer_id = ?").get(id) as { c: number };
  if (used.c > 0) return;
  db.prepare("DELETE FROM customers WHERE id = ?").run(id);
  revalidatePath("/kunden");
  redirect("/kunden");
}

// ---- products ----

export async function saveProductAction(_prev: { error?: string } | null, formData: FormData) {
  const { db } = await requireSession();
  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Bezeichnung ist ein Pflichtfeld." };
  const f = {
    name,
    description: String(formData.get("description") ?? "").trim() || null,
    unit: String(formData.get("unit") ?? "Stück").trim() || "Stück",
    net_price: Number(String(formData.get("net_price") ?? "0").replace(",", ".")) || 0,
    tax_rate: Number(formData.get("tax_rate") ?? 19),
    active: formData.get("active") ? 1 : 0,
  };
  if (id) {
    db.prepare(`UPDATE products SET name=@name,description=@description,unit=@unit,net_price=@net_price,tax_rate=@tax_rate,active=@active WHERE id=@id`).run({ ...f, id });
  } else {
    db.prepare(`INSERT INTO products (name,description,unit,net_price,tax_rate,active) VALUES (@name,@description,@unit,@net_price,@tax_rate,@active)`).run(f);
  }
  revalidatePath("/artikel");
  redirect("/artikel");
}

// ---- invoices ----

export async function createInvoiceAction(formData: FormData) {
  const { db } = await requireSession();
  const kind = String(formData.get("kind") ?? "rechnung");
  const info = db.prepare(
    `INSERT INTO invoices (kind, status, issue_date, service_date, payment_terms_days, due_date)
     VALUES (?, 'entwurf', ?, ?, 14, ?)`
  ).run(kind, todayIso(), todayIso(), addDays(todayIso(), 14));
  revalidatePath("/rechnungen");
  redirect(`/rechnungen/${Number(info.lastInsertRowid)}`);
}

function recalc(db: import("better-sqlite3").Database, invoiceId: number) {
  const inv = getInvoice(db, invoiceId);
  if (!inv) return;
  const items = getInvoiceItems(db, invoiceId);
  const t = computeTotals(items, { reverseCharge: !!inv.reverse_charge, smallBusiness: !!inv.small_business });
  db.prepare("UPDATE invoices SET net_total=?, tax_total=?, gross_total=? WHERE id=?").run(t.net, t.tax, t.gross, invoiceId);
}

export async function saveInvoiceAction(formData: FormData) {
  const { db } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = getInvoice(db, id);
  if (!inv || inv.status !== "entwurf") return;

  const get = (k: string) => String(formData.get(k) ?? "").trim() || null;
  const terms = Number(formData.get("payment_terms_days") ?? 14);
  const issue = get("issue_date") ?? todayIso();
  db.prepare(`UPDATE invoices SET customer_id=?, issue_date=?, service_date=?, payment_terms_days=?, due_date=?,
     intro=?, outro=?, reverse_charge=?, small_business=? WHERE id=?`).run(
    formData.get("customer_id") ? Number(formData.get("customer_id")) : null,
    issue, get("service_date"), terms, addDays(issue, terms),
    get("intro"), get("outro"),
    formData.get("reverse_charge") ? 1 : 0,
    formData.get("small_business") ? 1 : 0,
    id
  );

  // replace items from the submitted rows
  const names = formData.getAll("item_name").map(String);
  const qtys = formData.getAll("item_qty").map((x) => Number(String(x).replace(",", ".")) || 0);
  const units = formData.getAll("item_unit").map(String);
  const prices = formData.getAll("item_price").map((x) => Number(String(x).replace(",", ".")) || 0);
  const rates = formData.getAll("item_rate").map((x) => Number(x) || 0);
  const descs = formData.getAll("item_desc").map((x) => String(x).trim() || null);
  db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(id);
  const ins = db.prepare("INSERT INTO invoice_items (invoice_id,pos,name,description,quantity,unit,net_price,tax_rate) VALUES (?,?,?,?,?,?,?,?)");
  names.forEach((n, i) => {
    if (!n.trim()) return;
    ins.run(id, i, n.trim(), descs[i], qtys[i], units[i] || "Stück", prices[i], rates[i] ?? 19);
  });
  recalc(db, id);
  revalidatePath("/rechnungen");
  revalidatePath(`/rechnungen/${id}`);
}

export async function finalizeInvoiceAction(formData: FormData) {
  const { db } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = getInvoice(db, id);
  if (!inv || inv.status !== "entwurf") return;
  if (!inv.customer_id) return;
  const items = getInvoiceItems(db, id);
  if (items.length === 0) return;
  const prefix = inv.kind === "angebot" ? "AN" : "RE";
  const number = inv.number ?? nextNumber(db, inv.kind, prefix);
  db.prepare("UPDATE invoices SET number=?, status='gesendet', sent_date=? WHERE id=?").run(number, todayIso(), id);
  revalidatePath("/rechnungen");
  revalidatePath(`/rechnungen/${id}`);
}

export async function markPaidAction(formData: FormData) {
  const { db } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = getInvoice(db, id);
  if (!inv) return;
  db.prepare("UPDATE invoices SET status='bezahlt', paid_amount=gross_total, paid_date=? WHERE id=?").run(todayIso(), id);
  revalidatePath("/rechnungen");
  revalidatePath(`/rechnungen/${id}`);
}

export async function deleteInvoiceAction(formData: FormData) {
  const { db } = await requireSession();
  const id = Number(formData.get("id"));
  const inv = getInvoice(db, id);
  if (!inv || inv.status !== "entwurf") return;
  db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(id);
  db.prepare("DELETE FROM invoices WHERE id = ?").run(id);
  revalidatePath("/rechnungen");
  redirect("/rechnungen");
}

// ---- settings ----

export async function saveSettingsAction(formData: FormData) {
  const { db } = await requireSession();
  const keys = ["company_name", "company_street", "company_zip", "company_city", "company_country",
    "company_email", "company_phone", "company_vat_id", "company_tax_no", "company_ceo",
    "bank_name", "bank_iban", "bank_bic", "invoice_footer", "small_business"];
  for (const k of keys) {
    const v = String(formData.get(k) ?? "").trim();
    setSetting(db, k, v);
  }
  revalidatePath("/", "layout");
  redirect("/einstellungen");
}
