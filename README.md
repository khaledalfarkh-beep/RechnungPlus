# PersonalPlus

KI-native HR-Plattform für den deutschen Mittelstand (Arbeitsname). Spec: `docs/superpowers/specs/2026-08-30-personalplus-design.md`

## Stack

Next.js 16 (App Router, TS, Tailwind v4) · better-sqlite3, eine DB-Datei pro Mandant unter `data/tenants/<slug>.db` · keine weiteren Dienste nötig.

## Entwicklung

```bash
npm install
npm run seed        # Demo-Mandant "Muster Logistik GmbH" (wird bei jedem Lauf neu erstellt!)
npm run dev         # http://localhost:3000
npm test            # Vitest (Urlaubskonto-/Datums-Logik)
```

Demo-Logins (Passwort jeweils `demo1234`):

| Rolle | E-Mail |
|---|---|
| Admin | sabine.winter@muster-logistik.de |
| HR | petra.lindner@muster-logistik.de |
| Manager | markus.vogel@muster-logistik.de |
| Mitarbeiter | jonas.berger@muster-logistik.de |

## Mandanten

Dev: Mandant über `PP_TENANT` (Default `demo`). Produktion: `PP_BASE_DOMAIN=example.de` setzen, dann wird `kunde1.example.de` → Mandant `kunde1` aufgelöst. Datei-Uploads liegen unter `data/tenants/<slug>-files/`.

## Stand (Phase 1 fertig)

Kern-HR (Profile, Dokumente, Organigramm, Rollen admin/hr/manager/employee), Abwesenheiten (Urlaub/Krank/Sonderurlaub/Unbezahlt, Genehmigungs-Workflow, Urlaubskonto mit Übertrag, Monats-Board, Privatsphäre: Kollegen sehen nur „abwesend").

Geplant: Phase 2 Zeiterfassung + Gleitzeitkonto · Phase 3 KI-Assistent + MCP/API · Phase 4 Lohn-Export (DATEV) + Reports · Phase 5 Recruiting. Feiertage (Bundesland-abhängig) und i18n (de/en/ar) sind bewusst noch offen.
