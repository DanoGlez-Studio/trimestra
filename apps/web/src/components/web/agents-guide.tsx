import Link from "next/link";
import type { ReactNode } from "react";

const URL = "https://tu-trimestra.example/api/mcp";
const KEY = "TU_CLAVE";

const CLAUDE_CODE = `claude mcp add --transport http --scope user trimestra ${URL} --header "Authorization: Bearer ${KEY}"`;

const CURSOR = `{
  "mcpServers": {
    "trimestra": {
      "url": "${URL}",
      "headers": { "Authorization": "Bearer ${KEY}" }
    }
  }
}`;

const VS_CODE = `{
  "inputs": [
    { "type": "promptString", "id": "trimestra", "description": "Clave de Trimestra", "password": true }
  ],
  "servers": {
    "trimestra": {
      "type": "http",
      "url": "${URL}",
      "headers": { "Authorization": "Bearer \${input:trimestra}" }
    }
  }
}`;

const CODEX = `[mcp_servers.trimestra]
url = "${URL}"
http_headers = { "Authorization" = "Bearer ${KEY}" }`;

const PROBLEMS = [
  {
    problem: "Dice que la clave falta o no es correcta",
    fix: "Comprueba que pone «Bearer», un espacio y la clave completa, que empieza por «trimestra_». Si la eliminaste o la perdiste, crea otra.",
  },
  {
    problem: "Claude no encuentra la dirección",
    fix: "La web y la aplicación de Claude se conectan desde internet. Si instalaste Trimestra en tu ordenador o en una red privada, usa Claude Code, Cursor u otro programa de ese mismo equipo.",
  },
  { problem: "Dice que la clave ha caducado", fix: "Crea una nueva en Ajustes y cámbiala en tu asistente." },
  {
    problem: "Puede consultar, pero no guardar",
    fix: "La clave es de solo lectura o, en la versión alojada, no tienes un plan activo. Para lo primero, crea una clave de lectura y escritura.",
  },
  { problem: "Pide esperar unos segundos", fix: "Ha hecho muchas consultas seguidas. Espera un minuto y sigue." },
  {
    problem: "Habla de condiciones de uso nuevas",
    fix: "Entra en Trimestra con tu navegador y acéptalas. El asistente volverá a funcionar.",
  },
] as const;

