"use client";

import { formatDate, formatEUR } from "@trimestra/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Chip } from "@/components/ui/status-chip";
import { deleteRecurringInvoice, setRecurringActive } from "@/lib/actions/recurring";
import type { RecurringInvoiceView } from "@/lib/data/recurring";
import { FREQUENCY_LABEL } from "@/lib/jobs/schedule";

const MODE_LABEL = { draft: "Como borrador", issue: "Se emite", send: "Se emite y se envía" } as const;

export function RecurringTable({ items }: { items: RecurringInvoiceView[] }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(id: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    if (pending) return;
    setPending(id);
    setError(null);
    const result = await action();
    setPending(null);
    if (!result.ok) setError(result.error ?? "No se ha podido guardar.");
    else router.refresh();
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Todavía no repites ninguna factura"
        hint="Abre una factura y pulsa «Programar» en «Repetir esta factura»."
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      {error ? (
        <p role="alert" className="m-0 border-b border-border px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-surface-muted text-[13px] text-muted">
            <tr>
              <th className="py-3 pl-4 pr-2 font-semibold">Cliente</th>
              <th className="px-2 py-3 font-semibold">Cada cuánto</th>
              <th className="px-2 py-3 font-semibold">Próxima</th>
              <th className="px-2 py-3 font-semibold">Qué se hace</th>
              <th className="px-2 py-3 text-right font-semibold">Total</th>
              <th className="py-3 pl-2 pr-4 text-right font-semibold">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border align-top">
                <td className="py-3 pl-4 pr-2">
                  <div className="font-medium text-ink">{item.clientName}</div>
                  <div className="text-xs text-muted">{item.description}</div>
                  {item.lastError ? <div className="mt-1 text-xs text-danger">{item.lastError}</div> : null}
                  {item.lastInvoiceId ? (
                    <Link href={`/app/facturas/${item.lastInvoiceId}`} className="text-xs font-semibold text-link">
                      Ver la última
                    </Link>
                  ) : null}
                </td>
                <td className="px-2 py-3 text-ink">{FREQUENCY_LABEL[item.frequency]}</td>
                <td className="whitespace-nowrap px-2 py-3">
                  {item.active ? (
                    <span className="text-ink">{formatDate(item.nextDate)}</span>
                  ) : (
                    <Chip tone="neutral">{item.endDate && item.nextDate > item.endDate ? "Terminada" : "En pausa"}</Chip>
                  )}
                  {item.endDate ? <div className="text-xs text-muted">hasta el {formatDate(item.endDate)}</div> : null}
                </td>
                <td className="px-2 py-3 text-muted">{MODE_LABEL[item.mode]}</td>
                <td className="whitespace-nowrap px-2 py-3 text-right font-semibold text-ink">{formatEUR(item.total)}</td>
                <td className="whitespace-nowrap py-3 pl-2 pr-4 text-right">
                  <button
                    type="button"
                    disabled={pending !== null}
                    onClick={() => run(item.id, () => setRecurringActive(item.id, !item.active))}
                    className="cursor-pointer border-0 bg-transparent p-1.5 text-[13px] font-medium text-link disabled:opacity-50"
                  >
                    {item.active ? "Pausar" : "Reanudar"}
                  </button>
                  <button
                    type="button"
                    disabled={pending !== null}
                    onClick={() => {
                      if (window.confirm("¿Dejar de repetir esta factura? Las que ya se crearon se quedan.")) {
                        void run(item.id, () => deleteRecurringInvoice(item.id));
                      }
                    }}
                    className="cursor-pointer border-0 bg-transparent p-1.5 text-[13px] font-medium text-danger disabled:opacity-50"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
