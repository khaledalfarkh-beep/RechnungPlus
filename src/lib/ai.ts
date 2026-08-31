import type Database from "better-sqlite3";
import { listCustomers, listInvoices, listProducts, nextNumber, getInvoiceItems, getInvoice } from "./data";
import { computeTotals, euro } from "./money";
import { todayIso, addDays } from "./dates";

const AI_URL = process.env.RP_AI_URL ?? "http://127.0.0.1:11434";
const AI_MODEL = process.env.RP_AI_MODEL ?? "qwen2.5:7b";

export interface ChatMsg {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: { function: { name: string; arguments: Record<string, unknown> } }[];
}

// ---- tool definitions the model can call ----
const TOOLS = [
  {
    type: "function",
    function: {
      name: "get_numbers",
      description: "Kennzahlen des Unternehmens: offene, überfällige und bezahlte Beträge, Umsatz, Anzahl Rechnungen und Kunden.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "list_unpaid",
      description: "Listet die noch nicht bezahlten (offenen/überfälligen) Rechnungen mit Kunde, Betrag und Fälligkeit.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "create_article",
      description: "Legt einen neuen Artikel / eine Leistung an.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Bezeichnung" },
          net_price: { type: "number", description: "Nettopreis in Euro" },
          tax_rate: { type: "number", description: "USt-Satz: 19, 7 oder 0", enum: [19, 7, 0] },
          unit: { type: "string", description: "Einheit, z. B. Stück, Std., Pauschal" },
        },
        required: ["name", "net_price"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_invoice",
      description: "Erstellt eine Rechnung für einen Kunden mit Positionen. finalize=true schreibt sie fest und vergibt eine Rechnungsnummer (versandfertig).",
      parameters: {
        type: "object",
        properties: {
          customer: { type: "string", description: "Name des Kunden (muss existieren)" },
          items: {
            type: "array",
            description: "Positionen",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                quantity: { type: "number" },
                net_price: { type: "number", description: "Einzelpreis netto in Euro" },
                tax_rate: { type: "number", enum: [19, 7, 0] },
                unit: { type: "string" },
              },
              required: ["name", "quantity", "net_price"],
            },
          },
          finalize: { type: "boolean", description: "true = festschreiben & Nummer vergeben" },
        },
        required: ["customer", "items"],
      },
    },
  },
];

