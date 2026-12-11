const ROWS: { feature: string; cells: string[] }[] = [
  { feature: "Facturas y presupuestos en PDF", cells: ["Sí", "Sí", "Sí", "Sí"] },
  { feature: "Clientes, cobros y gastos", cells: ["Sí", "Sí", "Sí", "Sí"] },
  { feature: "Estimación de impuestos trimestrales", cells: ["Sí", "Sí", "Sí", "Sí"] },
  { feature: "Importar desde Excel o CSV", cells: ["Solo probarlo", "Sí", "Sí", "Sí"] },
  { feature: "Conexión con asistentes de IA", cells: ["—", "Sí", "Sí", "Sí"] },
  { feature: "Portal para tus clientes", cells: ["Solo probarlo", "Sí", "—", "Sí"] },
  { feature: "Gastos desde la foto del ticket", cells: ["—", "Con tu clave de Claude", "—", "Sí, 200 al mes"] },
  { feature: "Facturas recurrentes y recordatorios", cells: ["—", "Sí", "—", "Sí"] },
  { feature: "Acceso para tu gestoría", cells: ["—", "Sí", "—", "3 personas"] },
  { feature: "Tu diseño en facturas y presupuestos", cells: ["Solo probarlo", "Sí", "—", "Sí"] },
  { feature: "Guarda tus datos", cells: ["Se borran cada día", "Sí", "Sí", "Sí"] },
  { feature: "Envío de facturas por email", cells: ["—", "Con tu servidor de correo", "Sí", "Sí"] },
  { feature: "Quién mantiene el servidor", cells: ["Nosotros", "Tú", "Nosotros", "Nosotros"] },
  { feature: "Precio", cells: ["Gratis", "Gratis", "6 €/mes o 60 €/año", "12 €/mes o 120 €/año"] },
];

const COLS = ["Demo", "Self-hosted", "Autónomo", "Pro"] as const;

export function PricingComparison() {
  return (
    <section className="flex w-full flex-col gap-5">
      <h2 className="m-0 font-display text-3xl font-bold tracking-tight text-ink">
        Comparativa de funciones
      </h2>
      <div className="relative overflow-x-auto border border-border bg-surface">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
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
