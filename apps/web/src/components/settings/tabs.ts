import type { Mode } from "@/lib/mode";

export const SETTINGS_TABS = [
  { id: "fiscal", label: "Datos fiscales" },
  { id: "region", label: "Región fiscal" },
  { id: "facturas", label: "Facturas" },
  { id: "documentos", label: "Diseño de documentos" },
  { id: "seguridad", label: "Seguridad" },
  { id: "usuarios", label: "Usuarios y permisos" },
  { id: "agentes", label: "Agentes de IA" },
  { id: "importar", label: "Importar" },
  { id: "telemetria", label: "Telemetría", modes: ["selfhosted", "demo"] as const },
  { id: "plan", label: "Plan y facturación", modes: ["hosted", "demo"] as const },
] as const;

export type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];

export interface SettingsTab {
  id: SettingsTabId;
  label: string;
}

function tabVisible(tab: (typeof SETTINGS_TABS)[number], mode: Mode): boolean {
  if (!("modes" in tab) || !tab.modes) return true;
  return (tab.modes as readonly Mode[]).includes(mode);
}

/** Tabs available for the current edition. */
export function getSettingsTabs(mode: Mode): SettingsTab[] {
  return SETTINGS_TABS.filter((tab) => tabVisible(tab, mode)).map(({ id, label }) => ({ id, label }));
}

export function parseSettingsTab(
  searchParams: Record<string, string | string[] | undefined>,
  mode: Mode,
): SettingsTabId {
  const raw = searchParams.tab;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const tabs = getSettingsTabs(mode);
  if (value && tabs.some((t) => t.id === value)) {
    return value as SettingsTabId;
  }
  return tabs[0]?.id ?? "fiscal";
}
