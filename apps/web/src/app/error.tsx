"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { MessagePage } from "@/components/ui/message-page";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <MessagePage
      title="Algo ha fallado"
      hint="No hemos podido cargar esta página. Vuelve a intentarlo en unos segundos."
      actions={
        <>
          <Button onClick={reset}>Reintentar</Button>
          <ButtonLink href="/" variant="secondary">
            Ir a la portada
          </ButtonLink>
        </>
      }
    />
  );
}
