const FEATURES = [
  {
    title: "Facturas y presupuestos",
    body: "Con IGIC, IVA o exención, IRPF y numeración por serie anual. Convierte un presupuesto aceptado en factura con un clic.",
    color: "bg-brand-blue",
    path: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  },
  {
    title: "Gastos ordenados",
    body: "Apunta cada gasto con su proveedor, categoría e impuesto, y ve cuáles son deducibles y a cuáles les falta el justificante.",
    color: "bg-brand-deep",
    path: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  },
  {
    title: "Impuestos trimestrales",
    body: "Ve en todo momento cuánto tocará pagar en el 130 y en el 420 o el 303 (IGIC o IVA).",
    color: "bg-chrome",
    path: "M4 5h16v16H4zM4 9h16M8 3v4M16 3v4",
  },
  {
    title: "Clientes y cobros",
    body: "Envía cada factura por email con su PDF, apunta los cobros, también parciales, y ve qué te deben y desde cuándo.",
    color: "bg-action",
    path: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6",
  },
  {
    title: "Todo en su sitio",
    body: "Facturas, presupuestos y gastos en un archivo ordenado por año, trimestre y cliente.",
    color: "bg-brand-deep",
    path: "M3 6h6l2 2h10v11H3z",
  },
  {
    title: "También en el móvil",
    body: "Crea facturas, apunta gastos y mira cómo va el trimestre desde el móvil o la tablet, sin instalar nada.",
    color: "bg-chrome",
    path: "M7 2h10v20H7zM11 18h2",
  },
] as const;

export function LandingFeatures() {
  return (
    <section id="funciones" className="mx-auto flex max-w-[1160px] flex-col gap-9 px-6 py-24">
      <h2 className="m-0 max-w-[720px] font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Todo lo que hoy tienes repartido en carpetas del Drive.
      </h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="flex flex-col gap-2.5 border border-border bg-surface p-6"
          >
            <span
              className={`flex size-9 items-center justify-center ${feature.color}`}
              aria-hidden="true"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-white"
              >
                <path d={feature.path} />
              </svg>
            </span>
            <h3 className="m-0 text-xl font-semibold text-ink">{feature.title}</h3>
            <p className="m-0 text-[15px] leading-relaxed text-muted">{feature.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
