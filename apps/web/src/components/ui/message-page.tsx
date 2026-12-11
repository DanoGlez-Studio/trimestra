import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";

/** Whole-window message outside the app: page not found, unexpected error. */
export function MessagePage({ title, hint, actions }: { title: string; hint: string; actions: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-bg px-6 py-16 text-center text-ink">
      <Link href="/" className="flex items-center gap-2.5">
        <Logo size={30} />
        <strong className="font-display text-xl font-bold">Trimestra</strong>
      </Link>
      <h1 className="m-0 font-display text-4xl font-bold tracking-tight">{title}</h1>
      <p className="m-0 max-w-[460px] text-base leading-relaxed text-muted">{hint}</p>
      <div className="flex flex-wrap justify-center gap-3">{actions}</div>
    </main>
  );
}
