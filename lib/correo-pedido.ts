import type { Cliente } from "./cliente";
import { euros, type cuentas } from "./ventas";

export type Aviso = {
  numero: number;
  /** El de la web en la que se ha hecho el pedido. */
  idioma: string;
  cliente: Cliente;
  /** `precio` en céntimos, por unidad y sin IVA. */
  lineas: { titulo: string; detalle: string; cantidad: number; precio: number }[];
  total: number;
  desglose: ReturnType<typeof cuentas> | null;
  fecha?: Date;
};

const precio = (centimos: number) => euros("es", centimos);
const AVISO = "El stock ya está descontado. Si el pedido no sigue adelante, hay que cancelarlo para que las unidades vuelvan a la web.";

const enlaceCorreo = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const nombreIdioma = (codigo: string) =>
  codigo === "nb" ? "Noruego" : mayuscula(new Intl.DisplayNames("es", { type: "language" }).of(codigo) ?? codigo);
const poblacion = (c: Cliente) => `${c.codigo_postal} ${c.localidad}${c.provincia && c.provincia !== c.localidad ? ` (${c.provincia})` : ""}`;

function sumas({ desglose: d }: Aviso): [string, string][] {
  return d ? [
    ["Productos, sin IVA", precio(d.importe)],
    ...d.impuestos.map((i): [string, string] => [`IVA ${i.tipo} %`, precio(i.cuota)]),
    ["Envío", d.portes ? precio(d.portes) : "Gratis"],
  ] : [];
}

export function textoPedido(a: Aviso) {
  const { cliente: c } = a;
  return [
    `Pedido ${a.numero}`,
    "",
    ...a.lineas.map((l) => `${l.cantidad} × ${[l.titulo, l.detalle].filter(Boolean).join(" · ")}${a.desglose ? ` — ${precio(l.precio * l.cantidad)}` : ""}`),
    "",
    ...sumas(a).map(([nombre, importe]) => `${nombre}: ${importe}`),
    `Total con IVA y envío: ${precio(a.total)}`,
    "",
    c.nombre, c.direccion, poblacion(c), c.pais,
    `Teléfono: ${c.telefono}`, `Correo: ${c.email}`, `Idioma: ${nombreIdioma(a.idioma)}`,
    ...(c.notas ? ["", "Observaciones:", c.notas] : []),
    "",
    AVISO,
  ].join("\n");
}

/** Lo que escribe el cliente pasa siempre por aquí antes de entrar en el HTML. */
const e = (texto: string) => texto
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Los programas de correo no cargan hojas de estilo ni las fuentes de la web: tablas, estilos en
// línea y Georgia, que es la fuente de reserva de la web. Los colores son los de `globals.css`.
const SERIF = "font-family:Georgia,'Times New Roman',serif;";
const SANS = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const etiqueta = (texto: string) =>
  `<p style="margin:0 0 10px;${SANS}font-size:11px;line-height:16px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:#7d600f;">${texto}</p>`;
const boton = (texto: string, enlace: string, fondo: string, color: string) =>
  `<a href="${e(enlace)}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 20px;border:1px solid #0e0e11;background:${fondo};color:${color};${SANS}font-size:12px;line-height:16px;font-weight:600;letter-spacing:1px;text-decoration:none;text-transform:uppercase;">${texto}</a>`;

