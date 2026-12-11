"use client";

import { findRate, REGIONS, type TaxRegion } from "@trimestra/core";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/data";
import { updateProfile } from "@/lib/actions/records";
import type { ProfileInput } from "@/lib/actions/schemas";
import { SettingsActions } from "./settings-actions";

const REGION_ORDER: TaxRegion[] = ["canarias", "peninsula"];

function regionBlurb(region: TaxRegion): string {
  const config = REGIONS[region];
  const rate = findRate(region, config.defaultRateId);
  return `${config.tax} ${rate.percent} % · modelos ${config.quarterlyModel} y ${config.annualModel}`;
}

/** Tax region picker backed by REGIONS; Ceuta/Melilla is shown as coming soon. */
export function RegionSection({ profile, demo }: { profile: Profile; demo: boolean }) {
  const router = useRouter();
  const [region, setRegion] = useState<TaxRegion>(profile.region);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  async function save() {
    if (pending) return;

    const input: ProfileInput = {
      name: profile.name,
      nif: profile.nif,
      address: profile.address,
      email: profile.email,
      phone: profile.phone,
      region,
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
    <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
      <h2 className="m-0 text-xl font-semibold text-ink">Región fiscal</h2>
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {fieldErrors.region ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {fieldErrors.region}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {REGION_ORDER.map((id) => {
          const selected = region === id;
          const config = REGIONS[id];
          return (
            <label
              key={id}
              className={`flex cursor-pointer flex-col gap-1 rounded border p-3.5 ${
                selected
                  ? "border-2 border-action bg-highlight"
                  : "border-border bg-surface"
              }`}
            >
              <input
                type="radio"
                name="region"
                value={id}
                checked={selected}
                onChange={() => setRegion(id)}
                className="sr-only"
              />
              <strong className="text-ink">{config.label.replace(/ \(.+\)$/, "")}</strong>
              <span className="text-[13px] text-muted">{regionBlurb(id)}</span>
            </label>
          );
        })}
        <div className="flex flex-col gap-1 rounded border border-dashed border-border-strong p-3.5">
          <strong className="text-muted">Ceuta y Melilla</strong>
          <span className="text-[13px] text-muted">IPSI · próximamente</span>
        </div>
      </div>
      {region === "canarias" ? (
        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            name="franquicia"
            className="size-[18px] rounded border-border-strong"
          />
          Estoy en el régimen de franquicia fiscal del IGIC (facturo exento)
        </label>
      ) : null}
      <SettingsActions demo={demo} pending={pending} onAction={save} success={success} />
    </form>
  );
}
