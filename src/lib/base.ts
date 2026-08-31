// Plain <a> tags bypass Next's basePath handling — prefix them manually.
export function withBase(p: string): string {
  return (process.env.RP_BASE_PATH ?? "") + p;
}
