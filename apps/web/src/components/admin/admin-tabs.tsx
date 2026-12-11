import Link from "next/link";

const TABS = [
  { id: "personas", href: "/app/admin", label: "Personas y planes" },
  { id: "codigos", href: "/app/admin/codigos", label: "Códigos de descuento" },
] as const;

export function AdminTabs({ current }: { current: (typeof TABS)[number]["id"] }) {
  return (
    <nav aria-label="Secciones de administración" className="flex flex-wrap gap-x-5 border-b border-border">
      {TABS.map(({ id, href, label }) => (
        <Link
          key={id}
          href={href}
          aria-current={id === current ? "page" : undefined}
          className={`-mb-px inline-flex min-h-11 items-center border-b-2 text-sm no-underline ${
            id === current ? "border-action font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
