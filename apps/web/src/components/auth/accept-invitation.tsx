"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/lib/actions/members";

export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await acceptInvitation(token);
    if (result.ok) router.push("/app");
    else {
      setError(result.error);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button className="self-start" onClick={accept} disabled={pending}>
        {pending ? "Aceptando…" : "Aceptar la invitación"}
      </Button>
      {error ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
