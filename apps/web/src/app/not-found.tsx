import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { MessagePage } from "@/components/ui/message-page";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <MessagePage
      title="No encontramos esta página"
      hint="Puede que la dirección esté mal escrita o que la página ya no exista."
      actions={
        <>
          <ButtonLink href="/">Ir a la portada</ButtonLink>
          <ButtonLink href="/app" variant="secondary">
            Abrir mi panel
          </ButtonLink>
        </>
      }
    />
  );
}
