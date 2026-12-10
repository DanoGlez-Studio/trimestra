"use client";

import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import type { Client, Profile } from "@/lib/data";
import { ContractDocument } from "./contract-document";
import { ContractStatusChip } from "./contract-status-chip";
import type { DemoContract } from "./demo-contracts";

export function ContractWorkspace({
  contract,
  clients,
  profile,
  demo,
}: {
  contract: DemoContract;
  clients: readonly Client[];
  profile: Profile;
  demo: boolean;
}) {
  /** Reset via `key={contract.id}` on the parent when the selected contract changes. */
  const [clientId, setClientId] = useState(contract.clientId);

  const client = clients.find((c) => c.id === clientId) ?? clients[0];
  if (!client) return null;

  return (
    <section className="flex min-w-0 flex-[1_1_560px] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <strong className="flex-1 text-base font-semibold">
          Prestación de servicios · {client.name}
        </strong>
        <ContractStatusChip status={contract.status} />
      </div>

      <label className="flex max-w-md flex-col gap-1 text-sm">
        <span className="text-muted">Cliente</span>
        <select
          value={client.id}
          onChange={(event) => setClientId(event.target.value)}
          className="min-h-11 rounded border border-border-strong bg-surface px-3 text-ink"
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <ContractDocument contract={contract} client={client} profile={profile} />

      <p className="m-0 text-[13px] text-muted">
        Los campos resaltados se rellenan desde la ficha del cliente y tu perfil. Puedes editarlos
        antes de generar el PDF.
      </p>

      <div className="flex flex-wrap gap-2.5">
        <DemoGuardButton
          demo={demo}
          variant="secondary"
          title="El PDF no se generará"
          message="En la demo no se generan ni descargan PDFs. Crea tu cuenta para emitir contratos y compartirlos con tus clientes."
        >
          Generar PDF
        </DemoGuardButton>
        <DemoGuardButton
          demo={demo}
          variant="secondary"
          title="El contrato no se enviará"
          message="En la demo no se envían emails ni enlaces de firma. Crea tu cuenta para mandar el contrato al cliente."
        >
          Enviar para firmar
        </DemoGuardButton>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          title="No se subirá ningún PDF"
          message="En la demo no se guardan archivos firmados. Crea tu cuenta para archivar la versión firmada del contrato."
        >
          Marcar como firmado (subir PDF)
        </DemoGuardButton>
      </div>
    </section>
  );
}
