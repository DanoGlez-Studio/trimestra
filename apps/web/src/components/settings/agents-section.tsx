import Link from "next/link";
import { Chip } from "@/components/ui/status-chip";
import { getAgentTokens, type AgentToken } from "@/lib/data/agent-tokens";
import { getCurrentWorkspace } from "@/lib/workspace";
import { CopyField } from "./copy-field";
import { CreateTokenButton, RevokeTokenButton } from "./agent-token-dialogs";

const DATE = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Address that people paste in their AI agent. */
const connectionUrl = () => `${(process.env.BETTER_AUTH_URL ?? "").replace(/\/+$/, "")}/api/mcp`;

/** Keys that connect AI agents (Claude, Cursor…) to the person's data. */
export async function AgentsSection({ demo }: { demo: boolean }) {
  const [tokens, { role }] = await Promise.all([getAgentTokens(), getCurrentWorkspace()]);
  const url = connectionUrl();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-[560px] flex-col gap-2">
          <h2 className="m-0 text-xl font-semibold text-ink">Agentes de IA</h2>
          <p className="m-0 text-sm leading-relaxed text-muted">
            Conecta Claude, Cursor u otro asistente para preguntarle por tus facturas, gastos e impuestos, o para que te
            prepare borradores. No puede emitir ni enviar facturas, anular, borrar ni registrar cobros.
          </p>
          <Link href="/agentes" className="text-sm font-medium text-link">
            Cómo conectarlo, paso a paso
          </Link>
        </div>
        <CreateTokenButton demo={demo} url={url} canWrite={role !== "viewer"} />
      </div>

      <CopyField label="Dirección de conexión" value={url} />

      {tokens.length === 0 ? (
        <p className="m-0 rounded border border-border bg-surface-muted p-4 text-sm text-muted">
          Todavía no tienes ninguna clave. Crea una por cada asistente que conectes: así puedes eliminarla sin afectar a
          los demás.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0" aria-label="Claves">
          {tokens.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TokenRow({ token }: { token: AgentToken }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3.5">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <strong className="break-words text-sm text-ink">{token.name}</strong>
          <Chip tone={token.scope === "write" ? "warn" : "info"}>
            {token.scope === "write" ? "Lectura y escritura" : "Solo lectura"}
          </Chip>
          {token.expired ? <Chip tone="danger">Caducada</Chip> : null}
        </span>
        <span className="text-[13px] text-muted">
          Termina en <span className="font-mono">{token.hint}</span> · {token.expired ? "Caducó" : "Caduca"} el{" "}
          {DATE.format(token.expiresAt)} ·{" "}
          {token.lastUsedAt ? `Último uso: ${DATE_TIME.format(token.lastUsedAt)}` : "Sin usar"}
        </span>
      </div>
      <RevokeTokenButton id={token.id} name={token.name} />
    </li>
  );
}
