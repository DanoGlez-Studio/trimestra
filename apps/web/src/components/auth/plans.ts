/** Plan labels shown on the sign-up screen when arriving from /precios?plan=. */

const PLAN_LABELS: Record<string, string> = {
  autonomo: "Autónomo",
  pro: "Pro",
  gestoria: "Gestoría",
  selfhosted: "Instálalo tú",
  "self-hosted": "Instálalo tú",
  demo: "Pruébalo ya",
};

/** Resolves a `?plan=` slug to a display name, or null when missing/unknown. */
export function resolvePlanLabel(plan: string | undefined): string | null {
  if (!plan) return null;
  const key = plan.trim().toLowerCase();
  if (!key) return null;
  return PLAN_LABELS[key] ?? plan.trim();
}
