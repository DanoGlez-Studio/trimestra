"use client";

import { WorkspaceSwitcher } from "./workspace-switcher";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Logo } from "@/components/ui/logo";
import { ADMIN_NAV_ITEM, isActiveHref, NAV_ITEMS, type NavBadges, type NavItem, type NavUser } from "./nav";
import { useSignOut } from "./use-sign-out";

interface NavProps {
  demo: boolean;
  /** Adds the internal panel, as in the desktop sidebar. */
  admin?: boolean;
  user: NavUser;
  badges?: NavBadges;
}

type Panel = "menu" | "create";

const PLUS = "M12 5v14M5 12h14";
const CLOSE = "M6 6l12 12M18 6L6 18";
const GRID = "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z";
const MENU = "M4 7h16M4 12h16M4 17h16";
const SIGN_OUT = "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10";

const byHref = (href: string) => NAV_ITEMS.find((item) => item.href === href)!;

/** Sections with their own button on the phone bar; the rest go in "Más". */
const PRIMARY = ["/app", "/app/facturas", "/app/gastos"];
const SECONDARY_ITEMS = NAV_ITEMS.filter((item) => !PRIMARY.includes(item.href));

const CREATE_ITEMS = [
  { href: "/app/facturas/nueva", title: "Nueva factura", hint: "El número se asigna al emitirla", icon: byHref("/app/facturas").icon },
  { href: "/app/gastos/nuevo", title: "Nuevo gasto", hint: "Apunta una compra o un recibo", icon: byHref("/app/gastos").icon },
  { href: "/app/presupuestos/nuevo", title: "Nuevo presupuesto", hint: "Conviértelo en factura si lo aceptan", icon: byHref("/app/presupuestos").icon },
  { href: "/app/clientes?nuevo=1", title: "Nuevo cliente", hint: "Guarda sus datos para facturarle", icon: byHref("/app/clientes").icon },
];

