import { AccessForm } from "@/components/portal/access-form";
import { PortalFooter } from "@/components/portal/portal-footer";
import { getProfile } from "@/lib/data";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Acceso" };

/** Magic-link gate for the client portal. */
export default async function PortalAccessPage() {
  const [profile, demo] = await Promise.all([getProfile(), Promise.resolve(isDemo())]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10">
      <AccessForm brandName={profile.name} demo={demo} />
      <PortalFooter />
    </main>
  );
}
