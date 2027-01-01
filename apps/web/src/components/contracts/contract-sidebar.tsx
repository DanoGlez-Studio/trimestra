"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDate } from "@trimestra/core";
import { Card } from "@/components/ui/card";
import type { ContractTemplate } from "@/lib/contracts/templates";
import type { Client } from "@/lib/data";
import type { Contract } from "@/lib/data/contracts";
import { ContractStatusChip } from "./contract-status-chip";
import { TemplateDialog, type TemplateDialogMode } from "./template-dialog";

function buildHref(contractId: string): string {
  return `/app/contratos?id=${encodeURIComponent(contractId)}`;
}

/** Left column: contract list (when non-empty) and template list with editor dialog. */
export function ContractSidebar({
  contracts,
  templates,
  clients,
  selectedId,
  demo,
  readOnly,
}: {
  contracts: readonly Contract[];
  templates: readonly ContractTemplate[];
  clients: readonly Client[];
  selectedId: string | null;
  demo: boolean;
  readOnly: boolean;
}) {
  const [templateMode, setTemplateMode] = useState<TemplateDialogMode | null>(null);
  const clientsById = new Map(clients.map((client) => [client.id, client]));

  function openTemplate(template: ContractTemplate) {
    if (template.builtIn) {
      setTemplateMode({
        kind: "new",
        initial: {
          name: `${template.name} (copia)`,
          heading: template.heading,
          body: template.body,
        },
      });
    } else {
      setTemplateMode({ kind: "edit", template });
    }
  }

  return (
    <aside className="flex w-full max-w-full flex-[0_1_380px] flex-col gap-4">
      {contracts.length > 0 ? (
        <Card className="overflow-hidden">
          <h2 className="px-4 py-3.5 text-[15px] font-semibold">Contratos</h2>
          <ul>
            {contracts.map((contract) => {
              const client = clientsById.get(contract.clientId);
              const isSelected = contract.id === selectedId;
              return (
                <li key={contract.id}>
                  <Link
                    href={buildHref(contract.id)}
                    scroll={false}
                    aria-current={isSelected ? "true" : undefined}
                    className={`flex items-center justify-between gap-2.5 border-t border-border px-4 py-3 text-sm transition-colors ${
                      isSelected ? "bg-[var(--row-hover)]" : "row-hover bg-surface"
                    }`}
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <strong className="truncate font-semibold text-ink">
                        {client?.name ?? "Cliente"}
                      </strong>
                      <span className="truncate text-xs text-muted">
                        {contract.templateName} · {formatDate(contract.date)}
                      </span>
                    </span>
                    <ContractStatusChip status={contract.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-2 px-4 py-3.5 text-sm">
        <h2 className="m-0 text-[15px] font-semibold">Plantillas</h2>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {templates.map((template) => (
            <li key={template.id}>
              {readOnly ? (
                <div className="flex items-center justify-between gap-2 py-1 text-ink">
                  <span className="truncate">{template.name}</span>
                  {template.builtIn ? (
                    <span className="shrink-0 text-xs text-muted">De Trimestra</span>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openTemplate(template)}
                  className="row-hover flex w-full cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm text-ink transition-colors"
                >
                  <span className="truncate">{template.name}</span>
                  {template.builtIn ? (
                    <span className="shrink-0 text-xs text-muted">De Trimestra</span>
                  ) : null}
                </button>
              )}
            </li>
          ))}
        </ul>
        <p className="m-0 pt-1 text-xs leading-relaxed text-muted">
          Son modelos orientativos. Revísalos, o consúltalos con un profesional, antes de firmar.
        </p>
      </Card>

      {!readOnly ? (
        <TemplateDialog
          open={templateMode !== null}
          mode={templateMode ?? { kind: "new" }}
          demo={demo}
          onClose={() => setTemplateMode(null)}
        />
      ) : null}
    </aside>
  );
}
