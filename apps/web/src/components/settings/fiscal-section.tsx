"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/data";
import { updateProfile } from "@/lib/actions/records";
import type { ProfileInput } from "@/lib/actions/schemas";
import { Field, TextInput } from "./field";
import { SettingsActions } from "./settings-actions";

/** Titular fiscal data, prefilled from the profile. */
export function FiscalSection({ profile, demo }: { profile: Profile; demo: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  async function save() {
    const form = formRef.current;
    if (!form || pending) return;

    const fd = new FormData(form);
    const input: ProfileInput = {
      name: String(fd.get("name") ?? "").trim(),
      nif: String(fd.get("nif") ?? "").trim(),
      address: String(fd.get("address") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      region: profile.region,
    };

    setPending(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);

    const result = await updateProfile(input);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      setPending(false);
      return;
    }

    setSuccess("Cambios guardados.");
    setPending(false);
    router.refresh();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form ref={formRef} className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <h2 className="m-0 text-xl font-semibold text-ink">Datos fiscales del titular</h2>
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field label="Nombre y apellidos" error={fieldErrors.name}>
          <TextInput
            name="name"
            defaultValue={profile.name}
            autoComplete="name"
            invalid={Boolean(fieldErrors.name)}
          />
        </Field>
        <Field label="NIF" error={fieldErrors.nif}>
          <TextInput
            name="nif"
            defaultValue={profile.nif}
            autoComplete="off"
            className="font-mono"
            invalid={Boolean(fieldErrors.nif)}
          />
        </Field>
        <Field label="Dirección fiscal" className="sm:col-span-2" error={fieldErrors.address}>
          <TextInput
            name="address"
            defaultValue={profile.address}
            autoComplete="street-address"
            invalid={Boolean(fieldErrors.address)}
          />
        </Field>
        <Field label="Email de facturación" error={fieldErrors.email}>
          <TextInput
            name="email"
            type="email"
            defaultValue={profile.email}
            autoComplete="email"
            invalid={Boolean(fieldErrors.email)}
          />
        </Field>
        <Field label="Teléfono" error={fieldErrors.phone}>
          <TextInput
            name="phone"
            type="tel"
            defaultValue={profile.phone}
            autoComplete="tel"
            invalid={Boolean(fieldErrors.phone)}
          />
        </Field>
      </div>
      <SettingsActions demo={demo} pending={pending} onAction={save} success={success} />
    </form>
  );
}
