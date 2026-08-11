/** Single source for record-type → detail route (naive `${type}s` breaks on Opportunity). */
export const RECORD_ROUTE: Record<string, string> = {
  Lead: "/leads",
  Contact: "/contacts",
  Account: "/accounts",
  Opportunity: "/opportunities",
  Task: "/tasks",
  Approval: "/approvals",
};

export function recordHref(type: string, id: string): string | null {
  const base = RECORD_ROUTE[type];
  return base ? `${base}/${id}` : null;
}

/** Module key → list route base (naive `${module}s` breaks on "opportunity"). */
export const MODULE_ROUTE: Record<string, string> = {
  lead: "/leads",
  contact: "/contacts",
  account: "/accounts",
  opportunity: "/opportunities",
  task: "/tasks",
};

/** List route for a module key, falling back to naive pluralization if unknown. */
export function moduleRoute(module: string): string {
  return MODULE_ROUTE[module] ?? `/${module}s`;
}
