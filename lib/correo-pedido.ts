import type { Cliente } from "./cliente";
import { type Idioma, SITIO } from "./contenido";
import { htmlCondiciones, textoCondiciones } from "./correo-condiciones";
import { euros, ivaIncluido, tarifas, type cuentas } from "./ventas";

export type Aviso = {
  numero: number;
  /** Pagado con las claves de prueba de Stripe. */
  prueba: boolean;
  /** El de la web en la que se ha hecho el pedido. */
  idioma: Idioma;
  cliente: Cliente;
  /** `precio` en céntimos, por unidad y con IVA. */
  lineas: { titulo: string; detalle: string; cantidad: number; precio: number }[];
  total: number;
  desglose: ReturnType<typeof cuentas> | null;
  fecha?: Date;
  /** Se acaba de crear la cuenta que pidió en el carrito. */
  cuentaCreada?: boolean;
};
export type Correo = { asunto: string; texto: string; html: string };

export const MARCA = "González-Regalado Gourmet";
const AVISO = "Está pagado y el stock ya está descontado. Si el pedido no sigue adelante, hay que devolver el dinero en Stripe y cancelarlo para que las unidades vuelvan a la web.";
const PRUEBA = "Pedido de prueba: no se ha cobrado dinero de verdad.";

const textos: Record<Idioma, {
  recibido: string; gracias: string; pedido: string; productos: string; envio: string; conTodo: string; entrega: string; pago: string; dudas: string; cuenta: string; creada: string;
}> = {
  es: { recibido: "Hemos recibido tu pedido", gracias: "Gracias por tu pedido", pedido: "Pedido", productos: "Productos", envio: "Envío", conTodo: "Total con IVA y envío", entrega: "Entregar a", pago: "Hemos recibido el pago. Tu pedido está confirmado.", dudas: "Si tienes alguna duda, o si no has hecho tú este pedido, responde a este correo.", cuenta: "Ver mis pedidos", creada: "Hemos creado tu cuenta con este correo. Para entrar no necesitas contraseña: te enviaremos un código." },
  en: { recibido: "We have received your order", gracias: "Thank you for your order", pedido: "Order", productos: "Products", envio: "Shipping", conTodo: "Total including VAT and shipping", entrega: "Deliver to", pago: "We have received your payment. Your order is confirmed.", dudas: "If you have any questions, or if you did not place this order, please reply to this email.", cuenta: "View my orders", creada: "We have created your account with this email. You do not need a password to sign in: we will send you a code." },
  nb: { recibido: "Vi har mottatt bestillingen din", gracias: "Takk for bestillingen", pedido: "Bestilling", productos: "Produkter", envio: "Frakt", conTodo: "Totalt inkl. mva. og frakt", entrega: "Leveres til", pago: "Vi har mottatt betalingen. Bestillingen din er bekreftet.", dudas: "Har du spørsmål, eller har du ikke lagt inn denne bestillingen, kan du svare på denne e-posten.", cuenta: "Se mine bestillinger", creada: "Vi har opprettet kontoen din med denne e-postadressen. Du trenger ikke passord for å logge inn: vi sender deg en kode." },
  fr: { recibido: "Nous avons bien reçu votre commande", gracias: "Merci pour votre commande", pedido: "Commande", productos: "Produits", envio: "Livraison", conTodo: "Total TVA et livraison incluses", entrega: "Livrer à", pago: "Nous avons bien reçu votre paiement. Votre commande est confirmée.", dudas: "Pour toute question, ou si vous n’êtes pas à l’origine de cette commande, répondez à cet e-mail.", cuenta: "Voir mes commandes", creada: "Nous avons créé votre compte avec cette adresse e-mail. Aucun mot de passe n’est nécessaire pour vous connecter : nous vous enverrons un code." },
  pt: { recibido: "Recebemos a sua encomenda", gracias: "Obrigado pela sua encomenda", pedido: "Encomenda", productos: "Produtos", envio: "Envio", conTodo: "Total com IVA e envio", entrega: "Entregar a", pago: "Recebemos o pagamento. A sua encomenda está confirmada.", dudas: "Se tiver alguma dúvida, ou se não fez esta encomenda, responda a este e-mail.", cuenta: "Ver as minhas encomendas", creada: "Criámos a sua conta com este e-mail. Para entrar não precisa de palavra-passe: enviaremos um código." },
  it: { recibido: "Abbiamo ricevuto il tuo ordine", gracias: "Grazie per il tuo ordine", pedido: "Ordine", productos: "Prodotti", envio: "Spedizione", conTodo: "Totale con IVA e spedizione", entrega: "Consegnare a", pago: "Abbiamo ricevuto il pagamento. Il tuo ordine è confermato.", dudas: "Per qualsiasi domanda, o se non hai effettuato tu questo ordine, rispondi a questa e-mail.", cuenta: "Vedi i miei ordini", creada: "Abbiamo creato il tuo account con questa e-mail. Per accedere non serve una password: ti invieremo un codice." },
  de: { recibido: "Wir haben Ihre Bestellung erhalten", gracias: "Vielen Dank für Ihre Bestellung", pedido: "Bestellung", productos: "Produkte", envio: "Versand", conTodo: "Gesamt inkl. MwSt. und Versand", entrega: "Lieferung an", pago: "Wir haben Ihre Zahlung erhalten. Ihre Bestellung ist bestätigt.", dudas: "Bei Fragen, oder falls Sie diese Bestellung nicht aufgegeben haben, antworten Sie bitte auf diese E-Mail.", cuenta: "Meine Bestellungen ansehen", creada: "Wir haben Ihr Konto mit dieser E-Mail-Adresse angelegt. Zum Anmelden brauchen Sie kein Passwort: Wir senden Ihnen einen Code." },
};

