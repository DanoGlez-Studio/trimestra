"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { saveReminderSettings } from "@/lib/actions/recurring";
import { Field, TextInput } from "./field";

/** Payment reminders that Trimestra emails to clients (Pro). */
export function RemindersForm({
  initial,
  demo,
  available,
}: {
  initial: { enabled: boolean; before: number; after: number };
  demo: boolean;
  available: boolean;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    setSaved(false);
    const result = await saveReminderSettings(settings);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
      return;
    }
    setSaved(true);
    router.refresh();
  }

  const update = (change: Partial<typeof settings>) => {
    setSettings((current) => ({ ...current, ...change }));
    setSaved(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-xl font-semibold text-ink">Recordatorios de cobro</h2>
        <p className="m-0 text-sm text-muted">
          Trimestra escribe a tus clientes antes de que venza una factura y si se retrasan en pagarla, una vez cada vez. Solo
          para las facturas con vencimiento a partir del día en que los actives.
        </p>
      </div>
      {!available ? (
        <p className="m-0 text-sm text-muted">Los recordatorios están en el plan Pro.</p>
      ) : (
        <>
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input type="checkbox" checked={settings.enabled} onChange={(event) => update({ enabled: event.target.checked })} />
            Enviar recordatorios a mis clientes
          </label>
          {settings.enabled ? (
            <div className="grid max-w-[520px] grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Días antes del vencimiento" error={fieldErrors.before}>
                <TextInput
                  type="number"
                  min={0}
                  max={30}
                  value={settings.before}
                  onChange={(event) => update({ before: Number(event.target.value) })}
                  invalid={Boolean(fieldErrors.before)}
                />
              </Field>
              <Field label="Días de retraso para el aviso" error={fieldErrors.after}>
                <TextInput
                  type="number"
                  min={1}
                  max={60}
                  value={settings.after}
                  onChange={(event) => update({ after: Number(event.target.value) })}
                  invalid={Boolean(fieldErrors.after)}
                />
              </Field>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="m-0 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-3">
            <DemoGuardButton
              demo={demo}
              variant="primary"
              title="Los cambios no se guardarán"
              message="En la demo no se envían recordatorios. Crea tu cuenta para que Trimestra los envíe por ti."
              onAction={save}
            >
              {pending ? "Guardando…" : "Guardar"}
            </DemoGuardButton>
            {saved ? (
              <span role="status" className="text-sm text-success">
                Guardado.
              </span>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
