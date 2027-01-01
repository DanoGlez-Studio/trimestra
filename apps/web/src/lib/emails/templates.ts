import { formatDate, formatEUR, type Cents } from "@trimestra/core";
import { renderHtml, renderText, type EmailContent } from "./layout";

/**
 * Every email Trimestra can send, from the "Correos" artboards in the design.
 *
 * Only the account emails (sign-in, verification, password) and `invoiceEmail`
 * are sent today. The others are ready
 * for the features that will trigger them (client portal, reminders, billing).
 */
export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  /** Display name of the sender; the address is always the configured one. */
  fromName?: string;
}

/** The freelancer an email to a client is sent for. */
export interface Sender {
  name: string;
  nif: string;
  address: string;
  email: string;
  phone: string;
  initials?: string;
  /** `#rrggbb`; the portal's colour when missing. */
  accent?: string;
  iban?: string;
}

interface DocumentRef {
  number: string;
  total: Cents;
  pdf: { name: string; bytes: number };
}

type Body = Omit<EmailContent, "from" | "footer">;

function toClient(sender: Sender, subject: string, body: Body): RenderedEmail {
  const content: EmailContent = {
    ...body,
    from: {
      kind: "client",
      name: sender.name,
      initials: sender.initials,
      phone: sender.phone || undefined,
      canReply: Boolean(sender.email),
      accent: sender.accent,
    },
    footer: [
      `Enviado con Trimestra en nombre de ${sender.name}${sender.nif ? ` · NIF ${sender.nif}` : ""}`,
      `${sender.address ? `${sender.address} · ` : ""}Recibes este correo porque eres cliente de ${sender.name}.`,
    ],
  };
  return { subject, html: renderHtml(content), text: renderText(content), fromName: sender.name };
}

function toAccount(subject: string, body: Body, reason = "Es un aviso de tu cuenta."): RenderedEmail {
  const content: EmailContent = {
    ...body,
    from: { kind: "trimestra" },
    footer: ["Trimestra · un proyecto de DanoGlez Studio · Tenerife", reason],
  };
  return { subject, html: renderHtml(content), text: renderText(content) };
}

const transferNote = (sender: Sender, number: string) =>
  sender.iban ? `Datos para transferencia: ${sender.iban} · Titular: ${sender.name} · Concepto: ${number}` : undefined;

// --- To the client, on behalf of the freelancer ---

export function invoiceEmail(
  sender: Sender,
  p: DocumentRef & {
    clientName: string;
    date: string;
    dueDate: string | null;
    paymentMethod?: string;
    /** Without it the invoice goes without a button, with the transfer details if there are any. */
    payUrl?: string;
    /** The client's portal, where they can see this and their other documents. Ignored with `payUrl`. */
    portalUrl?: string;
  },
): RenderedEmail {
  const transfer = p.payUrl ? undefined : transferNote(sender, p.number);
  const due = p.dueDate ? `Vence el ${formatDate(p.dueDate)}. ` : "";
  return toClient(sender, `Factura ${p.number} · ${formatEUR(p.total)}`, {
    preheader: p.payUrl ? `${due}Puedes pagarla online en un minuto.` : `Te la adjunto en PDF. ${due}`.trim(),
    title: `Te envío la factura ${p.number}`,
    paragraphs: [
      `Hola, ${p.clientName}:`,
      p.payUrl
        ? "Aquí tienes la factura. La tienes adjunta en PDF y también en tu portal, donde puedes pagarla con tarjeta o por transferencia."
        : `Te adjunto la factura en PDF.${p.portalUrl ? " También la tienes en tu portal, junto con el resto de tus facturas y presupuestos." : ""}${sender.email ? " Si necesitas algún dato distinto en ella, respóndeme a este correo." : ""}`,
    ],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Fecha", value: formatDate(p.date) },
      ...(p.dueDate ? [{ label: "Vencimiento", value: formatDate(p.dueDate) }] : []),
      ...(p.paymentMethod ? [{ label: "Forma de pago", value: p.paymentMethod }] : []),
    ],
    total: { label: "Total", value: formatEUR(p.total) },
    action: p.payUrl
      ? { label: "Ver y pagar la factura", url: p.payUrl }
      : p.portalUrl
        ? { label: "Ver mis documentos", url: p.portalUrl }
        : undefined,
    file: p.pdf,
    note: transfer ? { text: transfer, tone: "accent" } : undefined,
  });
}

