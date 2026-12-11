import Link from "next/link";

/** Shown across the app while the workspace is read-only for lack of a subscription. */
export function NoPlanBanner({ isNew }: { isNew: boolean }) {
  return (
    <div
      role="region"
      aria-label="Aviso de suscripción"
      className="flex flex-wrap items-center gap-3 border-b border-border bg-surface-muted px-5 py-2.5 text-sm text-ink"
    >
      <span className="flex-[1_1_320px]">
        {isNew
          ? "Elige un plan para empezar a guardar datos. Los primeros 14 días son gratis."
          : "Tu suscripción no está activa: puedes consultar y descargar tus datos, pero no modificarlos."}
      </span>
      <Link href={isNew ? "/checkout" : "/app/suscripcion"} className="font-semibold text-link">
        {isNew ? "Elegir plan" : "Ver mi suscripción"}
      </Link>
    </div>
  );
}
