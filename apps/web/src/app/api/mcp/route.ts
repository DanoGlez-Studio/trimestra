import { connection } from "next/server";
import { handleAgentRequest } from "@/lib/agents/server";

/** Where AI agents connect (Model Context Protocol). See docs/ai-agents.md. */
async function handle(request: Request) {
  await connection();
  return handleAgentRequest(request);
}

export { handle as DELETE, handle as GET, handle as POST };
