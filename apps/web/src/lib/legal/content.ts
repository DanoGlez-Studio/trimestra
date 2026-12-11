/**
 * Legal texts of the hosted edition. `{{…}}` is filled from the LEGAL_*
 * variables: the owner's data never goes in this public repository.
 *
 * Syntax: the subset of Markdown that `LegalText` renders. After any change
 * that matters to users, update `LEGAL_VERSION`: everybody is asked to accept
 * the terms again.
 */
export const LEGAL_VERSION = "2026-12-11";

export const LEGAL_PAGES = {
  "aviso-legal": {
    title: "Aviso legal",
    body: `### Quién está detrás de Trimestra

| Dato | Valor |
| --- | --- |
| Titular | {{name}}, que opera con el nombre comercial DanoGlez Studio |
| NIF | {{taxId}} |
| Domicilio | {{address}} |
| Correo electrónico | {{email}} |
| Otro contacto directo | {{email2}} |
| Sitio web | trimestra.danoglez.dev |

### Uso del sitio

Este sitio informa sobre Trimestra y da acceso a la aplicación. Puedes visitarlo sin registrarte. Para usar la versión alojada necesitas una cuenta y aceptar los Términos y condiciones.

No puedes usar el sitio para actividades ilícitas, para intentar acceder a datos de otras personas ni para dañar o sobrecargar el servicio.

### Demo

La demo funciona con datos ficticios que se borran cada día. No introduzcas en ella datos reales.

### Propiedad intelectual

El código de Trimestra se publica con la licencia Functional Source License 1.1 (FSL-1.1-ALv2), disponible en su repositorio público. Esa licencia regula el uso del código. La marca, el nombre y el logotipo de Trimestra pertenecen a su titular.

### Enlaces externos

El sitio enlaza a páginas de terceros, como GitHub o Stripe. El titular no controla su contenido.

### Ley aplicable

Este aviso se rige por la ley española.`,
  },
  "terminos": {
    title: "Términos y condiciones",
    body: `### 1. Qué regulan

Estos términos regulan el uso de la versión alojada de Trimestra en trimestra.danoglez.dev, que presta {{name}} («nosotros»). No se aplican a la versión que instala cada persona en su servidor, sujeta a la licencia del código.

### 2. A quién se dirige

Trimestra es una herramienta para personas autónomas y empresas que la usan en su actividad profesional. Al crear una cuenta declaras que actúas con ese fin, que eres mayor de edad y que los datos que das son verdaderos.

### 3. Qué ofrece el servicio

Trimestra permite crear facturas y presupuestos, guardar clientes, gastos y cobros, y ver una estimación de impuestos trimestrales. Las funciones disponibles son las descritas en la página de precios cuando contratas. Las marcadas como «Próximamente» no forman parte del servicio.

### 4. No es asesoramiento fiscal

Los cálculos de impuestos son estimaciones basadas en los datos que introduces. Trimestra no presenta declaraciones ni sustituye a una asesoría. Te corresponde revisar tus facturas, comprobar los importes y cumplir tus obligaciones fiscales.

Trimestra todavía no incluye el envío de registros de facturación a la Agencia Tributaria (Verifactu). Comprueba si en tu caso es obligatorio antes de usarla para facturar.

### 5. Tu cuenta

Guarda tu contraseña y no la compartas. Avísanos si crees que alguien ha entrado en tu cuenta. Eres responsable de lo que se haga con ella, salvo que el acceso se deba a un fallo nuestro.

### 6. Contratación

1. Creas tu cuenta e indicas tus datos fiscales.
2. Eliges la forma de pago, mensual o anual, y revisas el resumen.
3. Introduces la tarjeta y los datos de facturación en la página de Stripe.
4. Confirmas, y empieza la suscripción.

Hasta confirmar puedes volver atrás y corregir los datos. El contrato se formaliza en español. Puedes guardar o imprimir estos términos.

### 7. Precio e impuestos

El plan Autónomo cuesta 6 € al mes o 60 € al año. Es el importe final: no se añade IGIC, por aplicarse al titular la exención por franquicia fiscal del régimen especial del pequeño empresario o profesional. Si eso cambia, te avisaremos como indica la cláusula 16.

Recibirás una factura de cada cobro, disponible en la sección «Plan y facturación».

### 8. Prueba gratuita

La primera suscripción incluye 14 días de prueba. Pedimos una tarjeta al empezar, pero no cobramos nada durante la prueba. Al terminar se cobra el plan elegido, salvo que canceles antes.

### 9. Renovación y cancelación

La suscripción se renueva sola cada mes o cada año, según lo contratado. Puedes cancelarla en cualquier momento desde «Plan y facturación».

Al cancelar mantienes el acceso completo hasta el final del periodo pagado o de la prueba. Si tienes un plan anual y quieres terminar antes, puedes pedirnos la devolución escribiendo a {{email}}. Calculamos lo que habrías pagado con el plan mensual por los meses transcurridos, contando como completo el mes empezado, y te devolvemos el resto de lo pagado. El acceso completo termina al hacer la devolución.

Por ejemplo, con un plan anual de 60 € y una cuota mensual de 6 €, si lo dejas en el segundo mes te devolvemos 60 − 12 = 48 €. A partir del décimo mes ya no queda importe que devolver. Los planes mensuales no se devuelven por meses empezados.

Hacemos la devolución en la misma tarjeta, en un plazo de 14 días desde que la pides.

### 10. Si falla un pago

Si no podemos cobrar, te avisaremos en la aplicación y Stripe volverá a intentarlo. Si no se regulariza, la suscripción terminará.

### 11. Qué pasa sin suscripción activa

Tu cuenta pasa a solo lectura. Puedes entrar, consultar tus datos y descargar tus facturas y presupuestos en PDF, pero no crear ni modificar.

Conservaremos la cuenta en ese estado 12 meses desde el final de la suscripción. Te avisaremos por email al menos 30 días antes de eliminarla. Puedes pedir antes su eliminación o una copia de tus datos en {{email}}.

### 12. Tus datos y documentos

Los datos que introduces son tuyos. Solo los usamos para prestarte el servicio. Eres responsable de tener derecho a usarlos y de conservar tus facturas durante los plazos que exige la ley.

Cuando guardas datos de tus clientes, tú eres responsable de su tratamiento y nosotros, encargados. El [encargo de tratamiento](/legal/encargo-de-tratamiento), que forma parte de estos términos, regula esa relación.

### 13. Uso aceptable

No puedes usar Trimestra para emitir facturas falsas, enviar correo no deseado, acceder a datos ajenos, introducir código dañino ni revender el servicio. Si ocurre, podemos suspender la cuenta. Te avisaremos antes, salvo que haya un riesgo urgente o lo impida la ley.

### 14. Disponibilidad y cambios

Trabajamos para que el servicio esté disponible, pero no garantizamos que funcione sin interrupciones. Puede detenerse por mantenimiento, averías o fallos de proveedores.

Si cerramos el servicio, te avisaremos con al menos 60 días para que recuperes tus datos, y devolveremos la parte pagada que no hayas disfrutado.

### 15. Responsabilidad

Respondemos de los daños directos causados por nuestro incumplimiento. Entre profesionales, y hasta donde permita la ley, el límite total es lo que nos hayas pagado en los 12 meses anteriores.

Este límite no se aplica en caso de dolo ni cuando la ley no permita limitar la responsabilidad. No respondemos de sanciones o recargos derivados de datos incorrectos o de declaraciones no presentadas por ti.

### 16. Cambios en los términos o en el precio

Te avisaremos por email con al menos 30 días de antelación de cualquier cambio importante. Un cambio de precio solo se aplica a partir de la siguiente renovación. Si no estás de acuerdo, puedes cancelar antes de que entre en vigor.

### 17. Ley y tribunales

Se aplica la ley española. Entre profesionales, los conflictos se someten a los tribunales de {{courts}}. Si la ley te considera consumidor, conservas los derechos y el tribunal que te correspondan.

### 18. Contacto

Puedes escribirnos a {{email}}.`,
  },
  "encargo-de-tratamiento": {
    title: "Encargo de tratamiento de datos",
    body: `Este documento forma parte de los [Términos y condiciones](/legal/terminos) y cumple el artículo 28 del Reglamento General de Protección de Datos (RGPD). Se aplica a los datos personales de terceros que guardas en Trimestra.

### Partes y objeto

Tú eres la persona responsable del tratamiento. {{name}} es el encargado y trata esos datos solo para prestarte el servicio.

| Aspecto | Detalle |
| --- | --- |
| Duración | Mientras exista tu cuenta |
| Operaciones | Guardar, consultar, modificar y borrar; generar PDF; enviar facturas por email |
| Personas afectadas | Tus clientes, sus contactos y tus proveedores |
| Tipos de datos | Nombre, NIF, dirección, email y contenido de facturas, presupuestos, cobros y gastos |
| Datos especialmente protegidos | No previstos: no los introduzcas |

### Nuestras obligaciones

- Tratar los datos solo según tus instrucciones documentadas, que son estos términos y el uso que haces de la aplicación, también en las transferencias internacionales. Si una ley nos obliga a otra cosa, te avisaremos antes, salvo que lo prohíba.
- Garantizar que quien acceda a los datos se haya comprometido a guardar confidencialidad.
- Aplicar las medidas de seguridad descritas en este documento.
- Recurrir a otros encargados solo en las condiciones de este documento.
- Ayudarte a responder a quienes ejerzan sus derechos.
- Ayudarte a cumplir tus obligaciones de seguridad, notificación de brechas y evaluación de impacto.
- Al terminar el servicio, suprimir o devolverte los datos, a tu elección, y eliminar las copias, salvo que la ley exija conservarlos.
- Darte la información necesaria para demostrar el cumplimiento y permitir auditorías razonables.
- Avisarte si creemos que una instrucción incumple la normativa.

### Brechas de seguridad

Si una brecha afecta a tus datos, te avisaremos sin dilación indebida por email, con la información disponible para que puedas notificarla.

### Otros encargados

Autorizas de forma general a los proveedores técnicos indicados en la [Política de privacidad](/legal/privacidad) que intervienen en estos datos. Les exigiremos las mismas obligaciones y responderemos ante ti de su cumplimiento. Te avisaremos de los cambios con 30 días de antelación para que puedas oponerte; si no hay acuerdo, podrás cancelar.

### Medidas de seguridad

- Conexión cifrada entre tu navegador y la red de Cloudflare.
- Contraseñas guardadas con hash, nunca en texto legible.
- Cada cuenta accede solo a sus propios datos.
- Base de datos no accesible directamente desde internet.
- Acceso de administración limitado al titular.`,
  },
  "privacidad": {
    title: "Política de privacidad",
    body: `### Responsable

{{name}}, con NIF {{taxId}} y domicilio en {{address}}. Contacto para privacidad: {{email}}.

Esta política explica qué hacemos con los datos de quienes visitan el sitio o tienen cuenta. Los datos de los clientes que guardas en tu cuenta los tratamos por encargo tuyo, según el [encargo de tratamiento](/legal/encargo-de-tratamiento).

### Qué datos usamos y para qué

| Finalidad | Datos | Base legal |
| --- | --- | --- |
| Crear tu cuenta y prestarte el servicio | Nombre, email, hash de la contraseña, datos fiscales y teléfono si lo indicas | Ejecución del contrato |
| Gestionar la suscripción y los cobros | Plan, estado, identificadores de Stripe y datos de facturación | Ejecución del contrato |
| Cumplir obligaciones contables y fiscales | Facturas de tu suscripción | Obligación legal |
| Proteger las cuentas y el servicio | Dirección IP, navegador y fechas de sesión | Interés legítimo en la seguridad |
| Enviarte avisos del servicio, como el enlace para entrar | Email y, en el enlace para entrar, el dispositivo que lo pidió | Ejecución del contrato |
| Responder a tus consultas | Datos que nos envíes | Interés legítimo en atenderte o medidas previas al contrato |

Los datos de la cuenta son necesarios para usar el servicio. No guardamos los datos de tu tarjeta: los introduces en la página de Stripe.

No vendemos datos, no hacemos publicidad y no tomamos decisiones automatizadas con efectos legales sobre ti.

### Proveedores

| Proveedor | Para qué | Ubicación |
| --- | --- | --- |
| OVHcloud | Servidor de la aplicación | Unión Europea |
| Hetzner | Base de datos | Unión Europea |
| Cloudflare | Red, cifrado y protección del sitio | Red mundial, con posible tratamiento fuera del EEE |
| Stripe | Pagos, suscripciones y facturas | EEE, con posible tratamiento fuera del EEE |
| Apple (iCloud) | Envío de emails | EEE, con posible tratamiento fuera del EEE |

Stripe también trata algunos datos como responsable propio, por ejemplo para prevenir el fraude. También comunicaremos datos a administraciones o tribunales cuando la ley lo exija.

### Transferencias internacionales

Si un proveedor trata datos fuera del Espacio Económico Europeo (EEE), se usarán garantías reconocidas por el RGPD, como una decisión de adecuación o cláusulas contractuales tipo. Puedes pedirnos más información o una copia.

### Cuánto tiempo los guardamos

| Datos | Plazo |
| --- | --- |
| Cuenta y contenido | Mientras exista la cuenta y, sin suscripción, 12 meses más |
| Sesiones, con IP y navegador | Cada sesión caduca a los 30 días sin uso; su registro se borra, como máximo, con la cuenta |
| Facturas de tu suscripción | 6 años |
| Consultas | 1 año |

Después los borramos, o los bloqueamos mientras puedan exigirse responsabilidades legales.

### Tus derechos

Puedes pedir el acceso, la rectificación, la supresión, la limitación y la portabilidad de tus datos, y oponerte a su tratamiento. Escribe a {{email}}. Responderemos en un mes, ampliable en casos complejos.

Si crees que no lo hemos resuelto bien, puedes reclamar ante la Agencia Española de Protección de Datos en [aepd.es](https://www.aepd.es).

### Cambios

Publicaremos aquí cualquier cambio, con su fecha. Si es importante, te avisaremos por email.`,
  },
  "cookies": {
    title: "Política de cookies",
    body: `Trimestra no usa cookies de publicidad ni de analítica. Solo guarda en tu navegador lo necesario para funcionar y para recordar tus preferencias.

| Nombre | Tipo | Para qué | Duración |
| --- | --- | --- | --- |
| better-auth.session_token (puede llevar el prefijo __Secure-) | Cookie propia, técnica | Mantener tu sesión iniciada | 30 días, se renueva con el uso |
| better-auth.two_factor (puede llevar el prefijo __Secure-) | Cookie propia, técnica | Completar la verificación en dos pasos al entrar, si la has activado | 10 minutos |
| better-auth.trust_device (puede llevar el prefijo __Secure-) | Cookie propia, técnica | No volver a pedirte el código en un dispositivo que has marcado como de confianza | 30 días, se renueva al entrar |
| trimestra-theme | Almacenamiento local | Recordar el tema claro u oscuro que eliges | Hasta que lo borres |
| trimestra-news-seen | Almacenamiento local | Saber si ya has visto las novedades | Hasta que lo borres |

Cloudflare puede añadir una cookie técnica de seguridad para distinguir a personas de programas automáticos.

Al pagar o gestionar tu suscripción pasas a páginas de Stripe, que usa sus propias cookies según su política.

Puedes borrar estos datos en los ajustes de tu navegador. Si borras la cookie de sesión, tendrás que volver a entrar. Si en el futuro añadimos cookies que necesiten permiso, te lo pediremos antes.`,
  },
} as const;

export type LegalSlug = keyof typeof LEGAL_PAGES;
