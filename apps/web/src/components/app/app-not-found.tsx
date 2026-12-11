import { PageHeader } from "@/components/app/page-header";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

/** Unknown addresses and deleted records keep the menu, so people can carry on. */
export function AppNotFound() {
  return (
    <>
      <PageHeader title="Página no encontrada" shortTitle="No encontrada" />
      <main className="px-7 py-6 max-sm:px-4">
        <EmptyState
          title="No encontramos esta página"
          hint="Puede que la dirección esté mal escrita o que lo que buscas ya no exista."
          actions={<ButtonLink href="/app">Volver al inicio</ButtonLink>}
        />
      </main>
    </>
  );
}
