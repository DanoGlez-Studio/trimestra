import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { CurrentWorkspace } from "@/lib/workspace";

export type AgentWorkspace = CurrentWorkspace & { userId: string; agent: { canWrite: boolean } };

/**
 * Who the current request acts for when it comes from an AI agent. Kept on the
 * server and set only after checking the key, so no header, cookie or argument
 * can change it. `getCurrentWorkspace` reads it, and with it every query and
 * every write, exactly as they do for someone signed in on the web.
 */
const storage = new AsyncLocalStorage<AgentWorkspace>();

export const runAsAgent = <T>(workspace: AgentWorkspace, body: () => Promise<T>): Promise<T> =>
  storage.run(workspace, body);

export const currentAgent = (): AgentWorkspace | undefined => storage.getStore();
