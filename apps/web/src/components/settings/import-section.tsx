import { getImportContext } from "@/lib/import/context";
import { ImportWizard } from "./import/import-wizard";

/** Brings invoices, quotes, expenses and clients from a spreadsheet, after reviewing them. */
export async function ImportSection({ demo }: { demo: boolean }) {
  return <ImportWizard {...await getImportContext()} demo={demo} />;
}