export function invoiceReminderEmail(
  sender: Sender,
  p: Omit<DocumentRef, "total"> & { clientName: string; dueDate: string; daysLeft: number; due: Cents; payUrl: string },
): RenderedEmail {
  return toClient(sender, `Recordatorio: la factura ${p.number} vence el ${formatDate(p.dueDate).slice(0, 5)}`, {
    preheader: "Te escribo solo por si se había quedado traspapelada.",
    icon: "clock",
    title: `Tu factura vence ${p.daysLeft <= 0 ? "hoy" : p.daysLeft === 1 ? "mañana" : `en ${p.daysLeft} días`}`,
    paragraphs: [
      `Hola, ${p.clientName}:`,
      "Te escribo solo por si se había quedado traspapelada. Si ya la has pagado, no hace falta que hagas nada: puede que el pago aún no se haya reflejado.",
    ],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Vence", value: formatDate(p.dueDate) },
    ],
    total: { label: "Pendiente", value: formatEUR(p.due) },
    action: { label: "Ver la factura", url: p.payUrl },
    file: p.pdf,
  });
}

export function invoiceOverdueEmail(
  sender: Sender,
  p: { number: string; clientName: string; dueDate: string; daysLate: number; due: Cents; payUrl: string },
): RenderedEmail {
  const days = `${p.daysLate} ${p.daysLate === 1 ? "día" : "días"}`;
  const transfer = transferNote(sender, p.number);
  return toClient(sender, `La factura ${p.number} está pendiente desde el ${formatDate(p.dueDate).slice(0, 5)}`, {
    preheader: `Lleva ${days} vencida. Aquí tienes cómo pagarla.`,
    icon: "bad",
    title: `Seguimos esperando el pago de la factura ${p.number}`,
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `La factura ${p.number} venció el ${formatDate(p.dueDate)} y todavía no me consta el pago. Si hay algún problema con ella o necesitas pagarla en plazos, respóndeme a este correo y lo hablamos.`,
    ],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Venció", value: formatDate(p.dueDate), tone: "bad" },
      { label: "Días de retraso", value: String(p.daysLate), tone: "bad" },
    ],
    total: { label: "Pendiente", value: formatEUR(p.due) },
    action: { label: "Ver la factura", url: p.payUrl },
    note: transfer ? { text: transfer, tone: "bad" } : undefined,
  });
}

export function paymentReceivedEmail(
  sender: Sender,
  p: { number: string; clientName: string; amount: Cents; date: string; method: string; portalUrl: string; pdf: DocumentRef["pdf"] },
): RenderedEmail {
  return toClient(sender, "Pago recibido · gracias", {
    preheader: `He recibido ${formatEUR(p.amount)} por la factura ${p.number}.`,
    icon: "ok",
    title: "¡Gracias! He recibido tu pago",
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `Te confirmo el pago de la factura ${p.number}. Te adjunto el recibo por si lo necesitas para tu contabilidad.`,
    ],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Fecha de pago", value: formatDate(p.date) },
      { label: "Forma de pago", value: p.method },
      { label: "Estado", value: "Pagada", tone: "ok" },
    ],
    total: { label: "Pagado", value: formatEUR(p.amount) },
    action: { label: "Ver mis documentos", url: p.portalUrl },
    file: p.pdf,
  });
}

