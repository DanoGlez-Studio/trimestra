import { Card } from "@/components/ui/card";

const DOCUMENTS = [
  "Resolución de alta en RETA.pdf",
  "Concesión tarifa plana.pdf",
  "Certificado de estar al corriente.pdf",
] as const;

/** Static demo documents linked to Social Security. */
export function SocialSecurityDocuments() {
  return (
    <Card className="flex flex-col gap-2.5 p-[18px]">
      <h2 className="m-0 text-base font-semibold">Documentos de la Seguridad Social</h2>
      <div className="flex flex-wrap gap-2.5 text-sm">
        {DOCUMENTS.map((name) => (
          <span key={name} className="rounded border border-border-strong px-3 py-2.5">
            {name}
          </span>
        ))}
      </div>
    </Card>
  );
}