function executeTool(db: Database.Database, name: string, args: Record<string, unknown>): { text: string; action?: { label: string; href?: string } } {
  const today = todayIso();
  if (name === "get_numbers") {
    const invs = listInvoices(db, { kind: "rechnung" });
    const open = invs.filter((i) => i.status === "gesendet" || i.status === "ueberfaellig");
    const overdue = open.filter((i) => (i.due_date ?? "") < today);
    const month = today.slice(0, 7);
    const paid = invs.filter((i) => i.status === "bezahlt");
    const paidMonth = paid.filter((i) => (i.paid_date ?? "").startsWith(month));
    const rev = invs.filter((i) => i.status !== "storniert").reduce((s, i) => s + i.net_total, 0);
    return {
      text: JSON.stringify({
        offen_summe: euro(open.reduce((s, i) => s + i.gross_total - i.paid_amount, 0)),
        offen_anzahl: open.length,
        ueberfaellig_summe: euro(overdue.reduce((s, i) => s + i.gross_total - i.paid_amount, 0)),
        ueberfaellig_anzahl: overdue.length,
        bezahlt_diesen_monat: euro(paidMonth.reduce((s, i) => s + i.gross_total, 0)),
        umsatz_netto_gesamt: euro(rev),
        rechnungen_gesamt: invs.length,
        kunden: listCustomers(db).length,
      }),
    };
  }
  if (name === "list_unpaid") {
    const invs = listInvoices(db, { kind: "rechnung" }).filter((i) => i.status === "gesendet" || i.status === "ueberfaellig");
    return { text: JSON.stringify(invs.map((i) => ({ nr: i.number, kunde: i.customer_name, betrag: euro(i.gross_total - i.paid_amount), faellig: i.due_date, ueberfaellig: (i.due_date ?? "") < today }))) };
  }
  if (name === "create_article") {
    const nm = String(args.name ?? "").trim();
    if (!nm) return { text: "Fehler: name fehlt." };
    const price = Number(args.net_price) || 0;
    const rate = [19, 7, 0].includes(Number(args.tax_rate)) ? Number(args.tax_rate) : 19;
    const unit = String(args.unit ?? "Stück") || "Stück";
    const info = db.prepare("INSERT INTO products (name,description,unit,net_price,tax_rate,active) VALUES (?,?,?,?,?,1)").run(nm, null, unit, price, rate);
    return { text: `Artikel angelegt: „${nm}", ${euro(price)} netto, ${rate}% USt.`, action: { label: `Artikel „${nm}"`, href: `/artikel/${Number(info.lastInsertRowid)}` } };
  }
  if (name === "create_invoice") {
    const cname = String(args.customer ?? "").trim().toLowerCase();
    const cust = listCustomers(db).find((c) => c.name.toLowerCase().includes(cname));
    if (!cust) return { text: `Fehler: Kunde „${args.customer}" nicht gefunden. Bitte zuerst anlegen.` };
    const rawItems = Array.isArray(args.items) ? (args.items as Record<string, unknown>[]) : [];
    const items = rawItems.map((it) => ({
      name: String(it.name ?? "Position"), quantity: Number(it.quantity) || 1,
      net_price: Number(it.net_price) || 0, tax_rate: [19, 7, 0].includes(Number(it.tax_rate)) ? Number(it.tax_rate) : 19,
      unit: String(it.unit ?? "Stück") || "Stück",
    }));
    if (items.length === 0) return { text: "Fehler: keine Positionen." };
    const t = computeTotals(items);
    const finalize = args.finalize === true;
    const number = finalize ? nextNumber(db, "rechnung", "RE") : null;
    const issue = today;
    const info = db.prepare(`INSERT INTO invoices (number,kind,customer_id,status,issue_date,service_date,due_date,payment_terms_days,net_total,tax_total,gross_total,sent_date)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(number, "rechnung", cust.id, finalize ? "gesendet" : "entwurf", issue, issue, addDays(issue, 14), 14, t.net, t.tax, t.gross, finalize ? issue : null);
    const iid = Number(info.lastInsertRowid);
    const ins = db.prepare("INSERT INTO invoice_items (invoice_id,pos,name,description,quantity,unit,net_price,tax_rate) VALUES (?,?,?,?,?,?,?,?)");
    items.forEach((it, i) => ins.run(iid, i, it.name, null, it.quantity, it.unit, it.net_price, it.tax_rate));
    return {
      text: `${finalize ? "Rechnung " + number + " festgeschrieben" : "Rechnungsentwurf erstellt"} für ${cust.name} über ${euro(t.gross)} brutto.`,
      action: { label: finalize ? `Rechnung ${number}` : "Entwurf öffnen", href: `/rechnungen/${iid}` },
    };
  }
  return { text: "Unbekanntes Tool." };
}

const SYSTEM = `Du bist der KI-Assistent der Rechnungssoftware RechnungPlus. Du hilfst dem angemeldeten Unternehmer.
- Antworte auf Deutsch, kurz und konkret (Sie-Form).
- Für Kennzahlen ("Wie viel ist offen?", "Umsatz?") nutze get_numbers oder list_unpaid.
- Zum Anlegen von Artikeln nutze create_article, für Rechnungen create_invoice.
- Schreibe eine Rechnung nur mit finalize=true fest, wenn der Nutzer klar "erstellen und senden/festschreiben" sagt; sonst als Entwurf.
- Erfinde keine Zahlen. Wenn ein Kunde nicht existiert, weise darauf hin.
- Fasse ausgeführte Aktionen am Ende kurz zusammen.`;

export async function runAssistant(db: Database.Database, messages: ChatMsg[]): Promise<{ reply: string; actions: { label: string; href?: string }[] }> {
  const convo: ChatMsg[] = [{ role: "system", content: SYSTEM }, ...messages];
  const actions: { label: string; href?: string }[] = [];

  for (let step = 0; step < 5; step++) {
    const res = await fetch(`${AI_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: AI_MODEL, stream: false, tools: TOOLS, options: { temperature: 0.1 }, messages: convo }),
    });
    if (!res.ok) throw new Error(`AI ${res.status}`);
    const data = await res.json();
    const msg = data.message ?? {};
    convo.push({ role: "assistant", content: msg.content ?? "", tool_calls: msg.tool_calls });
    const calls = msg.tool_calls as { function: { name: string; arguments: Record<string, unknown> } }[] | undefined;
    if (!calls || calls.length === 0) {
      return { reply: msg.content?.trim() || "Erledigt.", actions };
    }
    for (const c of calls) {
      const out = executeTool(db, c.function.name, c.function.arguments ?? {});
      if (out.action) actions.push(out.action);
      convo.push({ role: "tool", content: out.text });
    }
  }
  return { reply: "Ich habe die Aktionen ausgeführt.", actions };
}
