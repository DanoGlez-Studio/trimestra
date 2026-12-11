"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/ui/logo";
import { ADMIN_NAV_ITEM, NAV_ITEMS } from "./nav";

export interface SidebarBadges {
  [href: string]: { count: number; tone: "danger" | "warning" } | undefined;
}

export function Sidebar({
  demo,
  admin = false,
  user,
  badges = {},
}: {
  demo: boolean;
  /** Adds the internal panel. Hiding the link is not the protection: the page checks access itself. */
  admin?: boolean;
  user: { name: string; initials: string; subtitle: string };
  badges?: SidebarBadges;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    await authClient.signOut();
    router.push("/login");
  };
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

  return (
    <nav
      aria-label="Aplicación"
      className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-[18px] border-r border-chrome-border bg-chrome px-3.5 py-5 text-chrome-soft max-lg:hidden"
    >
      <div className="flex items-center gap-2.5 px-2 py-1">
        <Logo size={26} />
        <span className="font-display text-xl font-bold text-white">Trimestra</span>
        {demo && (
          <span className="ml-auto bg-warning px-1.5 py-[3px] text-[10px] font-semibold tracking-[.08em] text-chrome">
            DEMO
          </span>
        )}
      </div>

      <Link
        href="/app/facturas/nueva"
        className="flex min-h-11 items-center justify-center gap-2 bg-brand p-[11px] text-sm font-semibold text-chrome"
      >
        + Nueva factura
      </Link>

      <ul className="flex flex-col gap-0.5">
        {(admin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS).map((item) => {
          const active = isActive(item.href);
          const badge = badges[item.href];
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 border-l-2 px-2.5 py-2.5 text-sm ${
                  active
                    ? "border-brand bg-chrome-raised font-semibold text-white"
                    : "border-transparent text-chrome-soft hover:text-white"
                }`}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={item.icon} />
                </svg>
                <span className="flex-1">{item.label}</span>
                {badge && badge.count > 0 && (
                  <span
                    className={`px-1.5 py-px text-[11px] font-semibold text-chrome ${
                      badge.tone === "danger" ? "bg-[#f87171]" : "bg-warning"
                    }`}
                  >
                    {badge.count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex items-center gap-2.5 border-t border-chrome-border px-2 py-3">
        <span className="flex size-[34px] items-center justify-center bg-brand-blue text-[13px] font-semibold text-white">
          {user.initials}
        </span>
        <span className="flex flex-col gap-0.5 text-[13px]">
          <span className="font-medium text-white">{user.name}</span>
          <span className="text-chrome-muted">{user.subtitle}</span>
        </span>
        {!demo && (
          <button
            type="button"
            onClick={signOut}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="ml-auto flex size-9 items-center justify-center text-chrome-muted hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
            </svg>
          </button>
        )}
      </div>
    </nav>
  );
}
