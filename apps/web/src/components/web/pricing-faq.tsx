const FAQ = [
  {
    q: "¿Qué pasa con mis datos si cancelo?",
    a: "Tu cuenta pasa a solo lectura: puedes seguir entrando para consultar tus datos y descargar tus facturas y presupuestos en PDF. Para volver a crear o modificar, activa de nuevo tu plan.",
  },
  {
    q: "¿Puedo pasar de self-hosted a hosted (y al revés)?",
    a: "Todavía no hay una herramienta para traspasar los datos de una versión a otra.",
  },
  {
    q: "¿Puedo cambiar de plan?",
    a: "Sí, cuando quieras, desde Plan y facturación. Si pasas a Pro pagas solo la diferencia hasta tu próxima renovación; si vuelves a Autónomo, lo que hayas guardado con Pro se conserva, pero las funciones de Pro quedan en pausa.",
  },
  {
    q: "¿Se añade algo al precio?",
    a: "No. El precio de cada plan es lo que pagas: no se añade ningún impuesto en el momento del cobro.",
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