/** Public guide to connect an AI assistant, for people without technical knowledge. */
export function AgentsGuide() {
  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-12 px-6 py-16 sm:py-20">
      <header className="flex flex-col gap-4">
        <h1 className="m-0 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Conecta tu asistente de IA
        </h1>
        <p className="m-0 text-lg leading-relaxed text-muted">
          Pregúntale a Claude, Cursor u otro asistente cuánto te deben, qué has gastado o cuánto pagarás este trimestre.
          También puede prepararte borradores de factura.
        </p>
      </header>

      <Section title="Qué puede hacer">
        <div className="grid gap-4 sm:grid-cols-3">
          <Permission title="Siempre">Consultar tus facturas, presupuestos, clientes, gastos e impuestos.</Permission>
          <Permission title="Si lo permites">
            Guardar clientes, gastos, presupuestos y borradores de factura.
          </Permission>
          <Permission title="Nunca">
            Emitir o enviar facturas, anular, borrar, registrar cobros ni cambiar tu cuenta o tu suscripción.
          </Permission>
        </div>
        <Text>Lo que deja en borrador lo revisas y lo emites tú desde Trimestra.</Text>
      </Section>

      <Section title="1. Crea una clave">
        <Steps>
          <li>
            Entra en Trimestra y abre{" "}
            <Link href="/app/ajustes?tab=agentes" className="font-medium text-link">
              Ajustes, Agentes de IA
            </Link>
            .
          </li>
          <li>Pulsa «Crear clave» y ponle un nombre que reconozcas, como «Claude en el portátil».</li>
          <li>Elige «Solo lectura» si únicamente quieres hacerle preguntas.</li>
          <li>Copia la clave y la dirección de conexión. La clave solo se muestra una vez.</li>
        </Steps>
        <Text>
          La clave es como una contraseña: no la pegues en una conversación ni la compartas. Pégala solo donde indican
          estos pasos.
        </Text>
      </Section>

      <Section title="2. Conéctala">
        <Text>
          Elige tu asistente. En los ejemplos, cambia <Code>{URL}</Code> por tu dirección de conexión y{" "}
          <Code>{KEY}</Code> por tu clave.
        </Text>

        <Client name="Claude (web y aplicación)">
          <Steps>
            <li>Abre la configuración de Claude, entra en «Conectores» y elige añadir un conector personalizado.</li>
            <li>Escribe «Trimestra» como nombre y pega tu dirección de conexión.</li>
            <li>
              Como forma de acceso elige la clave de API («API key»), no el inicio de sesión. Si pide una cabecera, su
              nombre es <Code>Authorization</Code>.
            </li>
            <li>
              Escribe <Code>Bearer</Code>, un espacio y tu clave. Si Claude ofrece añadir «Bearer» por ti, pega solo la
              clave.
            </li>
            <li>Revísalo antes de guardar: después no se puede cambiar el acceso, hay que quitar el conector y añadirlo otra vez.</li>
          </Steps>
          <Text>En un equipo, quien use ese conector verá tus datos. No lo compartas.</Text>
        </Client>

        <Client name="Claude Code">
          <Text>Ejecuta esto en la terminal:</Text>
          <Block>{CLAUDE_CODE}</Block>
        </Client>

        <Client name="Cursor">
          <Text>
            Abre el archivo <Code>.cursor/mcp.json</Code> de tu carpeta personal (créalo si no existe) y añade:
          </Text>
          <Block>{CURSOR}</Block>
        </Client>

        <Client name="Visual Studio Code">
          <Text>
            Ejecuta el comando «MCP: Open User Configuration» y añade esto. Te pedirá la clave la primera vez y la
            guardará protegida.
          </Text>
          <Block>{VS_CODE}</Block>
        </Client>

        <Client name="Codex">
          <Text>
            Añade esto al archivo <Code>.codex/config.toml</Code> de tu carpeta personal:
          </Text>
          <Block>{CODEX}</Block>
        </Client>

        <Client name="ChatGPT">
          <Text>Todavía no es compatible: su web no permite conectarse con una clave.</Text>
        </Client>

        <Client name="Otro asistente">
          <Text>
            Sirve cualquiera que admita servidores MCP remotos (por HTTP) con una clave. Usa tu dirección de conexión y
            la cabecera <Code>Authorization</Code> con el valor <Code>Bearer {KEY}</Code>.
          </Text>
        </Client>
      </Section>

      <Section title="3. Pruébala">
        <Text>Pregúntale, por ejemplo:</Text>
        <ul className="m-0 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted">
          <li>«¿Qué facturas tengo vencidas en Trimestra y cuánto suman?»</li>
          <li>«¿Cuánto llevo gastado en software este año?»</li>
          <li>«¿Cuánto pagaré aproximadamente este trimestre?»</li>
          <li>«Prepara un borrador de factura para mi último cliente: 10 horas a 40 €.»</li>
        </ul>
      </Section>

      <Section title="Cuida tus datos">
        <ul className="m-0 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted">
          <li>
            Lo que consulta el asistente llega a la empresa que lo ofrece, incluidos los datos de tus clientes. Revisa
            su política de privacidad antes de conectarlo.
          </li>
          <li>Los asistentes se equivocan. Comprueba los importes y los datos antes de usarlos o de emitir una factura.</li>
          <li>Crea una clave para cada asistente y elimina las que no uses.</li>
          <li>
            Si crees que alguien tiene tu clave, elimínala en Ajustes: deja de funcionar al momento. Cambiar tu
            contraseña no elimina las claves.
          </li>
        </ul>
      </Section>

      <Section title="Si algo no funciona">
        <dl className="m-0 flex flex-col gap-4">
          {PROBLEMS.map(({ problem, fix }) => (
            <div key={problem}>
              <dt className="text-[15px] font-semibold text-ink">{problem}</dt>
              <dd className="m-0 mt-1 text-[15px] leading-relaxed text-muted">{fix}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="m-0 font-display text-2xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Client({ name, children }: { name: string; children: ReactNode }) {
  return (
    <details className="border border-border bg-surface p-5">
      <summary className="cursor-pointer text-base font-semibold text-ink">{name}</summary>
      <div className="mt-4 flex flex-col gap-3">{children}</div>
    </details>
  );
}

function Permission({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border border-border bg-surface p-5">
      <h3 className="m-0 text-base font-semibold text-ink">{title}</h3>
      <p className="m-0 mt-2 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}

const Text = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[15px] leading-relaxed text-muted">{children}</p>
);

const Steps = ({ children }: { children: ReactNode }) => (
  <ol className="m-0 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-muted">{children}</ol>
);

const Code = ({ children }: { children: ReactNode }) => (
  <code className="break-words font-mono text-[13px] text-ink">{children}</code>
);

const Block = ({ children }: { children: string }) => (
  <pre className="m-0 overflow-x-auto border border-border bg-chrome p-4 font-mono text-[13px] leading-relaxed text-chrome-ink">
    <code>{children}</code>
  </pre>
);
