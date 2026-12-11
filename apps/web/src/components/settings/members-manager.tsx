"use client";

import { formatDate } from "@trimestra/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { changeMemberRole, inviteMember, leaveWorkspace, removeMember, revokeInvitation } from "@/lib/actions/members";
import type { InvitationView, MemberView } from "@/lib/data/members";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/members/invitations";
import { Field, TextInput, TextSelect } from "./field";

type Role = "editor" | "viewer";

export function MembersManager({
  members,
  invitations,
  isOwner,
  currentUserId,
  workspaceId,
  available,
  seats,
}: {
  members: MemberView[];
  invitations: InvitationView[];
  isOwner: boolean;
  currentUserId: string | null;
  workspaceId: string;
  available: boolean;
  seats: number;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<{ ok: boolean; error?: string }>, done?: string) {
    if (pending) return;
    setPending(key);
    setError(null);
    setNotice(null);
    const result = await action();
    setPending(null);
    if (!result.ok) {
      setError(result.error ?? "No se ha podido guardar.");
      return;
    }
    if (done) setNotice(done);
    router.refresh();
  }

  const used = members.length + invitations.length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-xl font-semibold text-ink">Usuarios y permisos</h2>
        <p className="m-0 text-sm text-muted">
          Da acceso a tu gestoría o a quien te ayude. Cada persona entra con su propia cuenta y puedes quitarle el acceso cuando quieras.
        </p>
      </div>

      <ul className="m-0 flex list-none flex-col divide-y divide-border rounded border border-border p-0">
        {members.map((member) => (
          <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span className="flex min-w-0 flex-col">
              <strong className="truncate text-sm text-ink">
                {member.name}
                {member.userId === currentUserId ? " (tú)" : ""}
              </strong>
              <span className="truncate text-[13px] text-muted">{member.email}</span>
            </span>
            {isOwner && member.role !== "owner" ? (
              <span className="flex items-center gap-2">
                <TextSelect
                  aria-label={`Permiso de ${member.name}`}
                  value={member.role}
                  disabled={pending !== null}
                  onChange={(event) => run(member.userId, () => changeMemberRole(member.userId, event.target.value as Role))}
                >
                  <option value="viewer">{ROLE_LABEL.viewer}</option>
                  <option value="editor">{ROLE_LABEL.editor}</option>
                </TextSelect>
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => {
                    if (window.confirm(`¿Quitar el acceso a ${member.name}?`)) void run(member.userId, () => removeMember(member.userId));
                  }}
                  className="cursor-pointer border-0 bg-transparent p-1.5 text-[13px] font-medium text-danger"
                >
                  Quitar
                </button>
              </span>
            ) : (
              <span className="text-[13px] text-muted">{ROLE_LABEL[member.role]}</span>
            )}
          </li>
        ))}
        {invitations.map((invitation) => (
          <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <span className="flex min-w-0 flex-col">
              <strong className="truncate text-sm text-ink">{invitation.email}</strong>
              <span className="text-[13px] text-muted">
                Invitación pendiente · {ROLE_LABEL[invitation.role]} · caduca el {formatDate(invitation.expiresAt.slice(0, 10))}
              </span>
            </span>
            {isOwner ? (
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => run(invitation.id, () => revokeInvitation(invitation.id))}
                className="cursor-pointer border-0 bg-transparent p-1.5 text-[13px] font-medium text-danger"
              >
                Anular
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {isOwner ? (
        available ? (
          <form
            className="flex flex-col gap-3 rounded border border-border p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run("invite", () => inviteMember({ email, role }), `Hemos enviado la invitación a ${email}.`).then(() => setEmail(""));
            }}
          >
            <h3 className="m-0 text-base font-semibold text-ink">
              Invitar a alguien{" "}
              <span className="text-sm font-normal text-muted">
                ({used} de {seats} personas)
              </span>
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field label="Email">
                <TextInput type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="gestoria@ejemplo.es" />
              </Field>
              <Field label="Permiso">
                <TextSelect value={role} onChange={(event) => setRole(event.target.value as Role)}>
                  <option value="viewer">{ROLE_LABEL.viewer}</option>
                  <option value="editor">{ROLE_LABEL.editor}</option>
                </TextSelect>
              </Field>
            </div>
            <p className="m-0 text-[13px] text-muted">{ROLE_DESCRIPTION[role]}</p>
            <Button type="submit" className="self-start" disabled={pending !== null || used >= seats}>
              {pending === "invite" ? "Enviando…" : "Enviar invitación"}
            </Button>
          </form>
        ) : (
          <p className="m-0 text-sm text-muted">Invitar a otras personas está en el plan Pro.</p>
        )
      ) : (
        <form action={leaveWorkspace.bind(null, workspaceId)}>
          <Button type="submit" variant="secondary">
            Dejar de tener acceso a esta cuenta
          </Button>
        </form>
      )}

      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="m-0 text-sm text-success">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
