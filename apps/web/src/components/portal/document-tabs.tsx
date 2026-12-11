import Link from "next/link";
import { portalLink } from "./theme";

export type PortalTab = "facturas" | "presupuestos" | "recibos";

const TABS: { id: PortalTab; label: string }[] = [
  { id: "facturas", label: "Facturas" },
  { id: "presupuestos", label: "Presupuestos" },
  { id: "recibos", label: "Recibos" },
];

export function parsePortalTab(raw: string | string[] | undefined): PortalTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "presupuestos" || value === "recibos" || value === "facturas") return value;
  return "facturas";
}

/** URL-driven tabs (no client JS) so Suspense/prerender stay happy. */
export function DocumentTabs({
  tab,
  query,
  counts,
}: {
  tab: PortalTab;
  /** `cliente=…` in the demo, empty elsewhere. */
  query: string;
  counts: Record<PortalTab, number>;
}) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-border">
      {TABS.map((item) => {
        const selected = item.id === tab;
        return (
          <Link
            key={item.id}
            role="tab"
            aria-selected={selected}
            href={portalLink("/portal/documentos", query, `tab=${item.id}`)}
            className={`border-b-2 px-3.5 py-3 text-[15px] no-underline ${
              selected ? "font-bold text-ink" : "font-medium text-ink"
            }`}
            style={{ borderBottomColor: selected ? "var(--portal-accent)" : "transparent" }}
          >
            {item.label} ({counts[item.id]})
          </Link>
        );
      })}
    </div>
  );
}
