import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { getMode } from "@/lib/mode";
import { isListedEmail } from "./emails";

/**
 * Whether the current request comes from someone who runs the hosted edition:
 * signed in, with a confirmed address listed in `ADMIN_EMAILS`. The address
 * must be confirmed because anyone can sign up with somebody else's.
 */
export const isAdmin = cache(async (): Promise<boolean> => {
  await connection();
  if (getMode() !== "hosted" || !process.env.ADMIN_EMAILS) return false;

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified) return false;
  return isListedEmail(session.user.email, process.env.ADMIN_EMAILS);
});

/** For every read of other people's data: a 404 for everybody else, so the panel is not revealed. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) notFound();
}