export const enlaceCorreo = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
export const nombreIdioma = (codigo: Idioma) =>
  codigo === "nb" ? "Noruego" : mayuscula(new Intl.DisplayNames("es", { type: "language" }).of(codigo) ?? codigo);
const poblacion = (c: Cliente) => `${c.codigo_postal} ${c.localidad}${c.provincia && c.provincia !== c.localidad ? ` (${c.provincia})` : ""}`;
const fechaDe = (a: Aviso, lang: Idioma) =>
  mayuscula(new Intl.DateTimeFormat(lang, { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Madrid" }).format(a.fecha ?? new Date()));

function sumas({ desglose: d }: Aviso, lang: Idioma): [string, string][] {
  const t = tarifas[lang];
  return d ? [
    [`${textos[lang].productos} · ${t.conIva}`, euros(lang, d.productos)],
    ...d.impuestos.map((i): [string, string] => [ivaIncluido(lang, i.tipo), euros(lang, i.cuota)]),
    [textos[lang].envio, d.portes ? euros(lang, d.portes) : t.gratis],
  ] : [];
}

/** Productos y total, en texto. */
const textoCompra = (a: Aviso, lang: Idioma) => [
  ...a.lineas.map((l) => `${l.cantidad} × ${[l.titulo, l.detalle].filter(Boolean).join(" · ")}${a.desglose ? ` — ${euros(lang, l.precio * l.cantidad)}` : ""}`),
  "",
  ...sumas(a, lang).map(([nombre, importe]) => `${nombre}: ${importe}`),
  `${textos[lang].conTodo}: ${euros(lang, a.total)}`,
];

/** Lo que escribe el cliente pasa siempre por aquí antes de entrar en el HTML. */
export const e = (texto: string) => texto
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Los programas de correo no cargan hojas de estilo ni las fuentes de la web: tablas, estilos en
// línea y Georgia, que es la fuente de reserva de la web. Los colores son los de `globals.css`.
export const SERIF = "font-family:Georgia,'Times New Roman',serif;";
const SANS = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
export const etiqueta = (texto: string) =>
  `<p style="margin:0 0 10px;${SANS}font-size:11px;line-height:16px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:#7d600f;">${texto}</p>`;
const boton = (texto: string, enlace: string, fondo: string, color: string) =>
  `<a href="${e(enlace)}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 20px;border:1px solid #0e0e11;background:${fondo};color:${color};${SANS}font-size:12px;line-height:16px;font-weight:600;letter-spacing:1px;text-decoration:none;text-transform:uppercase;">${texto}</a>`;

/** Productos y total, en filas de la tabla principal. */
function filasCompra(a: Aviso, lang: Idioma) {
  const productos = a.lineas.map((l) => `
<tr>
<td valign="top" style="padding:16px 12px 16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#7d600f;white-space:nowrap;">${l.cantidad} ×</td>
<td valign="top" width="100%" style="padding:16px 12px 16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#17181c;">${e(l.titulo)}
${l.detalle ? `<br><span style="${SANS}font-size:13px;line-height:20px;color:#4a4f5a;">${e(l.detalle)}</span>` : ""}
${a.desglose && l.cantidad > 1 ? `<br><span style="${SANS}font-size:13px;line-height:20px;color:#4a4f5a;">${euros(lang, l.precio)}/${tarifas[lang].unidad}</span>` : ""}</td>
<td valign="top" align="right" style="padding:16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#17181c;white-space:nowrap;">${a.desglose ? euros(lang, l.precio * l.cantidad) : ""}</td>
</tr>`).join("");
  const resumen = sumas(a, lang).map(([nombre, importe]) => `
<tr>
<td style="padding:0 0 10px;${SANS}font-size:14px;line-height:20px;color:#fcf7ec;">${nombre}</td>
<td align="right" style="padding:0 0 10px;${SANS}font-size:14px;line-height:20px;color:#fcf7ec;white-space:nowrap;">${importe}</td>
</tr>`).join("");
  const raya = a.desglose ? "padding:14px 0 0;border-top:1px solid #5d5235;" : "";
  return `
<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #17181c;">${productos}
</table>
</td></tr>

<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0e0e11;">
<tr><td style="padding:22px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${resumen}
<tr>
<td style="${raya}${SERIF}font-size:16px;line-height:28px;color:#e8c570;">${a.desglose ? tarifas[lang].total : textos[lang].conTodo}</td>
<td align="right" style="${raya}${SERIF}font-size:24px;line-height:28px;color:#e8c570;white-space:nowrap;">${euros(lang, a.total)}</td>
</tr>
</table>
</td></tr>
</table>
</td></tr>`;
}

const filaEntrega = (c: Cliente, lang: Idioma) => `
<tr><td style="padding:32px 24px 0;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta(textos[lang].entrega)}
<strong style="${SERIF}font-size:18px;line-height:28px;font-weight:normal;">${e(c.nombre)}</strong><br>
${e(c.direccion)}<br>${e(poblacion(c))}<br>${e(c.pais)}
</td></tr>`;

/** `logo` es la dirección de la imagen; sin ella va el nombre escrito. `filas` ya es HTML. */
export function marco(p: { lang: Idioma; logo: string | null; previa: string; antetitulo: string; titulo: string; fecha?: string; filas: string; pie: string }) {
  return `<!DOCTYPE html>
<html lang="${p.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${p.titulo}</title>
</head>
<body style="margin:0;padding:0;background:#f4efe3;">
<div style="display:none;max-height:0;overflow:hidden;">${p.previa}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4efe3;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #e7e2d6;">

<tr><td align="center" style="padding:24px;background:#fcf7ec;border-bottom:1px solid #e8c570;${SERIF}font-size:22px;line-height:28px;color:#7d600f;">
${p.logo ? `<img src="${p.logo}" width="170" alt="${MARCA}" style="display:block;width:170px;height:auto;border:0;">` : MARCA}
</td></tr>

<tr><td style="padding:32px 24px 0;">
${etiqueta(p.antetitulo)}
<h1 style="margin:0;${SERIF}font-size:32px;line-height:38px;font-weight:normal;color:#17181c;">${p.titulo}</h1>
${p.fecha ? `<p style="margin:6px 0 0;${SANS}font-size:14px;line-height:22px;color:#4a4f5a;">${p.fecha}</p>` : ""}
</td></tr>
${p.filas}

<tr><td style="padding:18px 24px;background:#fcf7ec;border-top:1px solid #e7e2d6;${SANS}font-size:12px;line-height:19px;color:#4a4f5a;">${p.pie}</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export const filaDestacada = (html: string) => `
<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding:16px 18px;background:#fcf7ec;border-left:2px solid #e8c570;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${html}
</td></tr></table>
</td></tr>`;

/** El aviso para la tienda, siempre en español. */
export function correoTienda(a: Aviso, logo: string | null): Correo {
  const { cliente: c } = a;
  const unidades = a.lineas.reduce((s, l) => s + l.cantidad, 0);
  const telefono = `tel:${c.telefono.replace(/[^\d+]/g, "")}`;
  const asunto = encodeURIComponent(`Pedido ${a.numero} · ${MARCA}`);
  return {
    asunto: `${a.prueba ? "[PRUEBA] " : ""}Pedido ${a.numero} · ${c.nombre} · ${euros("es", a.total)}`,
    texto: [
      `Pedido ${a.numero}`, "",
      ...(a.prueba ? [PRUEBA, ""] : []),
      ...textoCompra(a, "es"), "",
      c.nombre, c.direccion, poblacion(c), c.pais,
      `Teléfono: ${c.telefono}`, `Correo: ${c.email}`, `Idioma: ${nombreIdioma(a.idioma)}`,
      ...(c.notas ? ["", "Observaciones:", c.notas] : []), "",
      AVISO,
    ].join("\n"),
    html: marco({
      lang: "es", logo,
      previa: `${unidades} ${unidades === 1 ? "unidad" : "unidades"} para ${e(c.localidad)}. Total: ${euros("es", a.total)}`,
      antetitulo: "Nuevo pedido pagado", titulo: `Pedido ${a.numero}`, fecha: fechaDe(a, "es"), pie: AVISO,
      filas: `${a.prueba ? filaDestacada(PRUEBA) : ""}${filasCompra(a, "es")}
${filaEntrega(c, "es")}

<tr><td style="padding:24px 24px 0;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta("Contacto")}
<a href="${e(telefono)}" style="color:#17181c;">${e(c.telefono)}</a><br>
<a href="${e(enlaceCorreo(c.email))}" style="color:#17181c;">${e(c.email)}</a><br>
<span style="color:#4a4f5a;">Idioma: ${e(nombreIdioma(a.idioma))}</span>
</td></tr>
${c.notas ? filaDestacada(`${etiqueta("Observaciones del cliente")}\n${e(c.notas).replace(/\n/g, "<br>")}`) : ""}

<tr><td style="padding:28px 24px 24px;">
${boton("Escribir al cliente", `${enlaceCorreo(c.email)}?subject=${asunto}`, "#0e0e11", "#fcf7ec")}${boton("Llamar", telefono, "#ffffff", "#17181c")}
</td></tr>`,
    }),
  };
}

/** El resumen para quien compra, en su idioma. Sin las observaciones: el correo puede ser de otra
 *  persona, y serían un texto libre que cualquiera podría mandarle desde este buzón. */
export function correoCliente(a: Aviso, logo: string | null): Correo {
  const { cliente: c, idioma: lang } = a;
  const t = textos[lang];
  const pedido = `${t.pedido} ${a.numero}`;
  const cuenta = `${SITIO}/${lang}/account/`;
  return {
    asunto: `${t.recibido} · ${a.numero}`,
    texto: [
      t.gracias, pedido, "",
      t.pago, "",
      ...textoCompra(a, lang), "",
      `${t.entrega}:`, c.nombre, c.direccion, poblacion(c), c.pais, "",
      ...(a.cuentaCreada ? [t.creada] : []), `${t.cuenta}: ${cuenta}`, "",
      t.dudas, "",
      MARCA,
      textoCondiciones(lang),
    ].join("\n"),
    html: marco({
      lang, logo,
      previa: `${pedido}. ${t.conTodo}: ${euros(lang, a.total)}`,
      antetitulo: pedido, titulo: t.gracias, fecha: fechaDe(a, lang), pie: t.dudas + htmlCondiciones(lang),
      filas: `${filaDestacada(t.pago)}${filasCompra(a, lang)}
${filaEntrega(c, lang)}${a.cuentaCreada ? filaDestacada(t.creada) : ""}
<tr><td style="padding:28px 24px 24px;">${boton(t.cuenta, cuenta, "#0e0e11", "#fcf7ec")}</td></tr>`,
    }),
  };
}
