/**
 * Fictitious demo dataset (names, NIFs and addresses are invented).
 * It is used by the demo edition and while there is no database yet.
 */
import type { Client, Expense, Invoice, Profile, Quote } from "./types";

export const DEMO_TODAY = "2026-12-22";

export const demoProfile: Profile = {
  name: "Alex Rivero Santana",
  initials: "AR",
  nif: "12345678Z",
  address: "Calle Ejemplo 12, 38001 Santa Cruz de Tenerife",
  email: "alex@ejemplo.com",
  phone: "600 000 000",
  region: "canarias",
};

export const demoClients: Client[] = [
  { id: "c1", name: "Panadería Las Mercedes S.L.", kind: "company", nif: "B00000001", email: "admin@lasmercedes.example", address: "Camino de las Mercedes 4, La Laguna" },
  { id: "c2", name: "Clínica Dental Anaga S.L.P.", kind: "company", nif: "B00000002", email: "gestion@anaga.example", address: "Av. Anaga 30, Santa Cruz de Tenerife" },
  { id: "c3", name: "Eventos Teno S.L.", kind: "company", nif: "B00000003", email: "hola@teno.example", address: "Calle Teno 8, Buenavista del Norte" },
  { id: "c4", name: "Lucía Hernández Pérez", kind: "individual", nif: "00000004T", email: "lucia@correo.example", address: "Calle La Palma 3, Puerto de la Cruz" },
  { id: "c5", name: "Cooperativa Agrícola del Valle", kind: "company", nif: "F00000005", email: "coop@valle.example", address: "Ctra. del Valle km 2, La Orotava" },
];

const line = (description: string, euros: number, quantity = 1) => ({
  description,
  quantity,
  unitPrice: Math.round(euros * 100),
});

const pay = (id: string, date: string, euros: number, method = "Transferencia") => ({
  id,
  date,
  amount: Math.round(euros * 100),
  method,
});

