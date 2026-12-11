import type { Sheet } from "./cells";
import { decodeText, parseCsv } from "./csv";

/** Shown to the person as is. */
export class ImportFileError extends Error {}

export const MAX_FILE_MB = 5;

/** Reads a CSV or XLSX in the browser: the file itself is never uploaded. */
export async function readSheets(file: File): Promise<Sheet[]> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ImportFileError(`El archivo ocupa más de ${MAX_FILE_MB} MB.`);
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "xls") {
    throw new ImportFileError("Es un Excel antiguo (.xls). Ábrelo, guárdalo como .xlsx y vuelve a elegirlo.");
  }
  if (extension === "xlsx") {
    try {
      // Loaded only when needed: most visits to this page do not import anything.
      const { default: readXlsxFile } = await import("read-excel-file/browser");
      return (await readXlsxFile(file)).map(({ sheet, data }) => ({ name: sheet, rows: data as Sheet["rows"] }));
    } catch {
      throw new ImportFileError("No hemos podido leer el Excel. Comprueba que se abre bien y que no tiene contraseña.");
    }
  }
  if (extension === "csv" || extension === "tsv" || extension === "txt") {
    return [{ name: file.name.replace(/\.\w+$/, ""), rows: parseCsv(decodeText(await file.arrayBuffer())) }];
  }
  throw new ImportFileError("Elige un archivo .xlsx o .csv.");
}
