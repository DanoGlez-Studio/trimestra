const ROWS: { feature: string; cells: string[] }[] = [
  {
    feature: "Facturas y presupuestos",
    cells: ["Sí", "Sí", "Sí", "Sí", "Sí"],
  },
  {
    feature: "Gastos e impuestos trimestrales",
    cells: ["Sí", "Sí", "Sí", "Sí", "Sí"],
  },
  {
    feature: "Usuarios",
    cells: ["—", "Ilimitados", "1", "Varios", "Gestoría + 10"],
  },
  {
    feature: "Portal de clientes con pago",
    cells: ["Vista", "Sí", "—", "Sí", "Sí"],
  },
  {
    feature: "Facturas recurrentes",
    cells: ["Vista", "Sí", "—", "Sí", "Sí"],
  },
  {
    feature: "Acceso gestoría / Verifactu",
    cells: ["Vista", "Sí", "—", "Sí", "Sí"],
  },
  {
    feature: "Copias de seguridad gestionadas",
    cells: ["—", "Tú", "Sí", "Sí", "Sí"],
  },
  {
    feature: "Precio (sin impuestos)",
    cells: ["Gratis", "Gratis", "6 €/mes", "12 €/mes", "29 €/mes"],
  },
];

const COLS = ["Demo", "Self-hosted", "Autónomo", "Pro", "Gestoría"] as const;

export function PricingComparison() {
  return (
    <section className="flex w-full flex-col gap-5">
      <h2 className="m-0 font-display text-3xl font-bold tracking-tight text-ink">
        Comparativa de funciones
      </h2>
      <div className="overflow-x-auto border border-border bg-surface">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted">
              <th scope="col" className="px-4 py-3 font-semibold text-ink">
                Función
              </th>
              {COLS.map((col) => (
                <th key={col} scope="col" className="px-4 py-3 font-semibold text-ink">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.feature} className="border-b border-border last:border-b-0">
                <th scope="row" className="px-4 py-3 text-left font-medium text-ink">
                  {row.feature}
                </th>
                {row.cells.map((cell, i) => (
                  <td key={`${row.feature}-${COLS[i]}`} className="px-4 py-3 text-muted">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
