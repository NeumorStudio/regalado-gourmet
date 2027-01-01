import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { CONTACTO } from "./contenido";
import { type Aviso, htmlPedido, textoPedido } from "./correo-pedido";
import { euros } from "./ventas";

/** Sale del buzón de CORREO_USUARIO. Responder escribe al cliente. */
export async function avisarPedido(aviso: Aviso) {
  const { CORREO_SERVIDOR, CORREO_USUARIO, CORREO_CLAVE, PEDIDOS_PARA } = process.env;
  if (!CORREO_SERVIDOR || !CORREO_USUARIO || !CORREO_CLAVE) {
    throw new Error("Faltan CORREO_SERVIDOR, CORREO_USUARIO o CORREO_CLAVE");
  }
  const transporte = nodemailer.createTransport({
    host: CORREO_SERVIDOR,
    port: 465,
    secure: true,
    auth: { user: CORREO_USUARIO, pass: CORREO_CLAVE },
  });
  // Va dentro del correo: muchos buzones no cargan imágenes de fuera. Sin logo, el aviso sale igual.
  const logo = await readFile(path.join(process.cwd(), "public/marca/logo-correo.png")).catch(() => null);
  const { numero, cliente: c, total } = aviso;
  await transporte.sendMail({
    from: { name: "Pedidos web", address: CORREO_USUARIO },
    to: PEDIDOS_PARA || CONTACTO.email,
    replyTo: { name: c.nombre, address: c.email },
    subject: `Pedido ${numero} · ${c.nombre} · ${euros("es", total)}`,
    text: textoPedido(aviso),
    html: htmlPedido(aviso, logo && "cid:logo"),
    attachments: logo ? [{ filename: "logo.png", content: logo, cid: "logo", contentDisposition: "inline" }] : [],
  });
}
