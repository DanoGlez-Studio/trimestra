import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { isEmailConfigured, sendEmail } from "./email";
import { requestOrigin } from "./emails/origin";
import { existingAccountEmail, loginLinkEmail, passwordResetEmail, verifyEmailEmail } from "./emails/templates";
import { areSignupsClosed } from "./mode";

const MAGIC_LINK_MINUTES = 15;
const VERIFY_HOURS = 24;
const RESET_HOURS = 1;

const HOUR = 60 * 60;

/** Public URL of a page of this installation. */
const page = (path: string) => (process.env.BETTER_AUTH_URL ?? "").replace(/\/+$/, "") + path;

/**
 * Authentication with Better Auth: email + password and magic links.
 *
 * An address must be confirmed before signing in with a password. Without
 * that, the first magic link would delete the password: Better Auth cannot
 * know whether the owner of the address was the one who set it. Installations
 * without SMTP skip it, because nobody would receive the email.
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
    requireEmailVerification: isEmailConfigured(),
    resetPasswordTokenExpiresIn: RESET_HOURS * HOUR,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({ to: user.email, ...passwordResetEmail({ url, loginUrl: page("/login"), hours: RESET_HOURS }) });
    },
    // Using the link we emailed proves the address is theirs.
    onPasswordReset: async ({ user }) => {
      await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.id, user.id));
    },
    onExistingUserSignUp: async ({ user }) => {
      await sendEmail({
        to: user.email,
        ...existingAccountEmail({ loginUrl: page("/login"), resetUrl: page("/recuperar") }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: isEmailConfigured(),
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: VERIFY_HOURS * HOUR,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({ to: user.email, ...verifyEmailEmail({ url, hours: VERIFY_HOURS }) });
    },
  },
  advanced: {
    ipAddress: {
      // Attempts are limited per visitor, so the proxy must say who each one is.
      ...(process.env.TRUSTED_IP_HEADER ? { ipAddressHeaders: [process.env.TRUSTED_IP_HEADER] } : {}),
    },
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
