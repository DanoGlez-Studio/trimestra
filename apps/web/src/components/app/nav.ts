export interface NavItem {
  href: string;
  label: string;
  /** Shorter label for the tablet rail. */
  short?: string;
  /** SVG path data for a 24×24 stroke icon. */
  icon: string;
}

/** Unread-style counters by section. `label` is read aloud after the section name. */
export interface NavBadges {
  [href: string]: { count: number; tone: "danger" | "warning"; label: string } | undefined;
}

export interface NavUser {
  name: string;
  initials: string;
  subtitle: string;
  /** The workspaces the person can open, when there is more than one. */
  workspaces?: { id: string; name: string; current: boolean }[];
}

export function isActiveHref(pathname: string, href: string): boolean {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/app", label: "Inicio", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/app/facturas", label: "Facturas", icon: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { href: "/app/presupuestos", label: "Presupuestos", icon: "M9 4h6v3H9zM15 6h3v15H6V6h3M9 12h6M9 16h4" },
  {
    href: "/app/clientes",
    label: "Clientes",
    icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5",
  },
  { href: "/app/gastos", label: "Gastos", icon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  { href: "/app/impuestos", label: "Impuestos y trimestres", short: "Impuestos", icon: "M4 5h16v16H4zM4 9h16M8 3v4M16 3v4M9 17l6-6" },
  { href: "/app/seguridad-social", label: "Seguridad Social", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
  { href: "/app/contratos", label: "Contratos", icon: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4" },
  { href: "/app/documentos", label: "Documentos", icon: "M3 6h6l2 2h10v11H3z" },
  { href: "/app/ajustes", label: "Ajustes", icon: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4" },
];

/** Only for the people who run the hosted edition (see lib/admin/access). */
export const ADMIN_NAV_ITEM: NavItem = {
  href: "/app/admin",
  label: "Administración",
  icon: "M4 20V10M10 20V4M16 20v-8M22 20H2",
};
