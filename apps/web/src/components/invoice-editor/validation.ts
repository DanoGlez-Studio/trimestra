import { type InvoiceLine, parseEUR } from "@trimestra/core";

export interface DraftLine {
  id: string;
  description: string;
  quantityInput: string;
  unitPriceInput: string;
}

export interface InvoiceFormValues {
  clientId: string;
  number: string;
  date: string;
  dueDate: string;
  lines: readonly DraftLine[];
}

export interface LineErrors {
  description?: string;
  quantity?: string;
  unitPrice?: string;
}

export interface InvoiceValidationErrors {
  clientId?: string;
  number?: string;
  date?: string;
  dueDate?: string;
  linesEmpty?: string;
  lineErrors: Record<string, LineErrors>;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Checks whether a string is a valid YYYY-MM-DD calendar date. */
export function isValidIsoDate(value: string): boolean {
  return ISO_DATE_RE.test(value);
}

/** Parses a quantity string (allowing comma or dot decimals). Returns null if empty or invalid. */
export function parseQuantity(input: string): number | null {
  const cleaned = input.trim().replace(",", ".");
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Converts editable draft lines into numeric InvoiceLine items for live total calculation. */
export function toInvoiceLines(lines: readonly DraftLine[]): InvoiceLine[] {
  return lines.map((line) => {
    const qty = parseQuantity(line.quantityInput);
    const price = parseEUR(line.unitPriceInput);
    return {
      description: line.description.trim(),
      quantity: qty !== null && qty > 0 ? qty : 0,
      unitPrice: price !== null && price >= 0 ? price : 0,
    };
  });
}

/** Validates invoice form fields and returns inline Spanish messages keyed by field and line id. */
export function validateInvoiceForm(values: InvoiceFormValues): InvoiceValidationErrors {
  const errors: InvoiceValidationErrors = { lineErrors: {} };

  if (!values.clientId.trim()) {
    errors.clientId = "Selecciona un cliente.";
  }

  if (!values.number.trim()) {
    errors.number = "El número de factura es obligatorio.";
  }

  if (!isValidIsoDate(values.date)) {
    errors.date = "La fecha de emisión es obligatoria.";
  }

  if (values.dueDate && !isValidIsoDate(values.dueDate)) {
    errors.dueDate = "La fecha de vencimiento no es válida.";
  } else if (
    values.dueDate &&
    isValidIsoDate(values.date) &&
    isValidIsoDate(values.dueDate) &&
    values.dueDate < values.date
  ) {
    errors.dueDate = "El vencimiento no puede ser anterior a la fecha de emisión.";
  }

  if (values.lines.length === 0) {
    errors.linesEmpty = "Añade al menos una línea a la factura.";
  }

  for (const line of values.lines) {
    const lineError: LineErrors = {};

    if (!line.description.trim()) {
      lineError.description = "La descripción es obligatoria.";
    }

    const qty = parseQuantity(line.quantityInput);
    if (qty === null || qty <= 0) {
      lineError.quantity = "Mayor que 0.";
    }

    if (!line.unitPriceInput.trim()) {
      lineError.unitPrice = "Introduce un precio.";
    } else {
      const price = parseEUR(line.unitPriceInput);
      if (price === null) {
        lineError.unitPrice = "Formato no válido (ej. 450,00).";
      } else if (price < 0) {
        lineError.unitPrice = "No puede ser negativo.";
      }
    }

    if (lineError.description || lineError.quantity || lineError.unitPrice) {
      errors.lineErrors[line.id] = lineError;
    }
  }

  return errors;
}

/** Counts total validation errors across top-level fields and invoice lines. */
export function countValidationErrors(errors: InvoiceValidationErrors): number {
  let count = 0;
  if (errors.clientId) count += 1;
  if (errors.number) count += 1;
  if (errors.date) count += 1;
  if (errors.dueDate) count += 1;
  if (errors.linesEmpty) count += 1;
  for (const lineErr of Object.values(errors.lineErrors)) {
    if (lineErr.description) count += 1;
    if (lineErr.quantity) count += 1;
    if (lineErr.unitPrice) count += 1;
  }
  return count;
}