function Icon({ d, size = 24, strokeWidth = 1.75 }: { d: string; size?: number; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

/**
 * One open panel at a time. It closes with Escape, by tapping outside or when
 * the focus leaves the navigation, and gives the focus back to its button.
 */
function usePanel() {
  const [panel, setPanel] = useState<Panel | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = (restoreFocus = true) => {
    setPanel(null);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const toggle = (next: Panel, trigger: HTMLElement) => {
    if (panel === next) {
      close();
      return;
    }
    triggerRef.current = trigger;
    setPanel(next);
  };

  useEffect(() => {
    if (!panel) return;
    panelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPanel(null);
      triggerRef.current?.focus();
    };
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panel]);

  const onBlur = (event: React.FocusEvent) => {
    const next = event.relatedTarget;
    if (next && !navRef.current?.contains(next)) close(false);
  };

  return { panel, toggle, close, navRef, panelRef, onBlur };
}

function Scrim({ onClose, className }: { onClose: () => void; className: string }) {
  return <div aria-hidden="true" onClick={onClose} className={`fixed inset-0 z-30 bg-[rgba(5,7,13,.58)] ${className}`} />;
}

function Badge({ badge, className = "" }: { badge: NavBadges[string]; className?: string }) {
  if (!badge) return null;
  return (
    <span
      aria-hidden="true"
      className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-[5px] text-[11px] font-bold text-chrome ${
        badge.tone === "danger" ? "bg-[#f87171]" : "bg-warning"
      } ${className}`}
    >
      {badge.count > 9 ? "9+" : badge.count}
    </span>
  );
}

const withBadge = (label: string, badge: NavBadges[string]) => (badge ? `${label}, ${badge.label}` : undefined);

function Avatar({ initials }: { initials: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-chrome"
    >
      {initials}
    </span>
  );
}

/** Section row with its full name, for "Más" and the tablet drawer. */
function PanelLink({
  item,
  active,
  badge,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  badge?: NavBadges[string];
  onNavigate: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={withBadge(item.label, badge)}
      className={`relative flex min-h-12 items-center gap-3.5 rounded px-3 text-[15px] ${
        active
          ? "bg-chrome-raised font-bold text-brand before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-r before:bg-brand"
          : "font-medium text-chrome-soft hover:text-white"
      }`}
    >
      <Icon d={item.icon} size={22} />
      <span className="flex-1">{item.label}</span>
      <Badge badge={badge} />
    </Link>
  );
}

function CreatePanel({
  id,
  panelRef,
  onNavigate,
  className,
}: {
  id: string;
  panelRef: RefObject<HTMLDivElement | null>;
  onNavigate: () => void;
  className: string;
}) {
  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label="Crear"
      tabIndex={-1}
      className={`fixed overflow-y-auto rounded bg-chrome px-2 py-2.5 text-white shadow-[0_12px_32px_rgba(0,0,0,.35)] outline-none ${className}`}
    >
      <span className="block px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-[.06em] text-chrome-muted">Crear</span>
      {CREATE_ITEMS.map((item, index) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          className={`flex min-h-[60px] items-center gap-3.5 rounded px-3 py-2 hover:bg-chrome-raised ${
            index === 0 ? "bg-chrome-raised" : ""
          }`}
        >
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded ${
              index === 0 ? "bg-action text-white" : "bg-chrome-border text-chrome-soft"
            }`}
          >
            <Icon d={item.icon} size={22} />
          </span>
          <span className="flex flex-col gap-0.5">
            <strong className="text-[15px]">{item.title}</strong>
            <span className="text-[13px] text-chrome-muted">{item.hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Bottom bar for phones (below 768 px). */
export function MobileNav({ demo, admin, user, badges = {} }: NavProps) {
  const pathname = usePathname();
  const signOut = useSignOut();
  const { panel, toggle, close, navRef, panelRef, onBlur } = usePanel();
  const touchStart = useRef<number | null>(null);
  const id = useId();

  const dismiss = () => close(false);
  const secondaryItems = admin ? [...SECONDARY_ITEMS, ADMIN_NAV_ITEM] : SECONDARY_ITEMS;
  const inSecondary = secondaryItems.some((item) => isActiveHref(pathname, item.href));

  const tab = (href: string) => {
    const item = byHref(href);
    const current = isActiveHref(pathname, href);
    return (
      <Link
        href={href}
        onClick={dismiss}
        aria-current={current ? "page" : undefined}
        aria-label={withBadge(item.label, badges[href])}
        className={tabClass(current && !panel)}
      >
        <TabFace icon={item.icon} label={item.label} />
        <Badge badge={badges[href]} className="absolute left-1/2 top-2 ml-1 ring-2 ring-chrome" />
      </Link>
    );
  };

  return (
    <>
      {panel && <Scrim onClose={() => close()} className="md:hidden" />}
      <nav
        ref={navRef}
        onBlur={onBlur}
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-chrome-border bg-chrome pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="flex h-[63px]">
          {tab("/app")}
          {tab("/app/facturas")}
          <button
            type="button"
            aria-expanded={panel === "create"}
            aria-controls={`${id}-create`}
            onClick={(event) => toggle("create", event.currentTarget)}
            className="flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-white"
          >
            <span
              className={`flex h-[34px] w-12 items-center justify-center rounded ${
                panel === "create" ? "bg-chrome-border" : "bg-action"
              }`}
            >
              <Icon d={panel === "create" ? CLOSE : PLUS} strokeWidth={2.25} />
            </span>
            {panel === "create" ? "Cerrar" : "Crear"}
          </button>
          {tab("/app/gastos")}
          <button
            type="button"
            aria-expanded={panel === "menu"}
            aria-controls={`${id}-menu`}
            onClick={(event) => toggle("menu", event.currentTarget)}
            className={tabClass(panel === "menu" || (inSecondary && !panel))}
          >
            <TabFace icon={panel === "menu" ? CLOSE : GRID} label="Más" />
          </button>
        </div>

        {panel === "create" && (
          <CreatePanel
            id={`${id}-create`}
            panelRef={panelRef}
            onNavigate={dismiss}
            className="inset-x-2 bottom-[calc(72px+env(safe-area-inset-bottom))] max-h-[calc(100dvh-88px-env(safe-area-inset-bottom))]"
          />
        )}

        {panel === "menu" && (
          <div
            ref={panelRef}
            id={`${id}-menu`}
            role="dialog"
            aria-label="Más secciones"
            tabIndex={-1}
            onTouchStart={(event) => {
              // Only a drag from the top of the panel closes it; further down it is a scroll.
              touchStart.current = event.currentTarget.scrollTop === 0 ? event.touches[0].clientY : null;
            }}
            onTouchEnd={(event) => {
              if (touchStart.current !== null && event.changedTouches[0].clientY - touchStart.current > 60) close();
            }}
            className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] max-h-[calc(100dvh-80px-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain rounded-t bg-chrome px-2 pb-2.5 pt-2 text-white outline-none"
          >
            <span aria-hidden="true" className="mx-auto mb-2 mt-0.5 block h-1 w-9 rounded-full bg-[#3a4456]" />
            <div className="flex items-center gap-3 border-b border-chrome-border px-2.5 pb-3 pt-2">
              <Avatar initials={user.initials} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="truncate text-[15px]">{user.name}</strong>
                <span className="truncate text-[13px] text-chrome-muted">{user.subtitle}</span>
              </span>
            </div>
            {user.workspaces ? <WorkspaceSwitcher workspaces={user.workspaces} className="px-2.5 pt-2" /> : null}
            <div className="flex flex-col pt-1.5">
              {secondaryItems.map((item) => (
                <PanelLink
                  key={item.href}
                  item={item}
                  active={isActiveHref(pathname, item.href)}
                  badge={badges[item.href]}
                  onNavigate={dismiss}
                />
              ))}
            </div>
            {!demo && (
              <div className="mt-1.5 border-t border-chrome-border pt-1.5">
                <button
                  type="button"
                  onClick={signOut}
                  className="flex min-h-12 w-full items-center gap-3.5 px-3 text-[15px] font-semibold text-[#f87171]"
                >
                  <Icon d={SIGN_OUT} size={22} />
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </>
  );
}

const tabClass = (active: boolean) =>
  `relative isolate flex flex-1 flex-col items-center justify-center gap-1 text-[11px] ${
    active
      ? "font-bold text-brand before:absolute before:inset-x-[5px] before:inset-y-1.5 before:-z-10 before:rounded before:bg-chrome-raised after:absolute after:inset-x-[18px] after:top-0 after:h-0.5 after:bg-brand"
      : "font-medium text-chrome-soft"
  }`;

function TabFace({ icon, label }: { icon: string; label: string }) {
  return (
    <>
      <Icon d={icon} />
      <span>{label}</span>
    </>
  );
}

/** Side rail for tablets (768 to 1023 px), with a drawer for the full names and the account. */
export function TabletNav({ demo, admin, user, badges = {} }: NavProps) {
  const pathname = usePathname();
  const signOut = useSignOut();
  const { panel, toggle, close, navRef, panelRef, onBlur } = usePanel();
  const id = useId();
  const dismiss = () => close(false);
  const items = admin ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS;

  return (
    <div className="w-24 shrink-0 bg-chrome max-md:hidden lg:hidden">
      {panel && <Scrim onClose={() => close()} className="max-md:hidden lg:hidden" />}
      <nav
        ref={navRef}
        onBlur={onBlur}
        aria-label="Navegación principal"
        className="sticky top-(--app-top) z-40 h-[calc(100dvh-var(--app-top))] bg-chrome"
      >
        <RailColumn>
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={panel === "menu"}
            aria-controls={`${id}-menu`}
            onClick={(event) => toggle("menu", event.currentTarget)}
            className="mb-1 flex size-11 shrink-0 items-center justify-center text-chrome-soft hover:text-white"
          >
            <Icon d={MENU} />
          </button>
          <button
            type="button"
            aria-expanded={panel === "create"}
            aria-controls={`${id}-create`}
            onClick={(event) => toggle("create", event.currentTarget)}
            className={`mb-2 flex h-12 w-[72px] shrink-0 flex-col items-center justify-center gap-px rounded text-[11px] font-semibold text-white ${
              panel === "create" ? "bg-chrome-border" : "bg-action"
            }`}
          >
            <Icon d={panel === "create" ? CLOSE : PLUS} size={22} strokeWidth={2} />
            {panel === "create" ? "Cerrar" : "Crear"}
          </button>
          {items.map((item) => {
            const active = isActiveHref(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={dismiss}
                aria-current={active ? "page" : undefined}
                aria-label={withBadge(item.label, badges[item.href])}
                className={`relative flex min-h-[58px] w-[84px] shrink-0 flex-col items-center justify-center gap-[3px] rounded px-1 py-1.5 text-center text-[11px] leading-tight ${
                  active
                    ? "bg-chrome-raised font-bold text-brand before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-r before:bg-brand"
                    : "font-medium text-chrome-soft hover:text-white"
                }`}
              >
                <Icon d={item.icon} />
                {item.short ?? item.label}
                <Badge badge={badges[item.href]} className="absolute left-12 top-1 ring-2 ring-chrome" />
              </Link>
            );
          })}
          <button
            type="button"
            aria-label={`Cuenta de ${user.name}`}
            aria-expanded={panel === "menu"}
            aria-controls={`${id}-menu`}
            onClick={(event) => toggle("menu", event.currentTarget)}
            className="mt-auto flex size-11 shrink-0 items-center justify-center"
          >
            <Avatar initials={user.initials} />
          </button>
        </RailColumn>

        {panel === "create" && (
          <CreatePanel
            id={`${id}-create`}
            panelRef={panelRef}
            onNavigate={dismiss}
            className="left-[calc(104px+env(safe-area-inset-left))] top-[calc(var(--app-top)+12px)] max-h-[calc(100dvh-var(--app-top)-24px)] w-[340px]"
          />
        )}

        {panel === "menu" && (
          <div
            ref={panelRef}
            id={`${id}-menu`}
            role="dialog"
            aria-label="Menú"
            tabIndex={-1}
            className="fixed bottom-0 left-0 top-(--app-top) flex w-[calc(300px+env(safe-area-inset-left))] flex-col overflow-y-auto overscroll-contain bg-chrome px-2.5 pb-3.5 pl-[calc(10px+env(safe-area-inset-left))] pt-2 text-white shadow-[12px_0_32px_rgba(0,0,0,.35)] outline-none"
          >
            <div className="flex h-[52px] shrink-0 items-center gap-2.5 px-1.5">
              <Logo size={22} />
              <strong className="flex-1 font-display text-[19px]">Trimestra</strong>
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => close()}
                className="flex size-11 items-center justify-center text-chrome-soft hover:text-white"
              >
                <Icon d={CLOSE} size={22} />
              </button>
            </div>
            <Link
              href="/app/facturas/nueva"
              onClick={dismiss}
              className="mb-2.5 mt-1.5 flex min-h-11 shrink-0 items-center justify-center gap-2 rounded bg-action text-[15px] font-bold text-white"
            >
              <Icon d={PLUS} size={18} strokeWidth={2.25} />
              Nueva factura
            </Link>
            {items.map((item) => (
              <PanelLink
                key={item.href}
                item={item}
                active={isActiveHref(pathname, item.href)}
                badge={badges[item.href]}
                onNavigate={dismiss}
              />
            ))}
            <div className="mt-auto flex items-center gap-2.5 border-t border-chrome-border pl-1.5 pt-2.5">
              <Avatar initials={user.initials} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <strong className="truncate text-sm">{user.name}</strong>
                <span className="truncate text-xs text-chrome-muted">{user.subtitle}</span>
              </span>
              {!demo && (
                <button
                  type="button"
                  aria-label="Cerrar sesión"
                  onClick={signOut}
                  className="flex min-h-11 items-center gap-1.5 px-2.5 text-sm font-semibold text-[#f87171]"
                >
                  <Icon d={SIGN_OUT} size={20} />
                  Salir
                </button>
              )}
            </div>
          </div>
        )}
      </nav>
    </div>
  );
}

/** Scrolls on its own when the screen is too short, such as a phone in landscape. */
function RailColumn({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center gap-0.5 overflow-y-auto overscroll-contain pb-3 pt-1 [scrollbar-width:none]">
      {children}
    </div>
  );
}
