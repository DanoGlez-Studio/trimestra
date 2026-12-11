import { Suspense } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { PageHeader } from "@/components/app/page-header";
import { ContractSidebar } from "@/components/contracts/contract-sidebar";
import { ContractWorkspace } from "@/components/contracts/contract-workspace";
import { DEMO_CONTRACTS } from "@/components/contracts/demo-contracts";
import { ListSkeleton, NotAvailableYet } from "@/components/ui/states";
import { getClients, getProfile } from "@/lib/data";
import { isDemo } from "@/lib/mode";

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
  const [clients, profile, resolvedParams] = await Promise.all([
    getClients(),
    getProfile(),
    searchParams,
  ]);
  const demo = isDemo();

  if (!demo) {
    return (
      <>
        <PageHeader title="Contratos" />
        <main className="px-7 py-6 max-sm:px-4">
          <NotAvailableYet hint="Aquí podrás preparar contratos a partir de plantillas con los datos de tus clientes." />
        </main>
      </>
    );
  }

  const contracts = DEMO_CONTRACTS;
  const requestedId = readId(resolvedParams);
  const selected =
    contracts.find((c) => c.id === requestedId) ?? contracts[0]!;

  const clientsById = new Map(clients.map((c) => [c.id, c]));
  const countLabel = `${contracts.length} ${contracts.length === 1 ? "contrato" : "contratos"}`;

  return (
    <>
      <PageHeader
        title="Contratos"
        subtitle={`${countLabel} · plantillas listas para rellenar`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <DemoGuardButton
              demo={demo}
              variant="secondary"
              title="La plantilla no se guardará"
              message="En la demo no se guardan cambios. Crea tu cuenta para crear y editar plantillas de contrato."
            >
              Nueva plantilla
            </DemoGuardButton>
            <DemoGuardButton
              demo={demo}
              variant="primary"
              title="El contrato no se guardará"
              message="En la demo no se guardan cambios. Crea tu cuenta para redactar contratos y enviarlos a firmar."
            >
              Nuevo contrato
            </DemoGuardButton>
          </div>
        }
      />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <div className="flex flex-wrap items-start gap-6">
          <ContractSidebar
            contracts={contracts}
            clientsById={clientsById}
            selectedId={selected.id}
          />
          <ContractWorkspace
            key={selected.id}
            contract={selected}
            clients={clients}
            profile={profile}
            demo={demo}
          />
        </div>
      </main>
    </>
  );
}
