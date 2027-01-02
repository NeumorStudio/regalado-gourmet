import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { CONTACTO, type Idioma } from "./contenido";
import { correoBorrada, correoCodigo } from "./correo-cuenta";
import { type Aviso, type Correo, correoCliente, correoTienda } from "./correo-pedido";
import { correoAcuse, correoDesistimiento } from "./correo-desistimiento";
import type { Desistimiento } from "./pedidos";

type Direccion = { name: string; address: string };

/** Sale del buzón de CORREO_USUARIO. */
async function enviar(de: string, para: string | Direccion, responderA: string | Direccion, crear: (logo: string | null) => Correo) {
  const { CORREO_SERVIDOR, CORREO_USUARIO, CORREO_CLAVE } = process.env;
  if (!CORREO_SERVIDOR || !CORREO_USUARIO || !CORREO_CLAVE) {
    throw new Error("Faltan CORREO_SERVIDOR, CORREO_USUARIO o CORREO_CLAVE");
  }
  const transporte = nodemailer.createTransport({
    host: CORREO_SERVIDOR,
    port: 465,
    secure: true,
    auth: { user: CORREO_USUARIO, pass: CORREO_CLAVE },
  });
  // Va dentro del correo: muchos buzones no cargan imágenes de fuera. Sin logo, el correo sale igual.
  const logo = await readFile(path.join(process.cwd(), "public/marca/logo-correo.png")).catch(() => null);
  const { asunto, texto, html } = crear(logo && "cid:logo");
  await transporte.sendMail({
    from: { name: de, address: CORREO_USUARIO },
    to: para,
    replyTo: responderA,
    subject: asunto,
    text: texto,
    html,
    attachments: logo ? [{ filename: "logo.png", content: logo, cid: "logo", contentDisposition: "inline" }] : [],
  });
}

const tienda = () => process.env.PEDIDOS_PARA || CONTACTO.email;
const comprador = ({ cliente: c }: Aviso): Direccion => ({ name: c.nombre, address: c.email });

/** A la tienda: un cliente desiste. Responder escribe al cliente. */
export const avisarDesistimiento = (d: Desistimiento, lang: Idioma) =>
  enviar("Pedidos web", tienda(), { name: d.nombre, address: d.email }, (logo) => correoDesistimiento(d, lang, logo));

/** El justificante que exige la ley, a quien desiste. Responder escribe a la tienda. */
export const acusarDesistimiento = (d: Desistimiento, lang: Idioma) =>
  enviar("González-Regalado Gourmet", { name: d.nombre, address: d.email }, tienda(), (logo) => correoAcuse(d, lang, logo));

/** A la tienda. Responder escribe al cliente. */
export const avisarPedido = (a: Aviso) =>
  enviar("Pedidos web", tienda(), comprador(a), (logo) => correoTienda(a, logo));

/** A quien compra. Responder escribe a la tienda. */
export const confirmarPedido = (a: Aviso) =>
  enviar("González-Regalado Gourmet", comprador(a), tienda(), (logo) => correoCliente(a, logo));

/** El código para entrar en la cuenta o para borrarla. */
export const mandarCodigo = (email: string, codigo: string, lang: Idioma, para: "entrar" | "borrar") =>
  enviar("González-Regalado Gourmet", email, tienda(), (logo) => correoCodigo(codigo, lang, para, logo));

export const avisarBorrado = (email: string, lang: Idioma) =>
  enviar("González-Regalado Gourmet", email, tienda(), (logo) => correoBorrada(lang, logo));
