// Seeds the demo tenant. Run: npm run seed  (wipes & recreates the demo tenant)
import fs from "node:fs";
import path from "node:path";
import { tenantDb } from "../src/lib/db.ts";
import { hashPassword } from "../src/lib/password.ts";
import { setSetting, nextNumber } from "../src/lib/data.ts";
import { computeTotals } from "../src/lib/money.ts";
import { todayIso, addDays } from "../src/lib/dates.ts";

const slug = process.env.RP_TENANT ?? "demo";
const dbPath = path.join(process.cwd(), "data", "tenants", `${slug}.db`);
for (const s of ["", "-wal", "-shm"]) if (fs.existsSync(dbPath + s)) fs.unlinkSync(dbPath + s);

const db = tenantDb(slug);

db.prepare("INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, 'owner')")
  .run("demo@musterhandwerk.de", hashPassword("demo1234"), "Max Muster");

const settings: Record<string, string> = {
  company_name: "Muster Handwerk GmbH", company_street: "Industriestraße 12",
  company_zip: "04860", company_city: "Torgau", company_country: "DE",
  company_ceo: "Max Muster", company_email: "info@musterhandwerk.de", company_phone: "+49 3421 000000",
  company_vat_id: "DE812345678", company_tax_no: "151/234/56789",
  bank_name: "Sparkasse Leipzig", bank_iban: "DE89 3704 0044 0532 0130 00", bank_bic: "COBADEFFXXX",
  invoice_footer: "Vielen Dank für Ihr Vertrauen.",
};
for (const [k, v] of Object.entries(settings)) setSetting(db, k, v);

const custs = [
  { number: "K-1001", name: "Bauunternehmen Nord GmbH", contact: "Frau Schmidt", email: "einkauf@baunord.de", street: "Hafenstraße 3", zip: "20095", city: "Hamburg", vat_id: "DE234567890" },
  { number: "K-1002", name: "Café Sonnenschein", contact: "Herr Klein", email: "info@cafe-sonne.de", street: "Marktplatz 1", zip: "04860", city: "Torgau", vat_id: "" },
  { number: "K-1003", name: "Immobilien Weber e.K.", contact: "Herr Weber", email: "weber@iw-weber.de", street: "Parkallee 22", zip: "10715", city: "Berlin", vat_id: "DE345678901" },
];
const cins = db.prepare("INSERT INTO customers (number,name,contact,email,street,zip,city,country,vat_id) VALUES (@number,@name,@contact,@email,@street,@zip,@city,'DE',@vat_id)");
const custIds = custs.map((c) => Number(cins.run(c).lastInsertRowid));

const prods = [
  { name: "Beratung / Stunde", description: "Fachberatung vor Ort", unit: "Std.", net_price: 95, tax_rate: 19 },
  { name: "Montage / Stunde", description: "Montagearbeiten", unit: "Std.", net_price: 68, tax_rate: 19 },
  { name: "Materialpauschale", description: "Kleinmaterial", unit: "Pauschal", net_price: 45, tax_rate: 19 },
  { name: "Wartungsvertrag / Monat", description: "Monatliche Wartung", unit: "Monat", net_price: 149, tax_rate: 19 },
];
const pins = db.prepare("INSERT INTO products (name,description,unit,net_price,tax_rate,active) VALUES (@name,@description,@unit,@net_price,@tax_rate,1)");
prods.forEach((p) => pins.run(p));

// two sent invoices (one paid, one overdue) + one draft
function makeInvoice(customerId: number, lines: { name: string; qty: number; unit: string; price: number; rate: number }[], opts: { status: string; issueOffset: number; terms: number; paid?: boolean }) {
  const issue = addDays(todayIso(), opts.issueOffset);
  const number = opts.status === "entwurf" ? null : nextNumber(db, "rechnung", "RE");
  const items = lines.map((l) => ({ quantity: l.qty, net_price: l.price, tax_rate: l.rate }));
  const t = computeTotals(items);
  const info = db.prepare(`INSERT INTO invoices (number,kind,customer_id,status,issue_date,service_date,due_date,payment_terms_days,net_total,tax_total,gross_total,paid_amount,paid_date,sent_date)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    number, "rechnung", customerId, opts.status, issue, issue, addDays(issue, opts.terms), opts.terms,
    t.net, t.tax, t.gross, opts.paid ? t.gross : 0, opts.paid ? addDays(issue, 5) : null, opts.status === "entwurf" ? null : issue
  );
  const iid = Number(info.lastInsertRowid);
  const ins = db.prepare("INSERT INTO invoice_items (invoice_id,pos,name,description,quantity,unit,net_price,tax_rate) VALUES (?,?,?,?,?,?,?,?)");
  lines.forEach((l, i) => ins.run(iid, i, l.name, null, l.qty, l.unit, l.price, l.rate));
}

makeInvoice(custIds[0], [{ name: "Beratung / Stunde", qty: 8, unit: "Std.", price: 95, rate: 19 }, { name: "Materialpauschale", qty: 1, unit: "Pauschal", price: 45, rate: 19 }], { status: "bezahlt", issueOffset: -25, terms: 14, paid: true });
makeInvoice(custIds[2], [{ name: "Montage / Stunde", qty: 12, unit: "Std.", price: 68, rate: 19 }], { status: "gesendet", issueOffset: -30, terms: 14 });
makeInvoice(custIds[1], [{ name: "Wartungsvertrag / Monat", qty: 1, unit: "Monat", price: 149, rate: 19 }], { status: "entwurf", issueOffset: 0, terms: 14 });

console.log(`Seeded tenant "${slug}": 3 customers, ${prods.length} products, 3 invoices.`);
console.log("Login: demo@musterhandwerk.de / demo1234");
