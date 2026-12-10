import type { Profile } from "@/lib/data";
import type { Mode } from "@/lib/mode";
import { FiscalSection } from "./fiscal-section";
import { ImportSection } from "./import-section";
import { InvoicesSection } from "./invoices-section";
import { PlanSection } from "./plan-section";
import { RegionSection } from "./region-section";
import type { SettingsTabId } from "./tabs";
import { TelemetrySection } from "./telemetry-section";
import { UsersSection } from "./users-section";

/** Renders the active settings section inside the content card. */
export function SettingsPanel({
  tab,
  profile,
  mode,
  demo,
}: {
  tab: SettingsTabId;
  profile: Profile;
  mode: Mode;
  demo: boolean;
}) {
  switch (tab) {
    case "fiscal":
      return <FiscalSection profile={profile} demo={demo} />;
    case "region":
      return <RegionSection profile={profile} demo={demo} />;
    case "facturas":
      return <InvoicesSection demo={demo} />;
    case "usuarios":
      return <UsersSection profile={profile} demo={demo} />;
    case "importar":
      return <ImportSection demo={demo} />;
    case "telemetria":
      return <TelemetrySection />;
    case "plan":
      return <PlanSection mode={mode} demo={demo} />;
    default: {
      const _exhaustive: never = tab;
      return _exhaustive;
    }
  }
}
