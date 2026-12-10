const FAQ = [
  {
    q: "¿Qué pasa con mis datos si cancelo?",
    a: "Puedes exportar facturas, gastos, clientes y documentos antes de cancelar. Tras la baja conservamos una copia durante un tiempo limitado por si vuelves; después se elimina. Si prefieres borrarlo todo de inmediato, puedes pedirlo desde Ajustes o escribiéndonos.",
  },
  {
    q: "¿Puedo pasar de self-hosted a hosted (y al revés)?",
    a: "Sí. Exportas tus datos en self-hosted e importas en la cuenta alojada, o al contrario. El formato de exportación es el mismo en ambas ediciones.",
  },
  {
    q: "¿Los precios incluyen impuestos?",
    a: "No. Todos los precios de esta página se muestran sin impuestos. El IGIC o el IVA aplicable se añade en el momento del cobro según tu domicilio fiscal.",
  },
] as const;

export function PricingFaq() {
  return (
    <section className="flex w-full flex-col gap-5">
      <h2 className="m-0 font-display text-3xl font-bold tracking-tight text-ink">
        Preguntas frecuentes
      </h2>
      <div className="flex flex-col gap-3">
        {FAQ.map((item) => (
          <details
            key={item.q}
            className="group border border-border bg-surface open:bg-surface"
          >
            <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-ink marker:content-none [&::-webkit-details-marker]:hidden">
              <span className="flex items-center justify-between gap-3">
                {item.q}
                <span className="text-muted transition group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </span>
            </summary>
            <p className="m-0 border-t border-border px-5 py-4 text-sm leading-relaxed text-muted">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
