import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { db, schema } from "@/db";
import { sendEmail } from "./email";

/**
 * Authentication with Better Auth: email + password and magic links.
 *
 * Every new user gets their own workspace, where they are the owner. Joining
 * an existing workspace (a tax adviser invited by the owner) comes later.
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (created) => {
          const [workspace] = await db
            .insert(schema.workspaces)
            .values({ name: created.name, email: created.email })
            .returning({ id: schema.workspaces.id });
          await db.insert(schema.workspaceMembers).values({
            workspaceId: workspace.id,
            userId: created.id,
            role: "owner",
          });
        },
      },
    },
  },
  plugins: [
    magicLink({
      expiresIn: 60 * 15,
      sendMagicLink: async ({ email, url }) => {
        await sendEmail({
          to: email,
          subject: "Tu enlace para entrar en Trimestra",
          text: `Hola:\n\nEntra en Trimestra con este enlace (caduca en 15 minutos):\n${url}\n\nSi no lo has pedido tú, ignora este email.`,
        });
      },
    }),
    // Must be last: lets server actions set the session cookie.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
