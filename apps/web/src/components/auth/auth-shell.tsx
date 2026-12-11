import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { DEMO_URL } from "@/lib/mode";

/** Split marketing + form layout shared by /registro and /login. */
export function AuthShell({
  active,
  title,
  children,
}: {
  /** Null on pages that are neither, such as the password reset. */
  active: "registro" | "login" | null;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-wrap text-ink">
      <aside
        className="flex flex-[1_1_480px] flex-col justify-between gap-10 bg-chrome px-12 py-12 text-chrome-ink max-sm:px-6 max-sm:py-10"
        style={{
          backgroundImage:
            "repeating-linear-gradient(30deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 46px), repeating-linear-gradient(150deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 46px)",
        }}
      >
        <Link href="/" className="inline-flex items-center gap-2.5 no-underline">
          <Logo size={26} />
          <strong className="font-display text-xl text-white">Trimestra</strong>
        </Link>
        <div className="flex flex-col gap-4">
          <h1 className="m-0 font-display text-[52px] leading-[1.02] tracking-[-0.03em] text-white max-sm:text-4xl">
            Cierra el trimestre
            <br />
            <span className="text-brand">sin abrir una hoja de cálculo.</span>
          </h1>
          <p className="m-0 max-w-[460px] text-[17px] leading-relaxed text-chrome-soft">
            Crea tu cuenta en un minuto. Te guiamos con tus datos fiscales, tu región y tu primera
            factura.
          </p>
        </div>
        <span className="text-[13px] text-chrome-muted">
          ¿Solo quieres mirar?{" "}
          <Link href={DEMO_URL} className="text-brand no-underline">
            Abre la demo
          </Link>
        </span>
      </aside>

      <section className="flex flex-[1_1_480px] items-center justify-center bg-surface px-6 py-12">
        <div className="flex w-full max-w-[380px] flex-col gap-[18px]">
          <div
            role="tablist"
            aria-label="Acceso"
            className="flex gap-1 rounded bg-surface-muted p-1"
          >
            <AuthTab href="/registro" selected={active === "registro"}>
              Crear cuenta
            </AuthTab>
            <AuthTab href="/login" selected={active === "login"}>
              Entrar
            </AuthTab>
          </div>
          <h2 className="m-0 font-display text-[28px] text-ink">{title}</h2>
          {children}
        </div>
      </section>
    </div>
  );
}

function AuthTab({
  href,
  selected,
  children,
}: {
  href: string;
  selected: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      role="tab"
      aria-selected={selected}
      className={`flex-1 rounded-[3px] px-2 py-2.5 text-center text-sm font-semibold text-ink no-underline ${
        selected ? "bg-surface" : "bg-transparent"
      }`}
    >
      {children}
    </Link>
  );
}
