import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getMode } from "@/lib/mode";
import { pingSchema } from "@/lib/telemetry/ping";

const MAX_BODY = 1024;

/**
 * New installations accepted per hour, all senders together. Anyone can call
 * this endpoint, so it stops a script from filling the table without having to
 * look at IP addresses. A rejected installation tries again the next day.
 */
const MAX_NEW_PER_HOUR = 60;
let hour = 0;
let createdThisHour = 0;

function canCreate(): boolean {
  const now = Math.floor(Date.now() / 3_600_000);
  if (now !== hour) {
    hour = now;
    createdThisHour = 0;
  }
  return ++createdThisHour <= MAX_NEW_PER_HOUR;
}

/** Receives the anonymous daily ping of self-hosted installations. */
export async function POST(request: Request) {
  if (getMode() !== "hosted") return new Response("Not found", { status: 404 });

  const declared = Number(request.headers.get("content-length"));
  if (!declared || declared > MAX_BODY) return new Response("Invalid ping", { status: 400 });
  const parsed = pingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid ping", { status: 400 });

  const { installationId, version, invoices, clients } = parsed.data;
  const seen = { version, invoicesRange: invoices, clientsRange: clients, lastSeenAt: new Date() };

  const [known] = await db
    .select({ id: schema.installations.id })
    .from(schema.installations)
    .where(eq(schema.installations.id, installationId));
  if (!known && !canCreate()) return new Response("Try again later", { status: 429 });

  await db
    .insert(schema.installations)
    .values({ id: installationId, ...seen })
    .onDuplicateKeyUpdate({ set: seen });
  return new Response(null, { status: 204 });
}
