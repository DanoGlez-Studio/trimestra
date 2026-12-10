import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { getSettingsTabs, parseSettingsTab } from "@/components/settings/tabs";
import { Card } from "@/components/ui/card";
import { ListSkeleton } from "@/components/ui/states";
import { getProfile } from "@/lib/data";
import { getMode, isDemo } from "@/lib/mode";

export const metadata = { title: "Ajustes" };

interface SettingsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Active section lives in `?tab=`, so content is rendered per request inside Suspense. */
export default function SettingsPage({ searchParams }: SettingsPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Ajustes" />
          <main className="px-7 py-6 max-sm:px-4">
            <ListSkeleton rows={6} label="Cargando ajustes" />
          </main>
        </>
      }
    >
      <SettingsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SettingsContent({ searchParams }: SettingsPageProps) {
  const [profile, resolvedParams] = await Promise.all([getProfile(), searchParams]);
  const mode = getMode();
  const demo = isDemo();
  const tabs = getSettingsTabs(mode);
  const tab = parseSettingsTab(resolvedParams, mode);

  return (
    <>
      <PageHeader title="Ajustes" subtitle="Datos fiscales, plantilla, usuarios e importación" />
      <main className="flex flex-col gap-[18px] px-7 py-6 max-sm:px-4">
        <div className="flex flex-wrap items-start gap-6">
          <SettingsNav tabs={tabs} active={tab} />
          <Card className="flex min-w-0 flex-[1_1_640px] flex-col gap-[18px] p-6">
            <SettingsPanel tab={tab} profile={profile} mode={mode} demo={demo} />
          </Card>
        </div>
      </main>
    </>
  );
}
