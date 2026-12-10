import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

/** Minimal chrome header for the public checkout flow. */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="bg-chrome">
        <div className="mx-auto flex max-w-[1040px] items-center gap-2.5 px-6 py-4">
          <Logo size={22} />
          <strong className="font-display text-lg font-bold text-white">Trimestra</strong>
          <span className="flex-1" />
          <span className="text-[13px] text-chrome-muted">Pago seguro</span>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1040px] flex-wrap items-start gap-7 px-6 py-10">{children}</main>
    </div>
  );
}
