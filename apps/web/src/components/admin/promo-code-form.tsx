"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { adminCreatePromoCode } from "@/lib/actions/admin-billing";
import { DiscountFields, EMPTY_DISCOUNT, parseCount, toDiscountInput } from "./discount-fields";
import { InputField } from "./fields";

const EMPTY = { ...EMPTY_DISCOUNT, code: "", maxUses: "", startsOn: "", endsOn: "", newCustomersOnly: false };

export function PromoCodeForm() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const [pending, setPending] = useState(false);
  const patch = (changes: Partial<typeof EMPTY>) => setForm((current) => ({ ...current, ...changes }));

  async function save() {
    if (pending) return;
    setPending(true);
    setErrors({});
    setError("");
    setCreated("");
    try {
      const result = await adminCreatePromoCode({
        ...toDiscountInput(form),
        code: form.code,
        maxUses: parseCount(form.maxUses),
        startsOn: form.startsOn || null,
        endsOn: form.endsOn || null,
        newCustomersOnly: form.newCustomersOnly,
      });
      if (result.ok) {
        setCreated(form.code);
        setForm(EMPTY);
        router.refresh();
      } else {
        setError(result.error);
        setErrors(result.fieldErrors ?? {});
      }
    } catch {
      setError("No sabemos si se ha creado. Recarga la página y compruébalo antes de repetirlo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-3.5 px-[18px] pb-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="grid grid-cols-2 items-start gap-3.5 max-sm:grid-cols-1">
        <InputField
          label="Código"
          value={form.code}
          maxLength={40}
          spellCheck={false}
          hint="Letras, números y guiones. Por ejemplo: VERANO20."
          error={errors.code}
          onChange={(e) => patch({ code: e.target.value.toUpperCase() })}
        />
        <InputField
          label="Máximo de usos"
          inputMode="numeric"
          value={form.maxUses}
          hint="Vacío: sin límite. Cada cuenta puede usarlo una sola vez."
          error={errors.maxUses}
          onChange={(e) => patch({ maxUses: e.target.value })}
        />
      </div>
      <DiscountFields form={form} errors={errors} onChange={patch} />
      <div className="grid grid-cols-2 items-start gap-3.5 max-sm:grid-cols-1">
        <InputField
          label="Desde"
          type="date"
          value={form.startsOn}
          hint="Vacío: desde ahora."
          error={errors.startsOn}
          onChange={(e) => patch({ startsOn: e.target.value })}
        />
        <InputField
          label="Hasta (incluido)"
          type="date"
          value={form.endsOn}
          min={form.startsOn || undefined}
          hint="Vacío: sin fecha de fin."
          error={errors.endsOn}
          onChange={(e) => patch({ endsOn: e.target.value })}
        />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={form.newCustomersOnly}
          onChange={(e) => patch({ newCustomersOnly: e.target.checked })}
        />
        Solo para la primera suscripción de cada cuenta
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Creando…" : "Crear código"}
        </Button>
        {error && (
          <p role="alert" className="m-0 text-sm text-danger">
            {error}
          </p>
        )}
        <p role="status" className="m-0 text-sm text-success empty:hidden">
          {created && `Código ${created} creado.`}
        </p>
      </div>
    </form>
  );
}