export function partialPaymentEmail(
  sender: Sender,
  p: {
    number: string;
    clientName: string;
    amount: Cents;
    total: Cents;
    due: Cents;
    dueDate: string | null;
    payUrl?: string;
    pdf: DocumentRef["pdf"];
  },
): RenderedEmail {
  return toClient(sender, `He recibido ${formatEUR(p.amount)} de la factura ${p.number}`, {
    preheader: `Quedan ${formatEUR(p.due)} pendientes. Te adjunto el recibo.`,
    icon: "ok",
    title: "Gracias, he recibido una parte del pago",
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `Te confirmo el pago de una parte de la factura ${p.number}. Te adjunto el recibo de este pago.`,
    ],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Total de la factura", value: formatEUR(p.total) },
      { label: "Pagado ahora", value: formatEUR(p.amount), tone: "ok" },
      ...(p.dueDate ? [{ label: "Vencimiento", value: formatDate(p.dueDate) }] : []),
    ],
    total: { label: "Pendiente", value: formatEUR(p.due) },
    action: p.payUrl ? { label: "Pagar lo pendiente", url: p.payUrl } : undefined,
    file: p.pdf,
  });
}

export function invoiceVoidedEmail(
  sender: Sender,
  p: {
    number: string;
    clientName: string;
    reason?: string;
    replacement?: DocumentRef & { url?: string };
  },
): RenderedEmail {
  const { replacement } = p;
  return toClient(sender, `Factura ${p.number} anulada${replacement ? ` · la sustituye la ${replacement.number}` : ""}`, {
    preheader: `No tienes que pagar la ${p.number}.${replacement ? " Te explico el cambio." : ""}`,
    icon: "cross",
    title: `He anulado la factura ${p.number}`,
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `He anulado la factura ${p.number} y no tienes que pagarla${replacement ? `: la sustituye la ${replacement.number}, que te adjunto` : ""}.`,
    ],
    rows: [
      { label: "Factura anulada", value: p.number, tone: "muted" },
      ...(p.reason ? [{ label: "Motivo", value: p.reason }] : []),
      ...(replacement
        ? [
            { label: "La sustituye", value: replacement.number },
            { label: "Total de la nueva", value: formatEUR(replacement.total) },
          ]
        : []),
    ],
    action: replacement?.url ? { label: "Ver la factura nueva", url: replacement.url } : undefined,
    file: replacement?.pdf,
    note: replacement
      ? {
          text: `Si ya habías pagado la ${p.number}, ese pago cuenta para la nueva: no tienes que hacer nada más.`,
          tone: "accent",
        }
      : undefined,
  });
}

export function quoteEmail(
  sender: Sender,
  p: DocumentRef & { clientName: string; concept: string; taxName: string; validUntil: string; url: string },
): RenderedEmail {
  return toClient(sender, `Presupuesto ${p.number} · ${p.concept}`, {
    preheader: `${formatEUR(p.total)} con ${p.taxName}. Puedes aceptarlo online hasta el ${formatDate(p.validUntil)}.`,
    title: "Tu presupuesto está listo",
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `Te paso el presupuesto de ${p.concept}. Puedes revisarlo, aceptarlo o dejarme un comentario desde tu portal.`,
    ],
    rows: [
      { label: "Presupuesto", value: p.number },
      { label: "Válido hasta", value: formatDate(p.validUntil) },
    ],
    total: { label: `Total (${p.taxName} incluido)`, value: formatEUR(p.total) },
    action: { label: "Revisar y aceptar", url: p.url },
    file: p.pdf,
  });
}

export function contractEmail(
  sender: Sender,
  p: { clientName: string; heading: string; date: string; pdf: { name: string; bytes: number } },
): RenderedEmail {
  return toClient(sender, `${p.heading} · para revisar y firmar`, {
    preheader: "Te lo adjunto en PDF. Si estás de acuerdo, devuélvemelo firmado.",
    title: "Te envío el contrato",
    paragraphs: [
      `Hola, ${p.clientName}:`,
      `Te adjunto el contrato para que lo revises con calma. Si estás de acuerdo, fírmalo y ${
        sender.email ? "envíamelo respondiendo a este correo" : "házmelo llegar firmado"
      }. Si quieres cambiar algo, dímelo y lo vemos.`,
    ],
    rows: [
      { label: "Documento", value: p.heading },
      { label: "Fecha", value: formatDate(p.date) },
    ],
    file: p.pdf,
  });
}

