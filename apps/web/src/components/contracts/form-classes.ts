/** Shared form styles for contract dialogs and the workspace editor (matches client-form-dialog). */
export const FIELD =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
export const FIELD_ERROR = "border-danger focus:border-danger";
export const LABEL = "flex flex-col gap-1.5 text-[13px] font-medium text-ink";

export const CONTRACT_TEXT_HELP =
  "Escribe entre llaves dobles lo que cambia en cada contrato, por ejemplo {{precio}}. Estos campos se rellenan solos: {{cliente}}, {{NIF del cliente}}, {{dirección del cliente}}, {{mi nombre}}, {{mi NIF}}, {{mi dirección}}, {{lugar}} y {{fecha}}. Deja una línea en blanco entre párrafos y escribe **así** para poner negrita.";
