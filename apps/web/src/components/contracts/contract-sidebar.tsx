import Link from "next/link";
import { formatDate } from "@trimestra/core";
import { Card } from "@/components/ui/card";
import type { Client } from "@/lib/data";
import { ContractStatusChip } from "./contract-status-chip";
import { CONTRACT_TEMPLATES, type DemoContract } from "./demo-contracts";

function buildHref(contractId: string): string {
  return `/app/contratos?id=${encodeURIComponent(contractId)}`;
}

export function ContractSidebar({
  contracts,
  clientsById,
  selectedId,
}: {
  contracts: readonly DemoContract[];
  clientsById: Map<string, Client>;
  selectedId: string;
}) {
  return (
    <aside className="flex w-full max-w-full flex-[0_1_380px] flex-col gap-4">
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
                      {contract.template} · {formatDate(contract.date)}
                    </span>
                  </span>
                  <ContractStatusChip status={contract.status} />
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="flex flex-col gap-2 px-4 py-3.5 text-sm">
        <h2 className="m-0 text-[15px] font-semibold">Plantillas</h2>
        {CONTRACT_TEMPLATES.map((name) => (
          <span key={name} className="text-ink">
            {name}
          </span>
        ))}
      </Card>
    </aside>
  );
}