export function portalAccessEmail(sender: Sender, p: { url: string; minutes: number }): RenderedEmail {
  return toClient(sender, "Tu enlace para entrar en el portal", {
    preheader: `Caduca en ${p.minutes} minutos. Si no lo has pedido tú, ignora este correo.`,
    title: "Entra en tu portal",
    paragraphs: [
      "Hola:",
      `Usa este enlace para ver tus facturas y presupuestos de ${sender.name}. Caduca en ${p.minutes} minutos.`,
    ],
    action: { label: "Entrar en mi portal", url: p.url },
    note: { text: "Si no has pedido entrar, ignora este correo: nadie podrá acceder sin el enlace." },
  });
}

// --- To the account owner and their tax adviser ---

/** When and where a sensitive request came from, so the owner can tell whether it was them. */
export interface RequestOrigin {
  /** Already formatted: `11/12/2026 · 10:41`. */
  at: string;
  device?: string;
}

const originRows = (label: string, origin?: RequestOrigin) =>
  origin
    ? [{ label, value: origin.at }, ...(origin.device ? [{ label: "Desde", value: origin.device }] : [])]
    : [];

export function loginLinkEmail(p: { url: string; minutes: number; origin?: RequestOrigin }): RenderedEmail {
  return toAccount(
    "Tu enlace para entrar en Trimestra",
    {
      preheader: `Caduca en ${p.minutes} minutos y solo funciona una vez.`,
      title: "Entra en Trimestra",
      paragraphs: [
        "Hola:",
        `Usa este enlace para entrar en tu cuenta, sin contraseña. Caduca en ${p.minutes} minutos y solo funciona una vez.`,
      ],
      rows: originRows("Pedido\u00a0el", p.origin),
      action: { label: "Entrar en Trimestra", url: p.url },
      note: { text: "Si no has pedido entrar, ignora este correo: sin el enlace nadie puede acceder a tu cuenta." },
    },
    "Recibes este correo porque alguien ha pedido entrar con tu dirección.",
  );
}

/** Second step of the login, and the check before turning it on. */
export function loginCodeEmail(p: {
  code: string;
  minutes: number;
  origin?: RequestOrigin;
  resetUrl: string;
}): RenderedEmail {
  return toAccount(
    "Tu código de verificación de Trimestra",
    {
      preheader: `Caduca en ${p.minutes} minutos. No lo compartas con nadie.`,
      title: "Tu código de verificación",
      paragraphs: ["Hola:", `Escribe este código en Trimestra para continuar. Caduca en ${p.minutes} minutos.`],
      code: p.code,
      rows: originRows("Pedido\u00a0el", p.origin),
      note: {
        text: "Si no lo has pedido tú, es posible que alguien conozca tu contraseña. No compartas este código, porque sin él no puede entrar, y crea una contraseña nueva.",
        tone: "bad",
      },
      secondaryAction: { label: "No he sido yo: crear una contraseña nueva", url: p.resetUrl },
    },
    "Recibes este correo porque alguien ha pedido un código para tu cuenta.",
  );
}

/** Sent on sign-up, and again when someone with an unconfirmed address signs in. */
export function verifyEmailEmail(p: { url: string; hours: number }): RenderedEmail {
  return toAccount(
    "Confirma tu correo",
    {
      preheader: `Un clic y tu cuenta queda lista. El enlace caduca en ${p.hours} horas.`,
      title: "Confirma tu correo",
      paragraphs: [
        "Hola:",
        `Confirma que esta dirección es tuya para entrar en tu cuenta de Trimestra. El enlace caduca en ${p.hours} horas.`,
      ],
      action: { label: "Confirmar mi correo", url: p.url },
      note: { text: "Si no has creado una cuenta en Trimestra, ignora este correo." },
    },
    "Recibes este correo porque alguien ha usado esta dirección en Trimestra.",
  );
}

