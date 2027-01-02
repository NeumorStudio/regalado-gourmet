import { textosDesistir } from "@/app/[lang]/withdrawal/textos-desistir";
import { type Idioma, ruta, SITIO, titular } from "./contenido";
import { type Correo, e, enlaceCorreo, etiqueta, filaDestacada, marco, MARCA, nombreIdioma, SERIF } from "./correo-pedido";
import type { Desistimiento } from "./pedidos";
import { euros } from "./ventas";

/** Con segundos y huso horario: es la hora que cuenta para el plazo. */
export const fechaHora = (iso: string, lang: Idioma) =>
  new Intl.DateTimeFormat(lang, { dateStyle: "full", timeStyle: "long", timeZone: "Europe/Madrid" }).format(new Date(iso));
const dia = (fecha: Date) => new Intl.DateTimeFormat("es", { dateStyle: "long", timeZone: "Europe/Madrid" }).format(fecha);

const lista = (datos: [string, string][]) => `
<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #17181c;">${datos.map(([nombre, valor]) => `
<tr><td style="padding:14px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta(e(nombre))}${e(valor).replace(/\n/g, "<br>")}
</td></tr>`).join("")}
</table>
</td></tr>`;
const hueco = `
<tr><td style="padding:0 0 32px;font-size:0;line-height:0;">&nbsp;</td></tr>`;
const enTexto = (datos: [string, string][]) => datos.map(([nombre, valor]) => `${nombre}: ${valor}`);

/** El justificante: qué ha declarado el cliente, con fecha y hora (art. 106 bis.4). En su idioma. */
export function correoAcuse(d: Desistimiento, lang: Idioma, logo: string | null): Correo {
  const t = textosDesistir[lang];
  const fecha = fechaHora(d.recibido, lang);
  const terminos = SITIO + ruta(lang, "terms");
  const datos: [string, string][] = [
    [t.declaracion, t.desisto],
    [t.pedido, String(d.numero)],
    [t.productos, d.productos || t.todo],
    [t.nombre, d.nombre],
    [t.email, d.email],
    [t.fecha, fecha],
  ];
  return {
    asunto: `${t.recibido} · ${t.pedido} ${d.numero}`,
    texto: [t.recibido, "", ...enTexto(datos), "", t.justificante, terminos, "", t.dudas, "", MARCA].join("\n"),
    html: marco({
      lang, logo, previa: `${t.pedido} ${d.numero}. ${fecha}`,
      antetitulo: `${t.pedido} ${d.numero}`, titulo: t.recibido, fecha, pie: t.dudas,
      filas: `${filaDestacada(`${t.justificante}<br><a href="${terminos}" style="color:#7d600f;">${titular(lang, "terms")}</a>`)}${lista(datos)}${hueco}`,
    }),
  };
}

/** El aviso a la tienda, siempre en español. Lo que cuenta de la ley es lo que dicen los Términos, apartado 7. */
export function correoDesistimiento(d: Desistimiento, lang: Idioma, logo: string | null): Correo {
  const fecha = fechaHora(d.recibido, "es");
  const limite = new Date(d.recibido);
  limite.setUTCDate(limite.getUTCDate() + 14);
  const datos: [string, string][] = [
    ["Desiste de", d.productos || "Todo el pedido"],
    ["Contenido del pedido", d.lineas.map((l) => `${l.cantidad} × ${l.descripcion}`).join("\n")],
    ["Total pagado", `${euros("es", d.total)}, el ${dia(new Date(d.pagado))}`],
    ["Cliente", `${d.nombre}\n${d.email}\n${d.telefono}\nIdioma: ${nombreIdioma(lang)}`],
  ];
  const pasos = [
    "La web no ha cancelado el pedido ni ha devuelto dinero. Solo le manda al cliente un justificante por correo.",
    "Comprueba que han pasado como mucho 14 días naturales desde que recibió el pedido y que los productos no están excluidos: los que se estropean o caducan pronto porque necesitan frío, y los precintados que ya se han abierto y no se pueden devolver por higiene o salud (Términos, apartado 7).",
    `Si procede, el reembolso es como máximo el ${dia(limite)}. Puedes esperar a recibir los productos o una prueba de que los ha enviado.`,
    "Devuelve el dinero en Stripe y cancela el pedido: son dos pasos. Al cancelarlo, todas sus unidades vuelven a la web; si alguna no se puede volver a vender, hay que quitarla del stock.",
  ];
  const aviso = [
    ...(d.prueba ? ["Pedido de prueba: no se ha cobrado dinero de verdad."] : []),
    ...(d.estado === "cancelado" ? ["Este pedido ya estaba cancelado."] : []),
  ];
  return {
    asunto: `${d.prueba ? "[PRUEBA] " : ""}Desistimiento del pedido ${d.numero} · ${d.nombre}`,
    texto: [`Desistimiento del pedido ${d.numero}`, fecha, "", ...aviso, ...enTexto(datos), "", "Qué hacer:", ...pasos.map((p) => `- ${p}`)].join("\n"),
    html: marco({
      lang: "es", logo, previa: `${e(d.nombre)} desiste del pedido ${d.numero}`,
      antetitulo: "Desistimiento", titulo: `Pedido ${d.numero}`, fecha,
      pie: `Responder a este correo escribe al cliente: <a href="${e(enlaceCorreo(d.email))}" style="color:#7d600f;">${e(d.email)}</a>`,
      filas: `${aviso.length ? filaDestacada(aviso.join("<br>")) : ""}${lista(datos)}${filaDestacada(`${etiqueta("Qué hacer")}\n${pasos.map((p) => `• ${p}`).join("<br>")}`)}${hueco}`,
    }),
  };
}
