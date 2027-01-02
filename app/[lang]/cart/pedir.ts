"use server";

import { revalidateTag, updateTag } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { detallar } from "@/lib/articulos";
import { limpiarCliente, revisarCliente, type Cliente, type Errores } from "@/lib/cliente";
import { esIdioma, type Idioma } from "@/lib/contenido";
import { abrirPago, esPrueba, stripe } from "@/lib/pago";
import { seEnviaA, telefonoInternacional } from "@/lib/paises";
import { crearPedido, guardarSesion, sesionDe, soltarPedido } from "@/lib/pedidos";
import { ETIQUETA_PRECIOS } from "@/lib/precios";
import { cuentas, type Linea } from "@/lib/ventas";
import { textosPedido } from "./textos-pedido";

export type Solicitud = {
  id: string;
  lang: string;
  cliente: Cliente;
  /** País del prefijo del teléfono, en código ISO. */
  prefijo: string;
  /** Si al pagar se le crea una cuenta con ese correo. */
  cuenta: boolean;
  lineas: Linea[];
  /** El total que ha visto el cliente, en céntimos. Si ya no es ese, no se guarda. */
  total: number;
  /** Casilla invisible: solo la rellenan los robots. */
  web: string;
};
export type Respuesta =
  /** La página de pago. */
  | { url: string }
  | { error: "datos"; campos?: Errores }
  | { error: "stock" | "precio" | "demasiados" | "fallo" };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Lo que llega aquí puede venir de cualquiera, no solo del formulario. */
function limpiar(s: Solicitud): (Solicitud & { lang: Idioma }) | null {
  if (!s || typeof s !== "object" || !UUID.test(String(s.id))) return null;
  const lang = String(s.lang);
  if (!esIdioma(lang)) return null;
  if (!Number.isSafeInteger(s.total) || !Array.isArray(s.lineas) || !s.lineas.length || s.lineas.length > 50) return null;
  const lineas = s.lineas.map((l) => ({ clave: String(l?.clave), variante: String(l?.variante), cantidad: l?.cantidad }));
  if (lineas.some((l) => !Number.isSafeInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > 10000)) return null;
  return { ...s, lang, prefijo: String(s.prefijo), cuenta: s.cuenta === true, lineas, cliente: limpiarCliente(s.cliente) };
}

export async function pedir(solicitud: Solicitud): Promise<Respuesta> {
  const s = limpiar(solicitud);
  if (!s || s.web) return { error: "datos" };
  const campos = revisarCliente(s.cliente);
  if (!campos.pais && !seEnviaA(s.cliente.pais)) campos.pais = "raro";
  const telefono = telefonoInternacional(s.cliente.telefono, s.prefijo);
  if (!telefono && !campos.telefono) campos.telefono = "telefono";
  if (!telefono || Object.keys(campos).length) return { error: "datos", campos };
  const cliente: Cliente = { ...s.cliente, telefono };
  try {
    const lineas = await detallar(s.lineas, "es");
    const r = await crearPedido({ ...s, cliente, lineas, prueba: esPrueba() });
    if ("error" in r) {
      // Lo que ve el cliente se ha quedado viejo.
      updateTag(ETIQUETA_PRECIOS);
      return r;
    }
    try {
      const url = r.repetido ? await paginaAbierta(s.id) : await cobrar(s, r.numero);
      // Después de responder: si no, el carrito se vaciaría a la vista antes de salir hacia Stripe.
      after(() => revalidateTag(ETIQUETA_PRECIOS, { expire: 0 }));
      return { url };
    } catch (e) {
      await soltarPedido(s.id);
      updateTag(ETIQUETA_PRECIOS);
      throw e;
    }
  } catch (e) {
    console.error("No se ha podido abrir el pago:", e);
    return { error: "fallo" };
  }
}

async function cobrar(s: Solicitud & { lang: Idioma }, numero: number) {
  const [lineas, h] = await Promise.all([detallar(s.lineas, s.lang), headers()]);
  const { portes, total } = cuentas(lineas);
  // La base ya ha dado por bueno `s.total`. Si los precios de aquí se han quedado viejos, no se cobra otra cosa.
  if (total !== s.total) throw new Error(`Pedido ${numero}: el total de la web es ${total} y el del pedido, ${s.total}`);
  const host = h.get("host");
  const { sesion, url } = await abrirPago({
    id: s.id, numero, lang: s.lang, email: s.cliente.email, cuenta: s.cuenta, lineas,
    portes,
    envio: textosPedido[s.lang].envio,
    origen: `${host?.startsWith("localhost") ? "http" : "https"}://${host}`,
  });
  await guardarSesion(s.id, sesion);
  return url;
}

/** El mismo pedido otra vez, porque la respuesta no llegó: la página de pago que ya tenía. */
async function paginaAbierta(id: string) {
  const sesion = await sesionDe(id);
  const url = sesion && (await stripe().checkout.sessions.retrieve(sesion)).url;
  if (!url) throw new Error(`El pedido ${id} ya no se puede pagar`);
  return url;
}

/** Al volver de Stripe sin pagar: cierra la página de pago y devuelve las unidades. */
export async function dejarPago(id: string): Promise<void> {
  if (!UUID.test(String(id))) return;
  try {
    const sesion = await sesionDe(id);
    if (!sesion) return;
    const { status } = await stripe().checkout.sessions.retrieve(sesion);
    // Si se paga justo ahora, `expire` falla y el pedido se queda como está.
    if (status === "open") await stripe().checkout.sessions.expire(sesion);
    if (status !== "complete") await soltarPedido(id);
    updateTag(ETIQUETA_PRECIOS);
  } catch (e) {
    console.error(`No se ha podido soltar el pedido ${id}; lo hará Stripe al caducar:`, e);
  }
}

/** Al volver de Stripe después de pagar: el número del pedido, o null si la sesión no está completa. */
export async function pedidoPagado(sesion: string): Promise<number | null> {
  if (!/^cs_\w+$/.test(String(sesion))) return null;
  try {
    const { status, metadata } = await stripe().checkout.sessions.retrieve(sesion);
    return status === "complete" ? Number(metadata?.numero) || null : null;
  } catch (e) {
    console.error("No se ha podido leer el pago:", e);
    return null;
  }
}