/** Someone signed up with an address that already has an account: only its owner is told. */
export function existingAccountEmail(p: { loginUrl: string; resetUrl: string }): RenderedEmail {
  return toAccount(
    "Ya tienes una cuenta en Trimestra",
    {
      preheader: "Puedes entrar con ella; no hace falta crear otra.",
      title: "Ya tienes una cuenta",
      paragraphs: [
        "Hola:",
        "Alguien ha intentado crear una cuenta con esta dirección, pero ya tienes una. No hemos cambiado nada.",
      ],
      action: { label: "Entrar en Trimestra", url: p.loginUrl },
      secondaryAction: { label: "He olvidado mi contraseña", url: p.resetUrl },
      note: { text: "Si no has sido tú, ignora este correo: tu cuenta sigue igual." },
    },
    "Recibes este correo porque alguien ha usado esta dirección en Trimestra.",
  );
}

export function passwordResetEmail(p: { url: string; loginUrl: string; hours: number }): RenderedEmail {
  const hours = `${p.hours} ${p.hours === 1 ? "hora" : "horas"}`;
  return toAccount(
    "Crea una contraseña nueva",
    {
      preheader: `El enlace caduca en ${hours}. Tu contraseña actual sigue funcionando.`,
      title: "Crea una contraseña nueva",
      paragraphs: [
        "Hola:",
        `Hemos recibido una solicitud para cambiar la contraseña de tu cuenta. Usa este enlace para elegir una nueva. Caduca en ${hours} y solo funciona una vez.`,
      ],
      action: { label: "Crear contraseña nueva", url: p.url },
      secondaryAction: { label: "Prefiero entrar con un enlace, sin contraseña", url: p.loginUrl },
      note: {
        text: "Si no lo has pedido tú, ignora este correo. Tu contraseña actual sigue funcionando hasta que la cambies.",
      },
    },
    "Recibes este correo porque alguien ha pedido cambiar la contraseña de esta cuenta.",
  );
}

/** When the email changes, send it to the previous address. */
export function securityAlertEmail(p: { change: "password" | "email"; origin: RequestOrigin; url: string }): RenderedEmail {
  const password = p.change === "password";
  return toAccount(`Se ha cambiado ${password ? "la contraseña" : "el correo"} de tu cuenta`, {
    preheader: "Si has sido tú, no tienes que hacer nada.",
    icon: "warn",
    title: password ? "Tu contraseña se ha cambiado" : "El correo de tu cuenta se ha cambiado",
    paragraphs: [
      "Hola:",
      "Te avisamos de un cambio en la seguridad de tu cuenta. Si has sido tú, no tienes que hacer nada.",
    ],
    rows: [{ label: "Cambio", value: password ? "Contraseña" : "Correo" }, ...originRows("Fecha", p.origin)],
    action: { label: "No he sido yo: proteger mi cuenta", url: p.url, danger: true },
  });
}

export function testEmail(p: {
  fromName: string;
  fromAddress: string;
  replyTo?: string;
  sentAt: string;
  url: string;
}): RenderedEmail {
  return toAccount("Correo de prueba de Trimestra", {
    preheader: "Si lees esto, tu configuración de envío funciona.",
    icon: "ok",
    title: "Tu configuración de envío funciona",
    paragraphs: ["Has pedido este correo de prueba. Así verán tus clientes el remitente:"],
    rows: [
      { label: "Nombre del remitente", value: p.fromName },
      { label: "Se envía desde", value: p.fromAddress },
      ...(p.replyTo ? [{ label: "Las respuestas van a", value: p.replyTo }] : []),
      { label: "Enviado", value: p.sentAt },
    ],
    action: { label: "Volver a Ajustes", url: p.url },
    note: { text: "Comprueba que no ha llegado a spam y que el nombre se ve bien. Este correo solo te llega a ti." },
  });
}

export function welcomeEmail(p: { name: string; url: string }): RenderedEmail {
  return toAccount("Confirma tu correo y empieza con Trimestra", {
    preheader: "Un clic y tienes tu panel listo. Te esperan tres pasos.",
    title: `Te damos la bienvenida a Trimestra, ${p.name}`,
    paragraphs: [
      "Confirma tu correo para activar la cuenta. Después te guiamos en tres pasos: tus datos fiscales, tu región (IGIC o IVA) y tu primera factura.",
    ],
    action: { label: "Confirmar mi correo", url: p.url },
    note: {
      text: "¿Vienes de una hoja de cálculo? En Ajustes › Importar datos puedes traer tus facturas y gastos de este año.",
      tone: "brand",
    },
  });
}