/** `logo` es la dirección de la imagen; sin ella va el nombre escrito. */
export function htmlPedido(a: Aviso, logo: string | null) {
  const { cliente: c } = a;
  const unidades = a.lineas.reduce((s, l) => s + l.cantidad, 0);
  const fecha = mayuscula(new Intl.DateTimeFormat("es", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Madrid" }).format(a.fecha ?? new Date()));
  const asunto = encodeURIComponent(`Pedido ${a.numero} · González-Regalado Gourmet`);

  const productos = a.lineas.map((l) => `
<tr>
<td valign="top" style="padding:16px 12px 16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#7d600f;white-space:nowrap;">${l.cantidad} ×</td>
<td valign="top" width="100%" style="padding:16px 12px 16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#17181c;">${e(l.titulo)}
${l.detalle ? `<br><span style="${SANS}font-size:13px;line-height:20px;color:#4a4f5a;">${e(l.detalle)}</span>` : ""}
${a.desglose && l.cantidad > 1 ? `<br><span style="${SANS}font-size:13px;line-height:20px;color:#4a4f5a;">${precio(l.precio)} la unidad</span>` : ""}</td>
<td valign="top" align="right" style="padding:16px 0;border-bottom:1px solid #e7e2d6;${SERIF}font-size:17px;line-height:24px;color:#17181c;white-space:nowrap;">${a.desglose ? precio(l.precio * l.cantidad) : ""}</td>
</tr>`).join("");

  const resumen = sumas(a).map(([nombre, importe]) => `
<tr>
<td style="padding:0 0 10px;${SANS}font-size:14px;line-height:20px;color:#fcf7ec;">${nombre}</td>
<td align="right" style="padding:0 0 10px;${SANS}font-size:14px;line-height:20px;color:#fcf7ec;white-space:nowrap;">${importe}</td>
</tr>`).join("");

  const raya = a.desglose ? "padding:14px 0 0;border-top:1px solid #5d5235;" : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Pedido ${a.numero}</title>
</head>
<body style="margin:0;padding:0;background:#f4efe3;">
<div style="display:none;max-height:0;overflow:hidden;">${unidades} ${unidades === 1 ? "unidad" : "unidades"} para ${e(c.localidad)}. Total: ${precio(a.total)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4efe3;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #e7e2d6;">

<tr><td align="center" style="padding:24px;background:#fcf7ec;border-bottom:1px solid #e8c570;${SERIF}font-size:22px;line-height:28px;color:#7d600f;">
${logo ? `<img src="${logo}" width="170" alt="González-Regalado Gourmet" style="display:block;width:170px;height:auto;border:0;">` : "González-Regalado Gourmet"}
</td></tr>

<tr><td style="padding:32px 24px 0;">
${etiqueta("Nuevo pedido en la web")}
<h1 style="margin:0;${SERIF}font-size:34px;line-height:40px;font-weight:normal;color:#17181c;">Pedido ${a.numero}</h1>
<p style="margin:6px 0 0;${SANS}font-size:14px;line-height:22px;color:#4a4f5a;">${fecha}</p>
</td></tr>

<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #17181c;">${productos}
</table>
</td></tr>

<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0e0e11;">
<tr><td style="padding:22px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${resumen}
<tr>
<td style="${raya}${SERIF}font-size:16px;line-height:28px;color:#e8c570;">${a.desglose ? "Total" : "Total con IVA y envío"}</td>
<td align="right" style="${raya}${SERIF}font-size:24px;line-height:28px;color:#e8c570;white-space:nowrap;">${precio(a.total)}</td>
</tr>
</table>
</td></tr>
</table>
</td></tr>

<tr><td style="padding:32px 24px 0;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta("Entregar a")}
<strong style="${SERIF}font-size:18px;line-height:28px;font-weight:normal;">${e(c.nombre)}</strong><br>
${e(c.direccion)}<br>${e(poblacion(c))}<br>${e(c.pais)}
</td></tr>

<tr><td style="padding:24px 24px 0;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta("Contacto")}
<a href="tel:${e(c.telefono.replace(/[^\d+]/g, ""))}" style="color:#17181c;">${e(c.telefono)}</a><br>
<a href="${e(enlaceCorreo(c.email))}" style="color:#17181c;">${e(c.email)}</a><br>
<span style="color:#4a4f5a;">Idioma: ${e(nombreIdioma(a.idioma))}</span>
</td></tr>
${c.notas ? `
<tr><td style="padding:24px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding:16px 18px;background:#fcf7ec;border-left:2px solid #e8c570;${SANS}font-size:15px;line-height:24px;color:#17181c;word-break:break-word;">
${etiqueta("Observaciones del cliente")}
${e(c.notas).replace(/\n/g, "<br>")}
</td></tr></table>
</td></tr>` : ""}

<tr><td style="padding:28px 24px 24px;">
${boton("Escribir al cliente", `${enlaceCorreo(c.email)}?subject=${asunto}`, "#0e0e11", "#fcf7ec")}${boton("Llamar", `tel:${c.telefono.replace(/[^\d+]/g, "")}`, "#ffffff", "#17181c")}
</td></tr>

<tr><td style="padding:18px 24px;background:#fcf7ec;border-top:1px solid #e7e2d6;${SANS}font-size:12px;line-height:19px;color:#4a4f5a;">${AVISO}</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}
