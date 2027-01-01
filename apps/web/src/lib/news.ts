/**
 * Product news shown in /novedades (public) and /app/novedades.
 *
 * The content lives in the code so every edition, self-hosted included, only
 * announces what its installed version really has.
 *
 * To publish something: add an entry at the top of `NEWS` with a new `id`
 * (that is what turns on the unread dot) and, if it was listed in `ROADMAP`,
 * remove it from there. Write for users, in Spanish, without technical terms.
 */
export type NewsKind = "new" | "improved" | "fixed";

export interface NewsChange {
  kind: NewsKind;
  text: string;
}

export interface NewsEntry {
  /** Unique and stable: readers' browsers remember the last one they saw. */
  id: string;
  /** Publication date, ISO (`2026-12-10`). */
  date: string;
  title: string;
  summary: string;
  changes: readonly NewsChange[];
}

export interface RoadmapItem {
  status: "in_progress" | "next";
  title: string;
  description: string;
}

/** Newest first. */
export const NEWS: readonly NewsEntry[] = [
  {
    id: "2027-01-01-contratos",
    date: "2027-01-01",
    title: "Contratos a partir de plantillas",
    summary: "Prepara un contrato en un minuto: eliges una plantilla y un cliente, y sus datos se rellenan solos.",
    changes: [
      { kind: "new", text: "Tres plantillas para empezar: prestación de servicios, mantenimiento mensual y confidencialidad. Son modelos orientativos: revísalos antes de firmar." },
      { kind: "new", text: "Los datos de tu cliente y los tuyos se rellenan solos. Tú escribes el resto y ves cómo queda el documento mientras lo haces." },
      { kind: "new", text: "Crea tus propias plantillas, o copia una de las nuestras y cámbiala a tu gusto." },
      { kind: "new", text: "Descarga el contrato en PDF o envíaselo a tu cliente por email." },
      { kind: "new", text: "Marca el contrato como firmado y guarda con él la copia firmada, en PDF o en foto." },
    ],
  },
  {
    id: "2026-12-11-plan-pro",
    date: "2026-12-11",
    title: "Llega el plan Pro",
    summary:
      "Por 12 € al mes: un portal para tus clientes, gastos desde la foto del ticket, facturas que se repiten solas, recordatorios de cobro y acceso para tu gestoría. Si instalas Trimestra por tu cuenta, lo tienes todo incluido.",
    changes: [
      { kind: "new", text: "Tus clientes entran desde el correo de la factura, sin crear cuenta, y ven y descargan solo sus facturas y presupuestos." },
      { kind: "new", text: "Tus clientes aceptan o rechazan tus presupuestos con un comentario, y te avisamos por email." },
      { kind: "new", text: "Haz una foto del ticket: leemos el proveedor, la fecha y los importes, y guardamos el justificante con el gasto." },
      { kind: "new", text: "Repite una factura cada mes, trimestre o año. Elige si se queda en borrador, se emite o se envía sola." },
      { kind: "new", text: "Recordatorios a tus clientes antes de que venza una factura y cuando se retrasan, desde Ajustes, Facturas." },
      { kind: "new", text: "Invita a tu gestoría o a quien te ayude, con permiso para consultar o para editar, y cambia de cuenta desde el menú." },
      { kind: "improved", text: "Los correos de tus facturas llevan un botón para ver todos tus documentos en el portal." },
    ],
  },
  {
    id: "2026-12-11-importar-excel",
    date: "2026-12-11",
    title: "Trae tus datos desde Excel",
    summary: "Importa tus facturas, presupuestos, gastos y clientes sin volver a escribirlos.",
    changes: [
      { kind: "new", text: "Elige un Excel o un CSV en Ajustes, Importar, y revisa lo que hemos encontrado antes de guardarlo." },
      { kind: "new", text: "Sirve para listas, para facturas con una hoja cada una y para resúmenes de gastos por meses." },
      { kind: "new", text: "Te avisamos si hay números repetidos, totales que no cuadran o datos que ya tenías." },
      { kind: "new", text: "Tus facturas conservan su número, y la siguiente que emitas continúa la serie." },
    ],
  },
  {
    id: "2026-12-11-pago-mensual-anual",
    date: "2026-12-11",
    title: "Elige mejor entre pago mensual y anual",
    summary: "Si te suscribes en nuestra web, ves los dos precios juntos antes de pagar.",
    changes: [
      { kind: "improved", text: "Compara el precio mensual y el anual, y cuánto ahorras al año, y cambia de uno a otro con un toque." },
    ],
  },
  {
    id: "2026-12-11-agentes-ia",
    date: "2026-12-11",
    title: "Conecta tu asistente de IA",
    summary: "Pregúntale a Claude, Cursor u otro asistente por tus facturas, gastos e impuestos.",
    changes: [
      { kind: "new", text: "Crea una clave en Ajustes, Agentes de IA, y elige si puede guardar cambios o solo consultar." },
      { kind: "new", text: "Pídele que prepare borradores de factura, presupuestos, clientes y gastos. Tú los revisas y emites." },
      { kind: "new", text: "Elimina una clave cuando quieras: el asistente deja de ver tus datos al momento." },
    ],
  },
  {
    id: "2026-12-11-cambio-region-fiscal",
    date: "2026-12-11",
    title: "Cambia de región fiscal sin perder nada",
    summary: "Si te mudas, tus facturas y presupuestos anteriores conservan su impuesto y su importe.",
    changes: [
      { kind: "fixed", text: "Tus facturas, presupuestos y PDF se abren con normalidad después de cambiar de región fiscal." },
      { kind: "improved", text: "Si en un trimestre tienes facturas con IVA y con IGIC, ves por separado lo que toca en el modelo 303 y en el 420." },
      { kind: "improved", text: "Si un borrador lleva el impuesto de tu región anterior, te avisamos para que lo revises antes de emitirlo." },
    ],
  },
  {
    id: "2026-12-11-diseno-documentos",
    date: "2026-12-11",
    title: "Tus facturas y presupuestos, a tu manera",
    summary:
      "Dales tu propio diseño si instalas Trimestra por tu cuenta. En nuestra web ya puedes probarlo, pero todavía no usarlo.",
    changes: [
      { kind: "new", text: "Pon tu logo, tu color y la letra que prefieras." },
      { kind: "new", text: "Elige entre una plantilla moderna, una clásica o una por horas, y mira el resultado al momento." },
      { kind: "new", text: "Cambia los textos y decide qué datos se muestran, por separado en facturas y presupuestos." },
      { kind: "fixed", text: "Tus PDF ya no muestran un recuadro gris donde iría el logo, sea cual sea tu plan." },
    ],
  },
  {
    id: "2026-12-11-codigos-descuento",
    date: "2026-12-11",
    title: "Códigos de descuento",
    summary: "Si te suscribes en nuestra web y tienes un código, ya puedes usarlo al elegir tu plan.",
    changes: [
      { kind: "new", text: "Escribe tu código antes de pagar y ve cuánto se te cobrará y cuándo." },
      { kind: "new", text: "Consulta en Plan y facturación el descuento que tienes y hasta cuándo dura." },
    ],
  },
  {
    id: "2026-12-11-repaso-visual",
    date: "2026-12-11",
    title: "Un repaso a todas las pantallas",
    summary: "Todo se lee mejor, y tu cuenta ya no muestra datos de ejemplo.",
    changes: [
      { kind: "fixed", text: "Los botones se leen bien en todas las pantallas, también en modo noche." },
      { kind: "fixed", text: "Contratos, Seguridad Social y Ajustes ya no enseñan datos que no son tuyos." },
      { kind: "fixed", text: "Al añadir un gasto, el formulario empieza vacío en lugar de proponerte datos de otro gasto." },
      { kind: "fixed", text: "Al pulsar un presupuesto de la lista, se abre su PDF." },
      { kind: "improved", text: "Más sitio para escribir los conceptos de tus facturas y presupuestos." },
      { kind: "improved", text: "Si una función todavía no está disponible, te lo decimos al pulsarla." },
    ],
  },
  {
    id: "2026-12-11-movil-y-buscador",
    date: "2026-12-11",
    title: "Trimestra en el móvil y la tablet",
    summary: "Muévete por todas las secciones desde el móvil y encuentra lo que buscas al momento.",
    changes: [
      { kind: "new", text: "Menú para móvil y tablet, con todas las secciones y tus avisos a la vista." },
      { kind: "new", text: "Botón «Crear» para añadir una factura, un gasto, un presupuesto o un cliente." },
      { kind: "new", text: "Busca a la vez en tus facturas, presupuestos, clientes y gastos." },
      { kind: "fixed", text: "Los gastos recurrentes ya no se montan sobre la lista de proveedores." },
      { kind: "fixed", text: "En modo noche se leen bien las opciones seleccionadas y los importes pendientes." },
      { kind: "improved", text: "Cierra las novedades con el mismo botón y vuelve a la pantalla en la que estabas." },
      { kind: "improved", text: "Filtra tus documentos con menos pasos: el tipo se elige solo en las carpetas." },
    ],
  },
  {
    id: "2026-12-11-verificacion-dos-pasos",
    date: "2026-12-11",
    title: "Verificación en dos pasos",
    summary: "Protege tu cuenta aunque alguien averigüe tu contraseña.",
    changes: [
      { kind: "new", text: "Actívala en Ajustes, en Seguridad, y te pediremos un código que llega a tu email al entrar con tu contraseña." },
      { kind: "new", text: "Marca tus dispositivos de confianza para no escribir el código en 30 días." },
    ],
  },
  {
    id: "2026-12-11-recuperar-contrasena",
    date: "2026-12-11",
    title: "Recupera tu contraseña",
    summary: "Si olvidas tu contraseña, ya puedes crear otra desde tu correo.",
    changes: [
      { kind: "new", text: "Pide un enlace para elegir una contraseña nueva en la pantalla de entrar." },
      { kind: "new", text: "Confirma tu correo una vez para proteger tu cuenta." },
      { kind: "fixed", text: "Entrar con un enlace ya no anula tu contraseña si has confirmado tu correo." },
    ],
  },
  {
    id: "2026-12-11-bienvenida-guarda-datos",
    date: "2026-12-11",
    title: "Tus datos fiscales, desde el primer día",
    summary: "Al crear tu cuenta ya se guardan tu NIF, tu dirección y tu numeración.",
    changes: [
      { kind: "fixed", text: "Los datos fiscales que escribes al registrarte se guardan y salen en tus facturas." },
      { kind: "new", text: "Si ya has facturado este año, sigue desde el número que te toca." },
    ],
  },
  {
    id: "2026-12-11-suscripciones",
    date: "2026-12-11",
    title: "Suscripciones en la versión alojada",
    summary: "Si usas Trimestra en nuestra web, ya puedes elegir tu plan y gestionarlo tú.",
    changes: [
      { kind: "new", text: "Elige un plan y pruébalo 14 días gratis." },
      { kind: "new", text: "Cambia de tarjeta, descarga tus facturas y cancela cuando quieras." },
      { kind: "new", text: "Sin un plan activo puedes seguir consultando y descargando tus datos." },
    ],
  },
  {
    id: "2026-12-11-correos-nuevo-aspecto",
    date: "2026-12-11",
    title: "Correos más claros y cuidados",
    summary: "Los correos de Trimestra se leen mejor en el ordenador, en el móvil y en modo oscuro.",
    changes: [
      { kind: "improved", text: "Tus clientes ven de un vistazo el importe, el vencimiento y la forma de pago de cada factura." },
      { kind: "improved", text: "Las facturas que envías por email llegan con tu nombre como remitente." },
      { kind: "improved", text: "El enlace para entrar indica cuándo se pidió y desde qué dispositivo." },
    ],
  },
  {
    id: "2026-12-10-facturas-pdf-email",
    date: "2026-12-10",
    title: "Facturas en PDF y por email",
    summary: "Ya puedes hacer el recorrido completo de una factura, del presupuesto al cobro.",
    changes: [
      { kind: "new", text: "Descarga tus facturas y presupuestos en PDF." },
      { kind: "new", text: "Envía una factura por email a tu cliente con el PDF adjunto." },
      { kind: "new", text: "Convierte un presupuesto en factura sin volver a escribir nada." },
      { kind: "new", text: "Registra cobros, también parciales, y ve lo que queda pendiente." },
      { kind: "new", text: "Guarda tus clientes, tus gastos y tu perfil fiscal." },
    ],
  },
];

/** What we are working on. No dates: we do not promise what we cannot keep. */
export const ROADMAP: readonly RoadmapItem[] = [];

export const LATEST_NEWS_ID = NEWS[0].id;
