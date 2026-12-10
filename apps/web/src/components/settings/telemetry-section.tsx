/** Explains the anonymous daily ping of the self-hosted edition. */
export function TelemetrySection() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="m-0 text-xl font-semibold text-ink">Telemetría</h2>
      <p className="m-0 text-sm leading-relaxed text-muted">
        En la edición self-hosted, Trimestra envía un ping anónimo una vez al día. Sirve para saber
        cuántas instalaciones activas hay y en qué versión. Nunca incluye facturas, clientes, NIFs ni
        ningún otro dato de negocio.
      </p>
      <div className="rounded border border-border bg-surface-muted p-4">
        <h3 className="m-0 text-sm font-semibold text-ink">Qué se envía cada día</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>
            Un <strong className="font-medium text-ink">identificador aleatorio de instalación</strong>{" "}
            (no vinculado a tu persona ni a tu dominio).
          </li>
          <li>
            La <strong className="font-medium text-ink">versión</strong> de Trimestra que tienes
            instalada.
          </li>
          <li>
            <strong className="font-medium text-ink">Rangos de uso</strong> agregados (por ejemplo,
            intervalos del número de facturas o clientes), nunca valores exactos ni listados.
          </li>
        </ul>
      </div>
      <p className="m-0 text-sm leading-relaxed text-muted">
        Para desactivarla por completo, define la variable de entorno{" "}
        <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[13px] text-ink">
          TELEMETRY_DISABLED=true
        </code>{" "}
        en el entorno donde corre la aplicación y reinicia el servicio.
      </p>
    </div>
  );
}
