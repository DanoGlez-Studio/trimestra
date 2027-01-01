"use client";

import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import type { ContractTemplate } from "@/lib/contracts/templates";
import type { Client } from "@/lib/data";
import { NewContractDialog } from "./new-contract-dialog";
import { TemplateDialog } from "./template-dialog";

const DEMO_TEMPLATE_TITLE = "La plantilla no se guardará";
const DEMO_TEMPLATE_MESSAGE =
  "En la demo no se guardan cambios. Crea tu cuenta para crear y editar plantillas de contrato.";
const DEMO_CONTRACT_TITLE = "El contrato no se guardará";
const DEMO_CONTRACT_MESSAGE =
  "En la demo no se guardan cambios. Crea tu cuenta para redactar contratos y enviarlos a firmar.";

/** Header buttons for creating templates and contracts, owning their dialogs. */
export function ContractHeaderActions({
  demo,
  templates,
  clients,
  today,
}: {
  demo: boolean;
  templates: readonly ContractTemplate[];
  clients: readonly Client[];
  today: string;
}) {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);

  if (demo) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <DemoGuardButton
          demo
          variant="secondary"
          title={DEMO_TEMPLATE_TITLE}
          message={DEMO_TEMPLATE_MESSAGE}
        >
          Nueva plantilla
        </DemoGuardButton>
        <DemoGuardButton
          demo
          variant="primary"
          title={DEMO_CONTRACT_TITLE}
          message={DEMO_CONTRACT_MESSAGE}
        >
          Nuevo contrato
        </DemoGuardButton>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={() => setTemplateOpen(true)}>
        Nueva plantilla
      </Button>
      <Button variant="primary" onClick={() => setContractOpen(true)}>
        Nuevo contrato
      </Button>

      <TemplateDialog
        open={templateOpen}
        mode={{ kind: "new" }}
        demo={demo}
        onClose={() => setTemplateOpen(false)}
      />
      <NewContractDialog
        open={contractOpen}
        onClose={() => setContractOpen(false)}
        templates={templates}
        clients={clients}
        today={today}
      />
    </div>
  );
}
