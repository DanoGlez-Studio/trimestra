import { Logo } from "@/components/ui/logo";

const NAV = ["Inicio", "Facturas", "Presupuestos", "Clientes", "Gastos", "Impuestos"];

const KPIS = [
  { label: "Ingresos · diciembre", value: "2.060,00 €" },
  { label: "Gastos · diciembre", value: "219,13 €" },
  { label: "Beneficio · diciembre", value: "1.840,87 €" },
];

/** Income and expenses per month, as a percentage of the chart height. */
const MONTHS = [
  ["ene", 46, 12],
  ["feb", 52, 10],
  ["mar", 60, 16],
  ["abr", 48, 14],
  ["may", 70, 18],
  ["jun", 74, 30],
  ["jul", 40, 12],
  ["ago", 28, 10],
  ["sep", 82, 14],
  ["oct", 94, 16],
  ["nov", 66, 13],
  ["dic", 58, 12],
] as const;

const TAXES = [
  ["Modelo 130 · IRPF", "654,65 €"],
  ["Modelo 420 · IGIC", "601,37 €"],
];

/** The home screen of the app with made-up figures, drawn in HTML so it stays sharp. Decorative. */
export function LandingPreview() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none mt-6 w-full max-w-[1060px] select-none overflow-hidden rounded-t-lg border border-b-0 border-chrome-line text-left shadow-[0_-20px_80px_rgba(22,119,240,0.25)]"
    >
      <div className="flex h-10 items-center gap-2 border-b border-chrome-border bg-chrome-raised px-4">
        <span className="size-2.5 rounded-full bg-chrome-line" />
        <span className="size-2.5 rounded-full bg-chrome-line" />
        <span className="size-2.5 rounded-full bg-chrome-line" />
        <span className="ml-3 font-mono text-xs text-chrome-soft">trimestra · demo</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[190px_minmax(0,1fr)]">
        <div className="flex flex-col gap-1 bg-chrome p-3.5 max-md:hidden">
          <span className="mb-3 flex items-center gap-2 px-1 font-display text-base font-bold text-white">
            <Logo size={20} /> Trimestra
          </span>
          {NAV.map((item, index) => (
            <span
              key={item}
              className={`border-l-2 px-2.5 py-2 text-[13px] ${
                index === 0
                  ? "border-brand bg-chrome-raised font-semibold text-white"
                  : "border-transparent text-chrome-soft"
              }`}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-3.5 bg-bg p-4 text-ink sm:p-5">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {KPIS.map((kpi, index) => (
              <div
                key={kpi.label}
                className={`flex flex-col gap-1 rounded border border-border bg-surface p-3.5 ${
                  index === 2 ? "max-sm:hidden" : ""
                }`}
              >
                <span className="truncate text-xs text-muted">{kpi.label}</span>
                <strong className="font-display text-lg font-bold sm:text-2xl">{kpi.value}</strong>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-3 rounded border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="font-display text-[15px] font-semibold">Ingresos y gastos</strong>
                <span className="flex gap-3 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 bg-brand-blue" /> Ingresos
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 bg-brand" /> Gastos
                  </span>
                </span>
              </div>
              <div className="flex h-[150px] items-end gap-1.5 lg:h-[190px]">
                {MONTHS.map(([month, income, expenses], index) => (
                  <div key={month} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5">
                    <div className="flex flex-1 items-end justify-center gap-px">
                      <span className="w-[42%] rounded-t-[2px] bg-brand-blue" style={{ height: `${income}%` }} />
                      <span className="w-[42%] rounded-t-[2px] bg-brand" style={{ height: `${expenses}%` }} />
                    </div>
                    <span className={`text-center text-[11px] text-muted ${index % 2 ? "max-sm:invisible" : ""}`}>{month}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-3 rounded bg-chrome p-4 text-chrome-ink">
              <strong className="font-display text-[15px] font-semibold">T4 · 2026</strong>
              <span className="text-xs font-semibold text-brand">Tocará pagar a Hacienda (estimado)</span>
              {TAXES.map(([label, value]) => (
                <span key={label} className="flex justify-between gap-2 text-[13px] text-chrome-soft">
                  {label}
                  <span className="whitespace-nowrap text-chrome-ink">{value}</span>
                </span>
              ))}
              <span className="mt-auto flex items-baseline justify-between border-t border-chrome-border pt-3 text-sm">
                Total
                <strong className="font-display text-2xl font-bold">1.256,02 €</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
