import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { ContractHeaderActions } from "@/components/contracts/contract-header-actions";
import { ContractSidebar } from "@/components/contracts/contract-sidebar";
import { ContractWorkspace } from "@/components/contracts/contract-workspace";
import { NewContractButton } from "@/components/contracts/new-contract-dialog";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { getClients, getProfile, getToday } from "@/lib/data";
import { getContracts, getContractTemplates } from "@/lib/data/contracts";
import { isDemo } from "@/lib/mode";
import { getCurrentWorkspace } from "@/lib/workspace";

export const metadata = { title: "Contratos" };

interface ContratosPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Selection lives in the URL, so content renders per request inside Suspense. */
export default function ContratosPage({ searchParams }: ContratosPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Contratos" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando contratos" />
          </main>
        </>
      }
    >
      <ContratosContent searchParams={searchParams} />
    </Suspense>
  );
}

function readId(raw: Record<string, string | string[] | undefined>): string | null {
  const value = raw.id;
  const id = Array.isArray(value) ? value[0] : value;
  return id?.trim() || null;
}

async function ContratosContent({ searchParams }: ContratosPageProps) {
  const [contracts, templates, clients, profile, workspace, resolvedParams] = await Promise.all([
    getContracts(),
    getContractTemplates(),
    getClients(),
    getProfile(),
    getCurrentWorkspace(),
    searchParams,
  ]);
  const today = getToday();
  const demo = isDemo();
  const readOnly = !demo && workspace.role === "viewer";

  const requestedId = readId(resolvedParams);
  const selected =
    contracts.length > 0
      ? (contracts.find((contract) => contract.id === requestedId) ?? contracts[0])
      : null;

  const contractCount = `${contracts.length} ${contracts.length === 1 ? "contrato" : "contratos"}`;
  const templateCount = `${templates.length} ${templates.length === 1 ? "plantilla" : "plantillas"}`;

  return (
    <>
      <PageHeader
        title="Contratos"
        subtitle={`${contractCount} · ${templateCount}`}
        actions={
          readOnly ? undefined : (
            <ContractHeaderActions
              demo={demo}
              templates={templates}
              clients={clients}
              today={today}
            />
          )
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <div className="flex flex-wrap items-start gap-6">
          <ContractSidebar
            contracts={contracts}
            templates={templates}
            clients={clients}
            selectedId={selected?.id ?? null}
            demo={demo}
            readOnly={readOnly}
          />
          {selected ? (
            <ContractWorkspace
              key={selected.id}
              contract={selected}
              clients={clients}
              profile={profile}
              demo={demo}
              readOnly={readOnly}
            />
          ) : (
            <div className="min-w-0 flex-[1_1_560px]">
              <EmptyState
                title="Todavía no tienes contratos"
                hint="Elige una plantilla y un cliente: Trimestra rellena sus datos por ti."
                actions={
                  readOnly ? undefined : (
                    <NewContractButton
                      demo={demo}
                      templates={templates}
                      clients={clients}
                      today={today}
                    />
                  )
                }
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
