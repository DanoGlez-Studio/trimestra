import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/states";
import { ButtonLink } from "@/components/ui/button";

export const metadata = { title: "Próximamente" };

/** Sections that are not built yet show a friendly placeholder instead of a 404. */
export default function ComingSoonPage() {
  return (
    <>
      <PageHeader title="Próximamente" />
      <main className="p-7">
        <EmptyState
          title="Esta sección todavía está en construcción"
          hint="Estamos pasando el diseño a la aplicación pantalla a pantalla."
          actions={<ButtonLink href="/app">Volver al inicio</ButtonLink>}
        />
      </main>
    </>
  );
}
