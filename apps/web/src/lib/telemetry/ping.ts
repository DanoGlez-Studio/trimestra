/**
 * The anonymous daily ping of self-hosted installations: its exact content.
 * If it changes, update what users are told in `components/web/install-guide`
 * and `components/settings/telemetry-section`.
 */
import { z } from "zod";

/** Lower bound of each range. Exact figures are never sent. */
const RANGES = [
  [1001, "1000+"],
  [201, "201-1000"],
  [51, "51-200"],
  [11, "11-50"],
  [1, "1-10"],
  [0, "0"],
] as const;

export type UsageRange = (typeof RANGES)[number][1];

export function usageRange(count: number): UsageRange {
  return RANGES.find(([from]) => count >= from)?.[1] ?? "0";
}

const rangeSchema = z.enum(RANGES.map(([, label]) => label) as [UsageRange, ...UsageRange[]]);

export const pingSchema = z.strictObject({
  /** Random, created by the installation; linked to no person or domain. */
  installationId: z.uuid(),
  version: z.string().regex(/^[0-9A-Za-z.+-]{1,32}$/),
  invoices: rangeSchema,
  clients: rangeSchema,
});

export type Ping = z.infer<typeof pingSchema>;
