import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { runAssistant, type ChatMsg } from "@/lib/ai";
import { revalidatePath } from "next/cache";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });
  let body: { messages?: ChatMsg[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültig" }, { status: 400 }); }
  const messages = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!messages.length) return NextResponse.json({ error: "Keine Frage" }, { status: 400 });
  try {
    const { reply, actions } = await runAssistant(session.db, messages);
    if (actions.length) revalidatePath("/", "layout");
    return NextResponse.json({ reply, actions });
  } catch {
    return NextResponse.json({ reply: "Der Assistent ist gerade nicht erreichbar.", actions: [] });
  }
}
