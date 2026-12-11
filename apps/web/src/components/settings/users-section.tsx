import { DemoGuardButton } from "@/components/app/demo-guard";
import type { Profile } from "@/lib/data";
import { TextSelect } from "./field";
import { SettingsActions } from "./settings-actions";

const PERMISSION_OPTIONS = ["Todo", "Editar", "Solo ver", "Sin acceso"] as const;

/** Titular plus an example gestoría collaborator with permission selects. */
export function UsersSection({ profile, demo }: { profile: Profile; demo: boolean }) {
  const shortName = profile.name.split(" ").slice(0, 2).join(" ");

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl font-semibold text-ink">Usuarios y permisos</h2>
        <DemoGuardButton
          demo={demo}
          variant="primary"
          title="La invitación no se enviará"
          message="En la demo no se envían correos. Crea tu cuenta para invitar a tu gestoría u otros colaboradores."
        >
          Invitar
        </DemoGuardButton>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[660px] table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="w-[104px] px-1 py-2 font-medium">Persona</th>
              <th className="px-1 py-2 font-medium">Facturas</th>
              <th className="px-1 py-2 font-medium">Gastos</th>
              <th className="px-1 py-2 font-medium">Impuestos</th>
              <th className="px-1 py-2 font-medium">Ajustes</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="px-1 py-2.5">
                <strong className="text-ink">{shortName}</strong>
                <br />
                <span className="text-xs text-muted">Titular</span>
              </td>
              <td className="px-1 py-2">Todo</td>
              <td className="px-1 py-2">Todo</td>
              <td className="px-1 py-2">Todo</td>
              <td className="px-1 py-2">Todo</td>
            </tr>
            <tr className="border-t border-border">
              <td className="px-1 py-2.5">
                <strong className="text-ink">Gestoría Atlántica</strong>
                <br />
                <span className="text-xs text-muted">Gestoría</span>
              </td>
              <td className="px-1 py-2">
                <PermissionSelect name="gestoria-facturas" label="Facturas" defaultValue="Solo ver" />
              </td>
              <td className="px-1 py-2">
                <PermissionSelect name="gestoria-gastos" label="Gastos" defaultValue="Solo ver" />
              </td>
              <td className="px-1 py-2">
                <PermissionSelect name="gestoria-impuestos" label="Impuestos" defaultValue="Editar" />
              </td>
              <td className="px-1 py-2">
                <PermissionSelect name="gestoria-ajustes" label="Ajustes" defaultValue="Sin acceso" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <SettingsActions demo={demo} />
    </div>
  );
}

function PermissionSelect({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: (typeof PERMISSION_OPTIONS)[number];
}) {
  return (
    <TextSelect name={name} aria-label={`Permiso en ${label}`} defaultValue={defaultValue} className="w-full min-w-0 py-1.5">
      {PERMISSION_OPTIONS.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </TextSelect>
  );
}