export const demoInvoices: Invoice[] = [
  { id: "i1", number: "0001-26", clientId: "c1", date: "2026-01-15", dueDate: "2026-02-14", status: "issued", lines: [line("Mantenimiento web · enero", 1140.97)], taxRateId: "igic-7", irpfPercent: 0, paymentMethod: "Transferencia", payments: [pay("p1", "2026-02-02", 1220.84)] },
  { id: "i2", number: "0002-26", clientId: "c2", date: "2026-02-10", dueDate: "2026-03-12", status: "issued", lines: [line("Rediseño de la web", 1800), line("Fotografía de producto", 250, 2)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p2", "2026-03-01", 2116)] },
  { id: "i3", number: "0003-26", clientId: "c3", date: "2026-03-20", dueDate: "2026-04-19", status: "issued", lines: [line("Tienda online · primera fase", 2600)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p3", "2026-04-10", 2392)] },
  { id: "i4", number: "0004-26", clientId: "c1", date: "2026-04-15", dueDate: "2026-05-15", status: "issued", lines: [line("Mantenimiento web · abril", 1140.97)], taxRateId: "igic-7", irpfPercent: 0, paymentMethod: "Transferencia", payments: [pay("p4", "2026-05-03", 1220.84)] },
  { id: "i5", number: "0005-26", clientId: "c5", date: "2026-06-05", dueDate: "2026-07-05", status: "issued", lines: [line("App de pedidos · desarrollo", 3300)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p5", "2026-06-30", 3036)] },
  { id: "i6", number: "0006-26", clientId: "c4", date: "2026-07-18", dueDate: "2026-08-17", status: "issued", lines: [line("Web personal", 950.75)], taxRateId: "igic-exento-franquicia", irpfPercent: 0, paymentMethod: "PayPal", payments: [pay("p6", "2026-07-20", 950.75, "PayPal")] },
  { id: "i7", number: "0007-26", clientId: "c3", date: "2026-09-12", dueDate: "2026-10-12", status: "issued", lines: [line("Tienda online · segunda fase", 3650)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p7", "2026-10-05", 3358)] },
  { id: "i8", number: "0008-26", clientId: "c2", date: "2026-10-08", dueDate: "2026-11-07", status: "issued", lines: [line("Campaña de citas online", 4120)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p8", "2026-11-02", 3790.4)] },
  { id: "i9", number: "0009-26", clientId: "c2", date: "2026-11-04", dueDate: "2026-12-04", status: "issued", lines: [line("Soporte y mejoras · noviembre", 860)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [] },
  { id: "i10", number: "0010-26", clientId: "c3", date: "2026-11-20", dueDate: "2027-01-19", status: "issued", lines: [line("Sistema de reservas", 2680)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [pay("p10", "2026-12-01", 1866.4)] },
  { id: "i11", number: "0011-26", clientId: "c1", date: "2026-12-01", dueDate: "2026-12-31", status: "issued", lines: [line("Mantenimiento web · diciembre", 1140.97)], taxRateId: "igic-7", irpfPercent: 0, paymentMethod: "Transferencia", payments: [] },
  { id: "i12", number: "0012-26", clientId: "c4", date: "2026-12-10", dueDate: "2027-01-09", status: "issued", lines: [line("Tienda online pequeña", 860)], taxRateId: "igic-exento-franquicia", irpfPercent: 0, paymentMethod: "Bizum", payments: [] },
  { id: "i13", number: "0013-26", clientId: "c5", date: "2026-12-18", dueDate: null, status: "draft", lines: [line("App de pedidos · mantenimiento anual", 1200)], taxRateId: "igic-7", irpfPercent: 15, paymentMethod: "Transferencia", payments: [] },
];

export const demoQuotes: Quote[] = [
  { id: "q1", number: "P-0007-26", clientId: "c5", date: "2026-11-28", validUntil: "2026-12-28", status: "sent", lines: [line("App de pedidos · versión 2", 4200)], taxRateId: "igic-7", irpfPercent: 15 },
  { id: "q2", number: "P-0006-26", clientId: "c4", date: "2026-11-10", validUntil: "2026-12-10", status: "accepted", lines: [line("Tienda online pequeña", 860)], taxRateId: "igic-exento-franquicia", irpfPercent: 0 },
  { id: "q3", number: "P-0005-26", clientId: "c1", date: "2026-10-02", validUntil: "2026-11-01", status: "expired", lines: [line("Carta digital con QR", 390)], taxRateId: "igic-7", irpfPercent: 0 },
];

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

function monthly(supplier: string, category: string, day: string, euros: number, taxPercent: number, from = 0): Expense[] {
  return MONTHS.slice(from).map((m) => ({
    id: `${supplier.toLowerCase().replace(/\W+/g, "-")}-${m}`,
    date: `2026-${m}-${day}`,
    supplier,
    category,
    base: Math.round(euros * 100),
    tax: Math.round(euros * taxPercent),
    deductible: true,
    recurring: "monthly" as const,
    missingReceipt: supplier === "Hetzner" && m === "12" ? true : undefined,
  }));
}

export const demoExpenses: Expense[] = [
  ...monthly("iCloud", "Software y suscripciones", "03", 2.99, 0),
  ...monthly("Hetzner", "Servidores y dominios", "05", 7.58, 0),
  ...monthly("Cursor", "Software y suscripciones", "12", 53.66, 0, 4),
  ...monthly("Cuota de autónomo (RETA)", "Seguridad Social", "28", 80, 0),
  ...monthly("Gestoría Atlántico", "Asesoría", "10", 70, 7),
  { id: "e-binter-03", date: "2026-03-14", supplier: "Binter", category: "Viajes", base: 7363, tax: 0, deductible: true },
  { id: "e-amazon-03", date: "2026-03-22", supplier: "Amazon", category: "Material de oficina", base: 4039, tax: 0, deductible: true },
  { id: "e-pcc-06", date: "2026-06-11", supplier: "PcComponentes", category: "Equipos informáticos", base: 54950, tax: 3847, deductible: true },
  { id: "e-cloudflare-02", date: "2026-02-08", supplier: "Cloudflare", category: "Servidores y dominios", base: 4272, tax: 0, deductible: true },
  { id: "e-comida-04", date: "2026-04-17", supplier: "Restaurante El Puerto", category: "Comidas", base: 4100, tax: 287, deductible: false },
  { id: "e-ovh-09", date: "2026-09-07", supplier: "OVHcloud", category: "Servidores y dominios", base: 1999, tax: 0, deductible: true },
  { id: "e-discord-05", date: "2026-05-02", supplier: "Discord", category: "Software y suscripciones", base: 9899, tax: 0, deductible: true },
];

export interface DemoContract {
  id: string;
  clientId: string;
  /** Built-in template (`lib/contracts/templates`), without its prefix. */
  template: "servicios" | "mantenimiento" | "confidencialidad";
  status: "draft" | "sent" | "signed";
  date: string;
  /** What the freelancer typed, by field name. The rest fills itself. */
  fields: Record<string, string>;
}

export const demoContracts: DemoContract[] = [
  {
    id: "ct1",
    clientId: "c1",
    template: "servicios",
    status: "sent",
    date: "2026-12-18",
    fields: {
      "objeto del contrato": "el desarrollo de un sistema de pedidos online y su puesta en marcha",
      entregables: "la aplicación web de pedidos, el panel de gestión y una formación inicial",
      "fecha de inicio": "7 de enero de 2027",
      "fecha de entrega": "26 de febrero de 2027",
      precio: "2.400,00 €",
      "forma de pago": "dos plazos del 50 %, al empezar y a la entrega",
    },
  },
  {
    id: "ct2",
    clientId: "c2",
    template: "mantenimiento",
    status: "signed",
    date: "2026-11-19",
    fields: {
      "qué se mantiene": "la web de la clínica y su sistema de citas",
      "servicios incluidos": "actualizaciones, copias de seguridad, pequeños cambios de contenido y resolución de incidencias",
      "horas incluidas al mes": "4",
      "tiempo de respuesta": "24 horas",
      "cuota mensual": "120,00 €",
      "forma de pago": "transferencia en los primeros cinco días de cada mes",
      "fecha de inicio": "1 de diciembre de 2026",
      "días de preaviso": "30",
    },
  },
  {
    id: "ct3",
    clientId: "c4",
    template: "confidencialidad",
    status: "draft",
    date: "2026-12-21",
    fields: {
      finalidad: "valorar el diseño y desarrollo de una web personal",
    },
  },
];
