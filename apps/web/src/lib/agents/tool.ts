import type { McpServer } from "@modelcontextprotocol/server";
import { toCents } from "@trimestra/core";
import { z } from "zod";
import { ActionError, type ActionResult } from "@/lib/actions/common";

const UNEXPECTED = "Ha fallado algo en Trimestra. Inténtalo de nuevo en unos minutos.";

export type ToolSetup = { server: McpServer; hitToolLimit: () => number };

interface ToolConfig<S extends z.ZodObject> {
  title: string;
  description: string;
  input: S;
  /** True if the tool changes data. Clients use it to ask for confirmation. */
  writes?: boolean;
}

const failure = (message: string) => ({ isError: true, content: [{ type: "text" as const, text: message }] });

/**
 * Registers a tool with everything they share: rate limit, plain JSON results
 * and errors the model can explain. Unexpected errors are logged, never sent.
 */
export function addTool<S extends z.ZodObject>(
  { server, hitToolLimit }: ToolSetup,
  name: string,
  { title, description, input, writes = false }: ToolConfig<S>,
  run: (args: z.output<S>) => Promise<unknown>,
) {
  server.registerTool(
    name,
    {
      title,
      description,
      // Strict: an argument we do not support is an error, not something to ignore.
      inputSchema: input.strict() as z.ZodObject,
      annotations: { readOnlyHint: !writes, destructiveHint: false, idempotentHint: !writes, openWorldHint: false },
    },
    async (args: unknown) => {
      const wait = hitToolLimit();
      if (wait) return failure(`Demasiadas consultas seguidas. Espera ${wait} segundos y vuelve a intentarlo.`);
      try {
        return { content: [{ type: "text" as const, text: JSON.stringify(await run(args as z.output<S>)) }] };
      } catch (error) {
        if (error instanceof ActionError) return failure(error.message);
        console.error(`[agents] ${name}`, error);
        return failure(UNEXPECTED);
      }
    },
  );
}

/** The data of a server action, or its error with the fields that failed. */
export function unwrap<T>(result: ActionResult<T>): T {
  if (result.ok) return result.data;
  const fields = Object.entries(result.fieldErrors ?? {}).map(([field, message]) => `${field}: ${message}`);
  throw new ActionError([result.error, ...fields].join(" "));
}

/* ------------------------------- Arguments ------------------------------ */

export const day = (description: string) => z.iso.date("Fecha no válida. Usa AAAA-MM-DD.").describe(`${description} (AAAA-MM-DD).`);

/** Euros with up to two decimals, turned into the integer cents used everywhere else. */
export const euros = (description: string) =>
  z
    .number()
    .min(0, "El importe no puede ser negativo.")
    .max(20_000_000)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, "Usa como máximo dos decimales.")
    .describe(`${description}, en euros. Por ejemplo, 1140.97.`);

export const centsOf = toCents;

export const page = {
  limit: z.number().int().min(1).max(100).default(25).describe("Cuántos resultados devolver."),
  offset: z.number().int().min(0).default(0).describe("Cuántos resultados saltar, para pedir los siguientes."),
};

export function paginate<T, V>(items: T[], { limit, offset }: { limit: number; offset: number }, view: (item: T) => V) {
  return { total: items.length, offset, items: items.slice(offset, offset + limit).map(view) };
}
