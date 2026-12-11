import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { db, schema } from "@/db";
import { sendEmail } from "./email";
import { requestOrigin } from "./emails/origin";
import { loginLinkEmail } from "./emails/templates";
import { areSignupsClosed } from "./mode";

const MAGIC_LINK_MINUTES = 15;

/**
 * Authentication with Better Auth: email + password and magic links.
 *
 * Every new user gets their own workspace, where they are the owner. Joining
 * an existing workspace (a tax adviser invited by the owner) comes later.
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "mysql",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: areSignupsClosed(),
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
          // MySQL has no RETURNING: the id is generated here.
          const workspaceId = crypto.randomUUID();
          await db.insert(schema.workspaces).values({ id: workspaceId, name: created.name, email: created.email });
          await db.insert(schema.workspaceMembers).values({
            workspaceId,
            userId: created.id,
            role: "owner",
          });
        },
      },
    },
  },
  plugins: [
    magicLink({
      expiresIn: 60 * MAGIC_LINK_MINUTES,
      // A magic link for an unknown email would create the account.
      disableSignUp: areSignupsClosed(),
      sendMagicLink: async ({ email, url }, ctx) => {
        const origin = requestOrigin(ctx?.request?.headers.get("user-agent"));
        await sendEmail({ to: email, ...loginLinkEmail({ url, minutes: MAGIC_LINK_MINUTES, origin }) });
      },
    }),
    // Must be last: lets server actions set the session cookie.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
