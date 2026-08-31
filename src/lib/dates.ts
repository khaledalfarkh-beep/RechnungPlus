// All dates are ISO strings (YYYY-MM-DD), timezone-free by design.

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function isWeekend(iso: string): boolean {
  const dow = fromIso(iso).getDay();
  return dow === 0 || dow === 6;
}

export function addDays(iso: string, n: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

// Working days Mon–Fri, inclusive. Public holidays are a later phase
// (needs per-tenant Bundesland config).
export function workdaysBetween(startIso: string, endIso: string): number {
  if (endIso < startIso) return 0;
  let count = 0;
  for (let d = startIso; d <= endIso; d = addDays(d, 1)) {
    if (!isWeekend(d)) count++;
  }
  return count;
}

export function monthDays(year: number, month: number): string[] {
  // month is 1-based
  const days: string[] = [];
  const last = new Date(year, month, 0).getDate();
  for (let i = 1; i <= last; i++) {
    days.push(`${year}-${String(month).padStart(2, "0")}-${String(i).padStart(2, "0")}`);
  }
  return days;
}

const MONTHS_DE = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];
const WEEKDAYS_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const WEEKDAYS_DE_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

export function formatDe(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function formatDeShort(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}.${m}.`;
}

export function monthNameDe(month: number): string {
  return MONTHS_DE[month - 1];
}

export function weekdayShortDe(iso: string): string {
  return WEEKDAYS_DE[fromIso(iso).getDay()];
}

export function longDateDe(iso: string): string {
  const d = fromIso(iso);
  return `${WEEKDAYS_DE_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS_DE[d.getMonth()]} ${d.getFullYear()}`;
}
