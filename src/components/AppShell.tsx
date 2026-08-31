import Link from "next/link";
import type { ReactNode } from "react";
import { FileText, LayoutDashboard, LogOut, Package, Settings, Users } from "lucide-react";
import { logoutAction } from "@/lib/actions";
import type { Session } from "@/lib/session";
import { getSetting } from "@/lib/data";
import { Avatar } from "./ui";
import { AssistantWidget } from "./AssistantWidget";

export function AppShell({
  session,
  active,
  children,
}: {
  session: Session;
  active: string;
  children: ReactNode;
}) {
  const { user, db } = session;
  const company = getSetting(db, "company_name") ?? "RechnungPlus";

  const nav = [
    { href: "/", key: "dashboard", label: "Übersicht", icon: LayoutDashboard },
    { href: "/rechnungen", key: "rechnungen", label: "Rechnungen", icon: FileText },
    { href: "/kunden", key: "kunden", label: "Kunden", icon: Users },
    { href: "/artikel", key: "artikel", label: "Artikel", icon: Package },
    { href: "/einstellungen", key: "einstellungen", label: "Einstellungen", icon: Settings },
  ];

  const displayName = user.name ?? user.email;

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col bg-pine-ink text-white max-lg:hidden">
        <div className="px-6 pb-6 pt-7">
          <p className="font-display text-lg font-bold tracking-tight text-white">
            Rechnung<span className="text-pine-bright">Plus</span>
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-white/50">{company}</p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={17} strokeWidth={2} className={isActive ? "text-pine-bright" : ""} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={displayName} hue={222} size={34} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="truncate text-[11px] text-white/50">Angemeldet</p>
            </div>
            <form action={logoutAction}>
              <button className="rounded-lg p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white" title="Abmelden">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-pine-ink px-4 py-3 text-white lg:hidden no-print">
        <p className="font-display text-base font-bold">
          Rechnung<span className="text-pine-bright">Plus</span>
        </p>
        <nav className="flex gap-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.key} href={item.href} aria-label={item.label}
                className={`rounded-lg p-2 ${active === item.key ? "bg-white/15 text-pine-bright" : "text-white/60"}`}>
                <Icon size={18} />
              </Link>
            );
          })}
        </nav>
      </div>

      <main className="min-w-0 flex-1 px-5 pb-16 pt-20 lg:ml-60 lg:px-10 lg:pt-8">{children}</main>

      <AssistantWidget apiBase={process.env.RP_BASE_PATH ?? ""} name={displayName.split(" ")[0]} />
    </div>
  );
}
