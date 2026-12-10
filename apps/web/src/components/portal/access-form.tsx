import Link from "next/link";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PortalLogo } from "./portal-logo";
import { DEFAULT_CLIENT_ID } from "./theme";

/** Magic-link access card. Email send is guarded in demo mode. */
export function AccessForm({
  brandName,
  demo,
}: {
  brandName: string;
  demo: boolean;
}) {
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-[18px] rounded border border-border bg-surface p-8 shadow-[0_20px_50px_rgba(60,30,120,0.08)]">
      <PortalLogo className="h-[52px] w-[160px]" />
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-2xl font-bold">Accede a tus documentos</h1>
        <p className="text-sm leading-relaxed text-muted">
          Facturas, presupuestos y recibos de <strong className="text-ink">{brandName}</strong>.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Tu email
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="tu@empresa.com"
            defaultValue={demo ? "gestion@anaga.example" : undefined}
            className="min-h-11 rounded border border-border-strong bg-bg px-3 text-sm text-ink outline-none focus:border-[var(--portal-accent)]"
          />
        </label>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          className="min-h-12 w-full !border-0 !bg-[var(--portal-accent)] text-[15px] font-semibold text-white"
          title="Este email no se enviará"
          message="En la demo no se envían enlaces de acceso. Crea tu cuenta para que tus clientes entren al portal con un enlace mágico."
        >
          Enviarme el enlace
        </DemoGuardButton>
        {demo ? (
          <Link
            href={`/portal/documentos?cliente=${DEFAULT_CLIENT_ID}`}
            className="min-h-10 text-center text-sm font-semibold text-[var(--portal-accent)] no-underline hover:underline"
          >
            Entrar como cliente de ejemplo
          </Link>
        ) : null}
      </div>
    </div>
  );
}
