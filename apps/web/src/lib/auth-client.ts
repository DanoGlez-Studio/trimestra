"use client";

import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Browser-side auth client: sign up, sign in, magic links and sign out. */
export const authClient = createAuthClient({
  plugins: [magicLinkClient()],
});
