import { Chip } from "@/components/ui/status-chip";
import type { AdminInstallation } from "@/lib/admin/data";
import { AdminTable, formatDay } from "./admin-table";

export function InstallationsTable({ installations }: { installations: AdminInstallation[] }) {
  return (
    <AdminTable
      label="Instalaciones self-hosted"
      columns={["Instalación", "Estado", "Versión", "Facturas", "Clientes", "Primer aviso", "Último aviso"]}
    >
      {installations.map((item) => (
        <tr key={item.id}>
          <td className="font-mono text-[13px]" title={item.id}>
            {item.id.slice(0, 8)}
          </td>
          <td>
            <Chip tone={item.active ? "ok" : "neutral"}>{item.active ? "Activa" : "Sin noticias"}</Chip>
          </td>
          <td>{item.version}</td>
          <td className="whitespace-nowrap">{item.invoicesRange}</td>
          <td className="whitespace-nowrap">{item.clientsRange}</td>
          <td className="whitespace-nowrap">{formatDay(item.firstSeenAt)}</td>
          <td className="whitespace-nowrap">{formatDay(item.lastSeenAt)}</td>
        </tr>
      ))}
    </AdminTable>
  );
}