export function quoteAcceptedEmail(p: {
  number: string;
  clientName: string;
  total: Cents;
  comment?: string;
  url: string;
}): RenderedEmail {
  return toAccount(`${p.clientName} ha aceptado tu presupuesto`, {
    preheader: `${p.number} · ${formatEUR(p.total)}. Ya puedes convertirlo en factura.`,
    icon: "ok",
    title: "Presupuesto aceptado",
    paragraphs: [`${p.clientName} ha aceptado el presupuesto ${p.number} desde su portal.`],
    rows: [
      { label: "Presupuesto", value: p.number },
      ...(p.comment ? [{ label: "Comentario del cliente", value: `"${p.comment}"` }] : []),
    ],
    total: { label: "Total", value: formatEUR(p.total) },
    action: { label: "Ver el presupuesto", url: p.url },
  });
}

export function quoteRejectedEmail(p: {
  number: string;
  clientName: string;
  total: Cents;
  comment?: string;
  url: string;
}): RenderedEmail {
  return toAccount(`${p.clientName} ha rechazado tu presupuesto`, {
    preheader: `${p.number} · ${formatEUR(p.total)}.${p.comment ? " Te ha dejado un comentario." : ""}`,
    icon: "cross",
    title: "Presupuesto rechazado",
    paragraphs: [`${p.clientName} ha rechazado el presupuesto ${p.number} desde su portal.`],
    rows: [
      { label: "Presupuesto", value: p.number },
      ...(p.comment ? [{ label: "Comentario del cliente", value: `"${p.comment}"` }] : []),
    ],
    total: { label: "Total", value: formatEUR(p.total) },
    action: { label: "Ver el presupuesto", url: p.url },
  });
}

export function paymentRegisteredEmail(p: {
  number: string;
  clientName: string;
  amount: Cents;
  paid: Cents;
  total: Cents;
  url: string;
}): RenderedEmail {
  const settled = p.paid >= p.total;
  return toAccount(`Has cobrado ${formatEUR(p.amount)} de ${p.clientName}`, {
    preheader: `Factura ${p.number} · ${settled ? "ya está cobrada por completo" : `quedan ${formatEUR(p.total - p.paid)} por cobrar`}.`,
    icon: "ok",
    title: "Nuevo cobro registrado",
    paragraphs: [`${p.clientName} ha pagado desde su portal. Lo hemos registrado en la factura ${p.number}.`],
    rows: [
      { label: "Factura", value: p.number },
      { label: "Cobrado ahora", value: formatEUR(p.amount), tone: "ok" },
      { label: "Total cobrado", value: `${formatEUR(p.paid, { symbol: false })} de ${formatEUR(p.total)}` },
      { label: "Estado", value: settled ? "Cobrada" : "Cobrada en parte", tone: settled ? "ok" : "warn" },
    ],
    action: { label: "Ver la factura", url: p.url },
  });
}

export function taxDeadlineEmail(p: {
  quarter: number;
  deadline: string;
  daysLeft: number;
  models: { label: string; amount: Cents }[];
  missingReceipts: number;
  url: string;
}): RenderedEmail {
  const total = formatEUR(p.models.reduce((sum, m) => sum + m.amount, 0));
  const deadline = formatDate(p.deadline);
  return toAccount(`${p.daysLeft === 1 ? "Queda 1 día" : `Quedan ${p.daysLeft} días`} para presentar el T${p.quarter}`, {
    preheader: `Estimado: ${total}. Plazo: ${deadline}.`,
    icon: "clock",
    title: `Se acerca el cierre del ${p.quarter}.º trimestre`,
    paragraphs: [
      `Tienes hasta el ${deadline} para presentar los modelos del T${p.quarter}. Esto es lo que estimamos con los datos que tienes en Trimestra:`,
    ],
    rows: [
      ...p.models.map((m) => ({ label: m.label, value: formatEUR(m.amount) })),
      ...(p.missingReceipts
        ? [{ label: "Gastos sin justificante", value: String(p.missingReceipts), tone: "warn" as const }]
        : []),
    ],
    total: { label: "Total estimado", value: total },
    action: { label: "Revisar el trimestre", url: p.url },
    note: {
      text: "Son estimaciones orientativas. La presentación la haces tú o tu gestoría en la sede de la Agencia Tributaria o de la Agencia Tributaria Canaria.",
    },
  });
}

