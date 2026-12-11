"use client";

import { useRef } from "react";
import { switchWorkspace } from "@/lib/actions/members";
import type { NavUser } from "./nav";

/** For people with access to several accounts: their own and the ones they were invited to. */
export function WorkspaceSwitcher({ workspaces, className = "" }: { workspaces: NonNullable<NavUser["workspaces"]>; className?: string }) {
  const form = useRef<HTMLFormElement>(null);
  if (workspaces.length < 2) return null;
  const current = workspaces.find((w) => w.current)?.id ?? workspaces[0].id;
  return (
    <form ref={form} action={(data) => switchWorkspace(String(data.get("workspace")))} className={className}>
      <label className="flex flex-col gap-1 text-[12px] text-chrome-muted">
        Cuenta
        <select
          name="workspace"
          defaultValue={current}
          onChange={() => form.current?.requestSubmit()}
          className="w-full rounded border border-chrome-border bg-chrome-raised px-2 py-1.5 text-[13px] text-white outline-none"
        >
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
