import { findRate, REGIONS, type TaxRegion } from "@trimestra/core";
import type { Profile } from "@/lib/data";
import { SettingsActions } from "./settings-actions";

const REGION_ORDER: TaxRegion[] = ["canarias", "peninsula"];

function regionBlurb(region: TaxRegion): string {
  const config = REGIONS[region];
  const rate = findRate(region, config.defaultRateId);
  return `${config.tax} ${rate.percent} % · modelos ${config.quarterlyModel} y ${config.annualModel}`;
}

/** Tax region picker backed by REGIONS; Ceuta/Melilla is shown as coming soon. */
export function RegionSection({ profile, demo }: { profile: Profile; demo: boolean }) {
  const isCanarias = profile.region === "canarias";

  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="m-0 text-xl font-semibold text-ink">Región fiscal</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {REGION_ORDER.map((region) => {
          const selected = profile.region === region;
          const config = REGIONS[region];
          return (
            <label
              key={region}
              className={`flex cursor-pointer flex-col gap-1 rounded border p-3.5 ${
                selected
                  ? "border-2 border-action bg-[var(--chip-info-bg)]"
                  : "border-border bg-surface"
              }`}
            >
              <input
                type="radio"
                name="region"
                value={region}
                defaultChecked={selected}
                className="sr-only"
              />
              <strong className="text-ink">{config.label.replace(/ \(.+\)$/, "")}</strong>
              <span className="text-[13px] text-muted">{regionBlurb(region)}</span>
            </label>
          );
        })}
        <div className="flex flex-col gap-1 rounded border border-border p-3.5 opacity-60">
          <strong className="text-ink">Ceuta y Melilla</strong>
          <span className="text-[13px] text-muted">IPSI · próximamente</span>
        </div>
      </div>
      {isCanarias ? (
        <label className="flex items-center gap-2.5 text-sm text-ink">
          <input
            type="checkbox"
            name="franquicia"
            className="size-[18px] rounded border-border-strong"
          />
          Estoy en el régimen de franquicia fiscal del IGIC (facturo exento)
        </label>
      ) : null}
      <SettingsActions demo={demo} />
    </div>
  );
}