export function missingReceiptEmail(p: {
  supplier: string;
  month: string;
  amount: Cents;
  quarter: number;
  url: string;
}): RenderedEmail {
  return toAccount(`Falta la factura de ${p.supplier} de ${p.month}`, {
    preheader: `Súbela para que cuente como gasto deducible en el T${p.quarter}.`,
    icon: "warn",
    title: "Te falta un justificante",
    paragraphs: [
      `El cargo de ${p.supplier} de ${p.month} (${formatEUR(p.amount)}) no tiene factura. Sin ella, ese gasto no cuenta como deducible en el T${p.quarter}.`,
    ],
    action: { label: "Subir la factura", url: p.url },
  });
}

export function monthlySummaryEmail(p: {
  month: string;
  income: Cents;
  expenses: Cents;
  pending: Cents;
  history: { label: string; value: Cents }[];
  url: string;
  unsubscribeUrl: string;
}): RenderedEmail {
  const profit = formatEUR(p.income - p.expenses);
  return toAccount(
    `Tu ${p.month}: ${formatEUR(p.income)} facturados`,
    {
      preheader: `Beneficio de ${profit} y ${formatEUR(p.pending)} pendientes de cobro.`,
      title: `Tu mes en Trimestra · ${p.month}`,
      paragraphs: [`Este es el resumen de ${p.month}:`],
      rows: [
        { label: "Ingresos", value: formatEUR(p.income) },
        { label: "Gastos", value: formatEUR(p.expenses) },
        { label: "Pendiente de cobro", value: formatEUR(p.pending), tone: p.pending > 0 ? "warn" : undefined },
      ],
      total: { label: "Beneficio", value: profit },
      chart: { title: `Ingresos de los últimos ${p.history.length} meses`, bars: p.history },
      action: { label: "Abrir mi panel", url: p.url },
      unsubscribeUrl: p.unsubscribeUrl,
    },
    "Resumen mensual de tu cuenta.",
  );
}

export function adviserInvitationEmail(p: {
  ownerName: string;
  adviserName?: string;
  permissions: { label: string; value: string }[];
  daysValid: number;
  url: string;
}): RenderedEmail {
  return toAccount(
    `${p.ownerName} te invita a su cuenta de Trimestra`,
    {
      preheader: "Acceso como gestoría: facturas, gastos e impuestos sin pedir archivos.",
      title: `${p.ownerName} quiere darte acceso`,
      paragraphs: [
        p.adviserName ? `Hola, ${p.adviserName}:` : "Hola:",
        `${p.ownerName} te ha invitado a su cuenta de Trimestra para que puedas consultar su contabilidad sin pedirle archivos por correo.`,
      ],
      rows: p.permissions,
      action: { label: "Aceptar la invitación", url: p.url },
      note: { text: `La invitación caduca en ${p.daysValid} días. Si no conoces a ${p.ownerName}, ignora este correo.` },
    },
    `Recibes este correo porque ${p.ownerName} ha escrito tu dirección.`,
  );
}

export function planPaymentFailedEmail(p: {
  plan: string;
  amount: Cents;
  cardLast4?: string;
  activeUntil: string;
  url: string;
}): RenderedEmail {
  const until = formatDate(p.activeUntil);
  return toAccount(`No hemos podido cobrar tu plan ${p.plan}`, {
    preheader: `Actualiza tu tarjeta antes del ${until} para no perder tu plan.`,
    icon: "bad",
    title: "Hubo un problema con el pago",
    paragraphs: [
      `No hemos podido cobrar la renovación de tu plan ${p.plan} (${formatEUR(p.amount)})${p.cardLast4 ? ` a la tarjeta terminada en ${p.cardLast4}` : ""}. Volveremos a intentarlo en los próximos días.`,
    ],
    rows: [
      { label: "Plan", value: p.plan },
      { label: "Importe", value: formatEUR(p.amount) },
      { label: "Plan activo hasta", value: until, tone: "bad" },
    ],
    action: { label: "Actualizar mi tarjeta", url: p.url },
    note: { text: "Tus datos no se pierden: puedes exportarlos todos cuando quieras." },
  });
}

