/**
 * Contract templates. The ones below come with Trimestra; each workspace can
 * add its own (`contract_templates`). They are starting points, not legal
 * advice: the screen says so.
 */

export interface ContractTemplate {
  id: string;
  /** Short name in lists: "Prestación de servicios". */
  name: string;
  /** Printed at the top of the document. */
  heading: string;
  body: string;
  /** Comes with Trimestra: it can be used and copied, not changed. */
  builtIn: boolean;
}

/** Ids of built-in templates start with this, so they never clash with saved ones. */
export const BUILT_IN_PREFIX = "trimestra:";

const PARTIES = `En {{lugar}}, a {{fecha}}.

**De una parte**, {{mi nombre}}, con NIF {{mi NIF}} y domicilio en {{mi dirección}}, en adelante "el Prestador".

**De otra parte**, {{cliente}}, con NIF {{NIF del cliente}} y domicilio en {{dirección del cliente}}, en adelante "el Cliente".

Las dos partes se reconocen la capacidad necesaria para firmar este documento y acuerdan lo siguiente:`;

const CLOSING = `Y en prueba de conformidad, las partes firman este documento en el lugar y la fecha indicados.`;

const LAW = `Este documento se rige por la ley española. Para cualquier desacuerdo, las partes se someten a los juzgados y tribunales del domicilio del Prestador, salvo que la ley establezca otro fuero.`;

export const BUILT_IN_TEMPLATES: readonly ContractTemplate[] = [
  {
    id: `${BUILT_IN_PREFIX}servicios`,
    name: "Prestación de servicios",
    heading: "Contrato de prestación de servicios",
    builtIn: true,
    body: `${PARTIES}

**1. Objeto.** El Prestador realizará para el Cliente {{objeto del contrato}}.

**2. Entregables.** Quedan incluidos {{entregables}}. Cualquier otro trabajo se presupuestará aparte.

**3. Plazo.** Los trabajos empezarán el {{fecha de inicio}} y se entregarán, como muy tarde, el {{fecha de entrega}}, siempre que el Cliente facilite a tiempo la información y los materiales necesarios.

**4. Precio y forma de pago.** El precio es de {{precio}}, más los impuestos que correspondan. Se abonará según {{forma de pago}}, previa factura del Prestador.

**5. Confidencialidad.** Cada parte guardará secreto sobre la información de la otra a la que acceda con motivo de este contrato, salvo obligación legal.

**6. Propiedad intelectual.** Los derechos sobre los entregables pasan al Cliente cuando haya pagado todo el precio. El Prestador conserva sus herramientas y conocimientos previos.

**7. Terminación.** Cualquiera de las partes puede dar por terminado el contrato si la otra incumple sus obligaciones y no lo corrige en 15 días desde que se le avise por escrito. El Cliente pagará el trabajo hecho hasta ese momento.

**8. Ley aplicable.** ${LAW}

${CLOSING}`,
  },
  {
    id: `${BUILT_IN_PREFIX}mantenimiento`,
    name: "Mantenimiento mensual",
    heading: "Contrato de mantenimiento",
    builtIn: true,
    body: `${PARTIES}

**1. Objeto.** El Prestador se encargará cada mes del mantenimiento de {{qué se mantiene}}.

**2. Servicios incluidos.** El mantenimiento incluye {{servicios incluidos}}, hasta {{horas incluidas al mes}} horas al mes. Las horas que no se usen no se acumulan. El trabajo que pase de ese límite se presupuestará aparte.

**3. Tiempo de respuesta.** El Prestador atenderá las peticiones del Cliente en un máximo de {{tiempo de respuesta}}, en días laborables.

**4. Cuota y forma de pago.** La cuota es de {{cuota mensual}} al mes, más los impuestos que correspondan. Se abonará según {{forma de pago}}, previa factura del Prestador.

**5. Duración.** El contrato empieza el {{fecha de inicio}} y se renueva cada mes. Cualquiera de las partes puede terminarlo avisando por escrito con {{días de preaviso}} días de antelación.

**6. Accesos.** El Cliente facilitará los accesos necesarios para el mantenimiento. El Prestador los usará solo para este fin y los guardará de forma segura.

**7. Confidencialidad.** Cada parte guardará secreto sobre la información de la otra a la que acceda con motivo de este contrato, salvo obligación legal.

**8. Ley aplicable.** ${LAW}

${CLOSING}`,
  },
  {
    id: `${BUILT_IN_PREFIX}confidencialidad`,
    name: "Acuerdo de confidencialidad",
    heading: "Acuerdo de confidencialidad",
    builtIn: true,
    body: `${PARTIES}

**1. Finalidad.** Las partes van a compartir información para {{finalidad}}.

**2. Información confidencial.** Es confidencial toda la información que una parte dé a la otra con esa finalidad, en cualquier formato, y que no sea pública.

**3. Obligaciones.** Quien reciba la información la usará solo para la finalidad indicada, no la compartirá con terceros sin permiso por escrito y la protegerá con el mismo cuidado que la suya.

**4. Excepciones.** No es confidencial la información que ya fuera pública, la que la otra parte ya conociera o la que deba entregarse por obligación legal.

**5. Duración.** Estas obligaciones duran {{duración del acuerdo}} desde la fecha de este acuerdo, aunque la relación entre las partes termine antes.

**6. Devolución.** Cuando una parte lo pida, la otra devolverá o destruirá la información recibida y sus copias.

**7. Ley aplicable.** ${LAW}

${CLOSING}`,
  },
];

export function isBuiltInTemplate(id: string): boolean {
  return id.startsWith(BUILT_IN_PREFIX);
}

/** What a new template of one's own starts with. */
export const BLANK_TEMPLATE_BODY = `${PARTIES}

**1. Objeto.** {{objeto del contrato}}.

${CLOSING}`;
