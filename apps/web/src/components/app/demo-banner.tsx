import Link from "next/link";

/** Full notice, from 1024 px up. Smaller screens use `CompactDemoBanner`. */
export function DemoBanner() {
  return (
    <div
      role="region"
      aria-label="Aviso de demo"
      className="flex flex-wrap items-center gap-3 border-b max-lg:hidden border-[#f0d58a] bg-[#fff4d6] px-5 py-2.5 text-sm text-[#4a3500]"
    >
      <span className="bg-[#4a3500] px-[7px] py-[3px] text-[11px] font-bold tracking-[.08em] text-[#fff4d6]">DEMO</span>
      <span className="flex-[1_1_320px]">
        Estás en la demo: todos los datos son ficticios y se borran cada día a las 00:00. Los emails y pagos no se
        envían de verdad.
      </span>
      <Link href="/registro" className="bg-[#0b1220] px-3.5 py-2 text-[13px] font-semibold text-white">
        Crear mi cuenta
      </Link>
      <Link href="/instalar" className="text-[13px] font-semibold text-[#4a3500] underline">
        Instálalo tú (Docker)
      </Link>
      <Link href="/" className="text-[13px] font-semibold text-[#4a3500] underline">
        Volver a la web
      </Link>
    </div>
  );
}

const COMPACT_LINK = "flex min-h-11 items-center whitespace-nowrap px-2.5 font-semibold underline";

/** One-line notice for phones and tablets. On phones the secondary links go in a menu. */
export function CompactDemoBanner() {
  return (
    <div
      role="region"
      aria-label="Aviso de demo"
      className="sticky top-0 z-20 flex h-(--app-top) items-center gap-2 bg-warning pl-3 pr-2 pt-[env(safe-area-inset-top)] text-[13px] text-[#0b1220] lg:hidden"
    >
      <strong className="rounded bg-[#0b1220] px-[7px] py-0.5 text-[11px] tracking-[.04em] text-warning">DEMO</strong>
      <span className="min-w-0 flex-1 truncate font-medium">
        Datos ficticios<span className="max-md:hidden">, se borran cada día</span>
      </span>
      <Link
        href="/registro"
        className="relative flex min-h-9 items-center whitespace-nowrap rounded bg-[#0b1220] px-3 font-bold text-white after:absolute after:inset-x-0 after:-inset-y-1"
      >
        Crear mi cuenta
      </Link>
      <Link href="/instalar" className={`${COMPACT_LINK} max-md:hidden`}>
        Instálalo tú
      </Link>
      <Link href="/" className={`${COMPACT_LINK} max-md:hidden`}>
        Volver a la web
      </Link>
      <button
        type="button"
        popoverTarget="demo-menu"
        aria-label="Más opciones de la demo"
        className="flex size-11 shrink-0 items-center justify-center rounded text-lg font-bold md:hidden"
      >
        <span aria-hidden="true">···</span>
      </button>
      <div
        id="demo-menu"
        popover="auto"
        className="fixed inset-auto right-2 top-(--app-top) m-0 w-[220px] rounded border border-border bg-surface p-1.5 text-[15px] font-medium text-ink shadow-[0_12px_32px_rgba(0,0,0,.25)]"
      >
        <Link href="/instalar" className="flex h-11 items-center rounded px-2.5 hover:bg-surface-muted">
          Instálalo tú
        </Link>
        <Link href="/" className="flex h-11 items-center rounded px-2.5 hover:bg-surface-muted">
          Volver a la web
        </Link>
      </div>
    </div>
  );
}
