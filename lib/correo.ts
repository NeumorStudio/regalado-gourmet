import "server-only";
import nodemailer from "nodemailer";
import { CONTACTO } from "./contenido";
import type { Cliente } from "./cliente";
import { euros, type Linea } from "./ventas";

type Aviso = {
  numero: number;
  idioma: string;
  cliente: Cliente;
  lineas: (Linea & { descripcion: string })[];
  total: number;
};

/** Sale del buzón de CORREO_USUARIO. Responder escribe al cliente. */
export async function avisarPedido({ numero, idioma, cliente: c, lineas, total }: Aviso) {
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
  await transporte.sendMail({
    from: { name: "Pedidos web", address: CORREO_USUARIO },
    to: PEDIDOS_PARA || CONTACTO.email,
    replyTo: { name: c.nombre, address: c.email },
    subject: `Pedido ${numero} · ${c.nombre} · ${euros("es", total)}`,
    text: [
      `Pedido ${numero}`,
      "",
      ...lineas.map((l) => `${l.cantidad} × ${l.descripcion}`),
      "",
      `Total con IVA y envío: ${euros("es", total)}`,
      "",
      c.nombre, c.direccion, `${c.codigo_postal} ${c.localidad}${c.provincia ? ` (${c.provincia})` : ""}`, c.pais,
      `Teléfono: ${c.telefono}`, `Correo: ${c.email}`, `Idioma: ${idioma}`,
      ...(c.notas ? ["", "Notas:", c.notas] : []),
      "",
      "El stock ya está descontado. Si el pedido no sigue adelante, hay que cancelarlo para que las unidades vuelvan a la web.",
    ].join("\n"),
  });
}
