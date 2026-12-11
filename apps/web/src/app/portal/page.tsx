import { redirect } from "next/navigation";
import { AccessForm } from "@/components/portal/access-form";
import { PortalFooter } from "@/components/portal/portal-footer";
import { getProfile } from "@/lib/data";
import { isDemo } from "@/lib/mode";
import { portalWorkspace } from "@/lib/portal/data";
import { getPortalViewer } from "@/lib/portal/session";

export const metadata = { title: "Acceso" };

const NOTICES: Record<string, string> = {
  caducado: "Ese enlace ya no sirve. Pide uno nuevo con tu email.",
  "no-disponible": "El portal no está disponible en este momento. Si necesitas tus documentos, pídeselos a quien te los envió.",
};

interface PortalAccessPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Way into the portal. People normally arrive from the link of an invoice email;
 * `?espacio=` identifies the freelancer when they need a new one.
 */
export default async function PortalAccessPage({ searchParams }: PortalAccessPageProps) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const demo = isDemo();
  const viewer = await getPortalViewer();
  if (viewer && !demo) redirect("/portal/documentos");

  const workspaceId = first(params.espacio) ?? null;
  const profile = demo ? await getProfile() : workspaceId ? await portalWorkspace(workspaceId) : null;
  const reason = first(params.enlace) ?? "";
  // Without knowing whose portal it is, there is no form to ask for a new link.
  const notice = reason === "caducado" && !workspaceId ? "Ese enlace ya no sirve. Pide a quien te envió la factura que te mande otro." : NOTICES[reason];

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10">
      <AccessForm
        brandName={profile?.name ?? null}
        workspaceId={profile && !demo ? workspaceId : null}
        notice={profile || !workspaceId ? notice : NOTICES["no-disponible"]}
        demo={demo}
      />
      <PortalFooter />
    </main>
  );
}
