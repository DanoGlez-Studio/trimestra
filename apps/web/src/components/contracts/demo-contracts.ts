/** Demo contracts for the Contratos screen (no database yet). */

export type ContractStatus = "draft" | "sent" | "signed";

export interface DemoContract {
  id: string;
  /** Existing client id from getClients (c1…c5). */
  clientId: string;
  /** Short template / type label shown in the list. */
  template: string;
  status: ContractStatus;
  /** ISO date when the contract was created or last sent. */
  date: string;
  /** Object of the agreement, shown as a filled field. */
  object: string;
  /** Deliverables summary. */
  deliverables: string;
  /** Payment terms summary. */
  payment: string;
}

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  draft: "Borrador",
  sent: "Enviado",
  signed: "Firmado",
};

export const CONTRACT_TEMPLATES = [
  "Prestación de servicios freelance",
  "Mantenimiento web mensual",
  "Acuerdo de confidencialidad",
] as const;

/** 3 fictitious contracts linked to demo clients. */
export const DEMO_CONTRACTS: DemoContract[] = [
  {
    id: "ct1",
    clientId: "c1",
    template: "Prestación de servicios",
    status: "sent",
    date: "2026-12-22",
    object: "el desarrollo de un sistema de pedidos online y su puesta en marcha",
    deliverables: "aplicación web de pedidos, panel de gestión y formación inicial",
    payment: "dos plazos del 50 % (inicio y entrega)",
  },
  {
    id: "ct2",
    clientId: "c3",
    template: "Prestación de servicios",
    status: "signed",
    date: "2026-11-19",
    object: "el diseño y desarrollo de un sistema de reservas para eventos",
    deliverables: "web de reservas, integración de pagos y documentación de uso",
    payment: "pago único a 30 días de la firma",
  },
  {
    id: "ct3",
    clientId: "c4",
    template: "Confidencialidad",
    status: "draft",
    date: "2026-12-18",
    object: "la prestación de servicios de diseño y desarrollo web personal",
    deliverables: "sitio web personal y materiales gráficos asociados",
    payment: "pago único a la aceptación del trabajo",
  },
];
