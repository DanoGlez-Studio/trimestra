import "server-only";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getMode } from "@/lib/mode";
import { version } from "../../../package.json";
import { usageRange, type Ping } from "./ping";

const ENDPOINT = "https://trimestra.danoglez.dev/api/telemetry";
const FIRST_PING_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Random id of this installation, created on the first ping. */
async function getInstallationId(): Promise<string> {
  const name = "installation_id";
  await db.insert(schema.appMeta).ignore().values({ name, value: crypto.randomUUID() });
  const [row] = await db.select().from(schema.appMeta).where(eq(schema.appMeta.name, name));
  return row.value;
}

async function sendPing(): Promise<void> {
  const [installationId, [invoices], [clients]] = await Promise.all([
    getInstallationId(),
    db.select({ total: count() }).from(schema.invoices),
    db.select({ total: count() }).from(schema.clients),
  ]);
  const ping: Ping = {
    installationId,
    version,
    invoices: usageRange(invoices.total),
    clients: usageRange(clients.total),
  };
  await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(ping),
    signal: AbortSignal.timeout(10_000),
  });
}

/** Starts the daily ping. Only real self-hosted installations that did not turn it off. */
export function startTelemetry(): void {
  if (getMode() !== "selfhosted" || process.env.NODE_ENV !== "production") return;
  if (process.env.TELEMETRY_DISABLED === "true") return;

  // Without internet or with our server down, the app must not notice.
  const ping = () => void sendPing().catch(() => {});
  setTimeout(ping, FIRST_PING_MS).unref();
  setInterval(ping, DAY_MS).unref();
}
