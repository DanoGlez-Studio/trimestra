import { DemoGuardButton } from "@/components/app/demo-guard";

export function DocumentUploadZone({ demo }: { demo: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded border border-dashed border-border-strong bg-surface-muted/60 px-6 py-7 text-center">
      <svg
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="text-muted"
        aria-hidden="true"
      >
        <path d="M12 16V7" />
        <path d="M8.5 10.5 12 7l3.5 3.5" />
        <path d="M4 16.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5" />
      </svg>
      <div className="flex flex-col gap-1">
        <strong className="text-sm text-ink">Arrastra archivos aquí</strong>
        <span className="text-sm text-muted">PDF, JPG o PNG de facturas, tickets y justificantes.</span>
      </div>
      <DemoGuardButton
        demo={demo}
        title="Los archivos no se subirán"
        message="En la demo no se guardan documentos. Crea tu cuenta para subir PDFs y tickets a tu archivo."
      >
        Subir archivos
      </DemoGuardButton>
    </div>
  );
}
