const COMPOSE = `services:
  app:
    image: ghcr.io/danoglez-studio/trimestra:latest
    ports:
      - "3000:3000"
    environment:
      TRIMESTRA_MODE: selfhosted
      DATABASE_URL: mysql://trimestra:cambia-esta-clave@mysql:3306/trimestra
      BETTER_AUTH_SECRET: cambia-esto-por-un-texto-largo-y-aleatorio
      BETTER_AUTH_URL: https://tu-dominio.example
      # TELEMETRY_DISABLED: "true"
    depends_on:
      - mysql
    restart: unless-stopped

  mysql:
    image: mysql:8.4
    environment:
      MYSQL_DATABASE: trimestra
      MYSQL_USER: trimestra
      MYSQL_PASSWORD: cambia-esta-clave
      MYSQL_ROOT_PASSWORD: cambia-esta-clave-root
    volumes:
      - trimestra_mysql:/var/lib/mysql
    restart: unless-stopped

volumes:
  trimestra_mysql:`;

const REQUIREMENTS = [
  "Docker Engine 24+ y Docker Compose v2",
  "Un servidor o máquina con al menos 1 GB de RAM libre",
  "Puerto 3000 libre (o el que mapees en Compose)",
  "Almacenamiento persistente para el volumen de MySQL",
] as const;

export function InstallGuide() {
  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-12 px-6 py-16 sm:py-20">
      <header className="flex flex-col gap-4">
        <h1 className="m-0 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Instálalo tú
        </h1>
        <p className="m-0 text-lg leading-relaxed text-muted">
          Trimestra self-hosted es gratis. El código es source-available (FSL): puedes usarlo en tu
          negocio, modificarlo para ti y no revenderlo ni ofrecerlo como servicio a terceros.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="m-0 font-display text-2xl font-bold text-ink">Requisitos</h2>
        <ul className="m-0 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted">
          {REQUIREMENTS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="m-0 font-display text-2xl font-bold text-ink">Docker Compose</h2>
        <p className="m-0 text-sm leading-relaxed text-muted">
          Guarda esto como <code className="font-mono text-ink">docker-compose.yml</code> y arranca
          con <code className="font-mono text-ink">docker compose up -d</code>. Luego abre{" "}
          <code className="font-mono text-ink">http://localhost:3000</code>.
        </p>
        <pre className="relative overflow-x-auto border border-border bg-chrome p-5 font-mono text-[13px] leading-relaxed text-chrome-ink">
          <code>{COMPOSE}</code>
        </pre>
        <p className="m-0 text-sm text-muted">
          Cambia las contraseñas de MySQL y BETTER_AUTH_SECRET antes de usarlo en producción. La imagen oficial es{" "}
          <code className="font-mono text-ink">ghcr.io/danoglez-studio/trimestra:latest</code> y el
          modo se fija con <code className="font-mono text-ink">TRIMESTRA_MODE=selfhosted</code>.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="m-0 font-display text-2xl font-bold text-ink">Telemetría</h2>
        <p className="m-0 text-sm leading-relaxed text-muted">
          En self-hosted, Trimestra envía un ping anónimo una vez al día. Sirve para saber cuántas
          instalaciones activas hay y en qué versión. Nunca incluye facturas, clientes, NIFs ni
          ningún otro dato de negocio.
        </p>
        <div className="rounded border border-border bg-surface p-5">
          <h3 className="m-0 text-sm font-semibold text-ink">Qué se envía cada día</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>
              Un <strong className="font-medium text-ink">identificador aleatorio de instalación</strong>{" "}
              (no vinculado a tu persona ni a tu dominio).
            </li>
            <li>
              La <strong className="font-medium text-ink">versión</strong> de Trimestra instalada.
            </li>
            <li>
              <strong className="font-medium text-ink">Rangos de uso</strong> agregados (por ejemplo,
              intervalos del número de facturas o clientes), nunca valores exactos ni listados.
            </li>
          </ul>
        </div>
        <p className="m-0 text-sm leading-relaxed text-muted">
          Para desactivarla por completo, define{" "}
          <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[13px] text-ink">
            TELEMETRY_DISABLED=true
          </code>{" "}
          en el servicio <code className="font-mono text-ink">app</code> del Compose y reinicia.
        </p>
      </section>
    </div>
  );
}
