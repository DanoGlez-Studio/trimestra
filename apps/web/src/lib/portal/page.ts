import "server-only";
import { redirect } from "next/navigation";
import { getPortalData, type PortalData } from "./data";
import { getPortalViewer, type PortalViewer } from "./session";

/**
 * The client and data of a portal page. Without a session it goes to the
 * access page; it never shows another client's data.
 */
export async function requirePortal(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<{ viewer: PortalViewer; data: PortalData; query: string }> {
  const raw = searchParams.cliente;
  const viewer = await getPortalViewer(Array.isArray(raw) ? raw[0] : raw);
  if (!viewer) redirect("/portal");
  const data = await getPortalData(viewer);
  if (!data) redirect(viewer.demo ? "/portal" : `/portal?enlace=no-disponible&espacio=${encodeURIComponent(viewer.workspaceId)}`);
  return { viewer, data, query: viewer.demo ? `cliente=${encodeURIComponent(viewer.clientId)}` : "" };
}
