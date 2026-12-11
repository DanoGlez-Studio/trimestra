"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { LEGAL_VERSION } from "@/lib/legal/content";
import { safeNext } from "@/lib/legal/text";

/** Records that the signed-in person accepts the current version of the terms. */
export async function acceptTerms(formData: FormData): Promise<void> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const next = safeNext(formData.get("next"));
  if (formData.get("accept") !== "on") redirect(`/condiciones?next=${encodeURIComponent(next)}&error=1`);
  await db
    .insert(schema.legalAcceptances)
    .values({ userId: session.user.id, version: LEGAL_VERSION })
    // Keep the date of the first acceptance.
    .onDuplicateKeyUpdate({ set: { version: LEGAL_VERSION } });
  redirect(next);
}
