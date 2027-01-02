import { textosDesistir } from "@/app/[lang]/withdrawal/textos-desistir";
import { cuerpo, type Idioma, ruta, SITIO, titular } from "./contenido";
import { e } from "./correo-pedido";

// La confirmación tiene que llevar las condiciones dentro, no solo un enlace: un enlace no es «soporte
// duradero» (art. 98.7 de la Ley de Consumidores). Salen de content/, las mismas que enseña la web.
const absoluta = (href: string) => new URL(href, SITIO).href;

export function textoCondiciones(lang: Idioma) {
  const t = textosDesistir[lang];
  return [
    "", "", t.condiciones.toUpperCase(), "",
    t.plazo,
    `${t.enlace}: ${SITIO}${ruta(lang, "withdrawal")}`, "",
    `${titular(lang, "terms")}: ${SITIO}${ruta(lang, "terms")}`, "",
    ...cuerpo(lang, "terms").flatMap((b) =>
      b.tipo === "li" ? [`- ${b.texto}`]
        : b.tipo === "a" && b.href ? [`${b.texto}: ${absoluta(b.href)}`, ""]
          : b.tipo === "p" ? [b.texto, ""] : ["", b.texto, ""]),
  ].join("\n");
}

/** Letra pequeña del pie: hereda la fuente, el tamaño y el color de `marco`. */
export function htmlCondiciones(lang: Idioma) {
  const t = textosDesistir[lang];
  const enlace = (texto: string, href: string) => `<a href="${e(href)}" style="color:#7d600f;">${e(texto)}</a>`;
  const titulo = (texto: string) => `<strong style="display:block;margin:16px 0 4px;color:#17181c;">${e(texto)}</strong>`;
  return `
<div style="margin:18px 0 0;padding:2px 0 0;border-top:1px solid #e7e2d6;">
${titulo(t.condiciones)}
${e(t.plazo)} ${enlace(t.enlace, SITIO + ruta(lang, "withdrawal"))}.
${titulo(titular(lang, "terms"))}
${enlace(SITIO + ruta(lang, "terms"), SITIO + ruta(lang, "terms"))}
${cuerpo(lang, "terms").map((b) =>
    b.tipo === "h2" || b.tipo === "h3" ? titulo(b.texto)
      : `<div style="margin:0 0 6px;${b.tipo === "li" ? "padding-left:12px;" : ""}">${b.tipo === "li" ? "• " : ""}${b.tipo === "a" && b.href ? enlace(b.texto, absoluta(b.href)) : e(b.texto)}</div>`).join("\n")}
</div>`;
}