/** `plan` includes the billing cycle: "Pro anual". */
interface PlanInvoice {
  plan: string;
  paid: Cents;
  cardLast4?: string;
  /** Only when the invoice goes attached. */
  pdf?: DocumentRef["pdf"];
}

const cardRow = (last4?: string) => (last4 ? [{ label: "Pago", value: `Tarjeta ···· ${last4}` }] : []);

export function planActivatedEmail(
  p: PlanInvoice & { renewsOn: string; url: string; manageUrl: string },
): RenderedEmail {
  return toAccount(`Tu plan ${p.plan} está activo`, {
    preheader: `${formatEUR(p.paid)} · próxima renovación el ${formatDate(p.renewsOn)}.`,
    icon: "ok",
    title: `Ya tienes el plan ${p.plan}`,
    paragraphs: [
      `Gracias. Tu suscripción está activa y ya puedes usar todo lo que incluye tu plan.${p.pdf ? " Te adjuntamos la factura." : ""}`,
    ],
    rows: [
      { label: "Plan", value: p.plan },
      ...cardRow(p.cardLast4),
      { label: "Próxima renovación", value: formatDate(p.renewsOn) },
    ],
    total: { label: "Total pagado", value: formatEUR(p.paid) },
    action: { label: "Ir a mi panel", url: p.url },
    secondaryAction: { label: "Gestionar mi suscripción", url: p.manageUrl },
    file: p.pdf,
  });
}

export function planRenewedEmail(
  p: PlanInvoice & { invoiceNumber: string; periodStart: string; periodEnd: string; manageUrl: string },
): RenderedEmail {
  return toAccount(`Recibo de tu plan ${p.plan} · ${formatEUR(p.paid)}`, {
    preheader: `Renovado el ${formatDate(p.periodStart)}.${p.pdf ? " Factura adjunta." : ""}`,
    title: `Tu plan ${p.plan} se ha renovado`,
    paragraphs: [
      "Hola:",
      `Hemos renovado tu plan ${p.plan}. Aquí tienes el recibo${p.pdf ? " y la factura adjunta para tus gastos deducibles" : ""}.`,
    ],
    rows: [
      { label: "Factura", value: p.invoiceNumber },
      { label: "Periodo", value: `${formatDate(p.periodStart)} – ${formatDate(p.periodEnd)}` },
      ...cardRow(p.cardLast4),
    ],
    total: { label: "Total", value: formatEUR(p.paid) },
    secondaryAction: { label: "Ver mis facturas de Trimestra", url: p.manageUrl },
    file: p.pdf,
  });
}

export function planCancelledEmail(p: { plan: string; activeUntil: string; manageUrl: string }): RenderedEmail {
  const until = formatDate(p.activeUntil);
  return toAccount(`Tu suscripción ${p.plan} se ha cancelado`, {
    preheader: `Sigues teniendo tu plan hasta el ${until}.`,
    title: "Hemos cancelado tu suscripción",
    paragraphs: [
      "Hola:",
      "Confirmamos la cancelación. No te cobraremos nada más y sigues teniendo tu plan completo hasta el final del periodo pagado.",
    ],
    rows: [
      { label: "Plan", value: p.plan },
      { label: "Activo hasta", value: until },
      { label: "Después", value: "Solo consulta y descarga" },
    ],
    action: { label: "Volver a activar mi plan", url: p.manageUrl },
    note: {
      text: "Después podrás seguir consultando y descargando tus datos. Guarda tus facturas: la ley obliga a conservarlas al menos 4 años.",
    },
  });
}
