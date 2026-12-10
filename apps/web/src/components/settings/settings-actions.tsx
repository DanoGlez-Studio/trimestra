import Link from "next/link";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { buttonClass } from "@/components/ui/button";

const SAVE_TITLE = "Los cambios no se guardarán";
const SAVE_MESSAGE =
  "En la demo no se persisten ajustes. Crea tu cuenta para guardar datos fiscales, plantillas y preferencias.";

/** Cancel + save footer shared by editable settings sections. */
export function SettingsActions({ demo }: { demo: boolean }) {
  return (
    <div className="flex justify-end gap-2.5 border-t border-border pt-4">
      <Link href="/app/ajustes" className={buttonClass("secondary")}>
        Cancelar
      </Link>
      <DemoGuardButton demo={demo} variant="primary" title={SAVE_TITLE} message={SAVE_MESSAGE}>
        Guardar cambios
      </DemoGuardButton>
    </div>
  );
}
