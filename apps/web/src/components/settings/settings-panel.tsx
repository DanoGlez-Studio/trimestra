import { NotAvailableYet } from "@/components/ui/states";
import type { Profile } from "@/lib/data";
import { AgentsSection } from "./agents-section";
import { DocumentsSection } from "./documents-section";
import { FiscalSection } from "./fiscal-section";
import { ImportSection } from "./import-section";
import { InvoicesSection } from "./invoices-section";
import { PlanSection } from "./plan-section";
import { RegionSection } from "./region-section";
import { SecuritySection } from "./security-section";
import type { SettingsTabId } from "./tabs";
import { TelemetrySection } from "./telemetry-section";
import { UsersSection } from "./users-section";

/** Renders the active settings section inside the content card. */
export function SettingsPanel({
  tab,
  profile,
  demo,
}: {
  tab: SettingsTabId;
  profile: Profile;
  demo: boolean;
}) {
  switch (tab) {
    case "fiscal":
      return <FiscalSection profile={profile} demo={demo} />;
    case "region":
      return <RegionSection profile={profile} demo={demo} />;
    case "facturas":
      return <InvoicesSection demo={demo} />;
    case "seguridad":
      return <SecuritySection demo={demo} />;
    case "documentos":
      return <DocumentsSection demo={demo} />;
    case "usuarios":
      return demo ? (
        <UsersSection profile={profile} demo={demo} />
      ) : (
        <NotAvailableYet hint="Aquí podrás dar acceso a tu gestoría o a otras personas." />
      );
    case "agentes":
      return <AgentsSection demo={demo} />;
    case "importar":
      return demo ? (
        <ImportSection demo={demo} />
      ) : (
        <NotAvailableYet hint="Aquí podrás traer tus facturas y gastos desde una hoja de cálculo." />
      );
    case "telemetria":
      return <TelemetrySection />;
    case "plan":
      return <PlanSection />;
    default: {
      const _exhaustive: never = tab;
      return _exhaustive;
    }
  }
}
