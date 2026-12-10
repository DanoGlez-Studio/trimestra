import type { Profile } from "@/lib/data";
import { Field, TextInput } from "./field";
import { SettingsActions } from "./settings-actions";

/** Titular fiscal data, prefilled from the profile. */
export function FiscalSection({ profile, demo }: { profile: Profile; demo: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="m-0 text-xl font-semibold text-ink">Datos fiscales del titular</h2>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field label="Nombre y apellidos">
          <TextInput name="name" defaultValue={profile.name} autoComplete="name" />
        </Field>
        <Field label="NIF">
          <TextInput name="nif" defaultValue={profile.nif} autoComplete="off" className="font-mono" />
        </Field>
        <Field label="Dirección fiscal" className="sm:col-span-2">
          <TextInput name="address" defaultValue={profile.address} autoComplete="street-address" />
        </Field>
        <Field label="Email de facturación">
          <TextInput name="email" type="email" defaultValue={profile.email} autoComplete="email" />
        </Field>
        <Field label="Teléfono">
          <TextInput name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" />
        </Field>
      </div>
      <SettingsActions demo={demo} />
    </div>
  );
}
