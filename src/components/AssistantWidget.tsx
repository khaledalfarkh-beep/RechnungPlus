"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Send, Sparkles, X } from "lucide-react";
import { withBase } from "@/lib/base";

interface Action { label: string; href?: string }
interface Msg { role: "user" | "assistant"; content: string; actions?: Action[] }

const SUGGESTIONS = [
  "Wie viel ist aktuell offen?",
  "Welche Rechnungen sind überfällig?",
  "Lege den Artikel Beratung für 90 € (19%) an",
  "Erstelle einen Rechnungsentwurf für Café Sonnenschein über 3 Std. Beratung à 95 €",
];

export function AssistantWidget({ apiBase, name }: { apiBase: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/assistant`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.content })) }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: data.reply ?? "—", actions: data.actions ?? [] }]);
      if ((data.actions ?? []).length) router.refresh();
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Entschuldigung, der Assistent ist gerade nicht erreichbar." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen((o) => !o)} aria-label="KI-Assistent"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-pine text-white shadow-lg shadow-pine/30 transition hover:bg-pine-deep no-print">
        {open ? <X size={22} /> : <Sparkles size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-40 flex h-[34rem] max-h-[calc(100vh-8rem)] w-[min(25rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-2xl no-print">
          <div className="flex items-center gap-2 border-b border-line-soft bg-pine-ink px-4 py-3 text-white">
            <Sparkles size={17} className="text-pine-bright" />
            <div><p className="text-sm font-semibold">KI-Assistent</p><p className="text-[11px] text-white/50">Zahlen, Artikel &amp; Rechnungen</p></div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 && (
              <div>
                <p className="text-sm text-muted">Hallo {name}! Fragen Sie mich nach Zahlen oder lassen Sie mich Artikel und Rechnungen anlegen. Zum Beispiel:</p>
                <div className="mt-3 space-y-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => send(s)} className="block w-full rounded-xl border border-line px-3 py-2 text-left text-sm text-ink transition hover:border-pine hover:text-pine">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-sm ${m.role === "user" ? "bg-pine text-white" : "bg-line-soft text-ink"}`}>
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.actions?.map((a, j) => a.href ? (
                    <Link key={j} href={withBase(a.href)} onClick={() => setOpen(false)} className="mt-2 flex items-center gap-1.5 rounded-lg bg-pine px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-pine-deep">
                      {a.label} <ArrowRight size={13} />
                    </Link>
                  ) : null)}
                </div>
              </div>
            ))}
            {busy && <div className="flex justify-start"><div className="rounded-2xl bg-line-soft px-3.5 py-2 text-sm text-muted">…</div></div>}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-line-soft p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ihre Anweisung …" className="min-w-0 flex-1 rounded-xl border border-line bg-card px-3 py-2 text-sm focus:border-pine focus:outline-none" />
            <button disabled={busy || !input.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pine text-white transition hover:bg-pine-deep disabled:opacity-40" aria-label="Senden"><Send size={16} /></button>
          </form>
        </div>
      )}
    </>
  );
}
