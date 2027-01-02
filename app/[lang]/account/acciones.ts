"use server";

import { detallar } from "@/lib/articulos";
import { esEmail, limpiarCliente, revisarCliente, type Cliente, type Errores } from "@/lib/cliente";
import { esIdioma, type Idioma } from "@/lib/contenido";
import { avisarBorrado, mandarCodigo } from "@/lib/correo";
import * as cuentas from "@/lib/cuenta";
import { esPrueba } from "@/lib/pago";
import { nombrePais, seEnviaA, telefonoInternacional } from "@/lib/paises";

export type Problema = "email" | "codigo" | "demasiados" | "sesion" | "datos" | "fallo";
export type Resultado = { error: Problema; campos?: Errores } | null;
export type Vista = {
  email: string;
  /** Lo guardado o, si aún no ha guardado nada, lo de su último pedido. */
  datos: cuentas.Datos | null;
  pedidos: {
    numero: number;
    fecha: string;
    estado: "pagado" | "enviado" | "cancelado";
    envio: number;
    total: number;
    /** Nombre, dirección, población y país. */
    entrega: string[];
    lineas: { titulo: string; detalle: string; cantidad: number; precio: number }[];
  }[];
};

const idioma = (lang: unknown): Idioma => (typeof lang === "string" && esIdioma(lang) ? lang : "es");
/** Al copiarlo del correo puede traer espacios. */
const limpiarCodigo = (codigo: unknown) => String(codigo).replace(/\D/g, "");
const CODIGO = /^\d{6,10}$/;

function fallo(que: string, e: unknown): { error: "fallo" } {
  console.error(`${que}:`, e);
  return { error: "fallo" };
}

/** La cuenta, con los pedidos de verdad; con las claves de prueba de Stripe, los de prueba. */
async function leer() {
  const c = await cuentas.leerCuenta();
  if (!c) return null;
  const pedidos = c.pedidos.filter((p) => p.prueba === esPrueba());
  return { ...c, pedidos, datos: c.datos ?? pedidos[0]?.entrega ?? null };
}

/** Responde igual exista o no la cuenta. `web` es una casilla invisible: solo la rellenan los robots. */
export async function pedirCodigo(p: { email: string; lang: string; web: string }): Promise<Resultado> {
  const email = String(p?.email).trim().toLowerCase();
  if (!esEmail(email) || p.web) return { error: "email" };
  try {
    const codigo = await cuentas.generarCodigo(email);
    if (!codigo) return { error: "demasiados" };
    await mandarCodigo(email, codigo, idioma(p.lang), "entrar");
    return null;
  } catch (e) {
    return fallo("No se ha podido mandar el código", e);
  }
}

export async function entrar(p: { email: string; codigo: string; recordar: boolean }): Promise<Resultado> {
  const email = String(p?.email).trim().toLowerCase();
  const codigo = limpiarCodigo(p?.codigo);
  if (!esEmail(email) || !CODIGO.test(codigo)) return { error: "codigo" };
  try {
    const error = await cuentas.abrirSesion(email, codigo, p.recordar === true);
    return error && { error };
  } catch (e) {
    return fallo("No se ha podido entrar", e);
  }
}

/** Null si no ha entrado. */
export async function verCuenta(lang: string): Promise<Vista | { error: "fallo" } | null> {
  const l = idioma(lang);
  try {
    const c = await leer();
    if (!c) return null;
    const fecha = new Intl.DateTimeFormat(l, { dateStyle: "long", timeZone: "Europe/Madrid" });
    return {
      email: c.email,
      datos: c.datos,
      pedidos: await Promise.all(c.pedidos.map(async ({ numero, pagado, estado, envio, total, entrega: e, lineas }) => ({
        numero, estado, envio, total,
        fecha: fecha.format(new Date(pagado)),
        entrega: [e.nombre, e.direccion, `${e.codigo_postal} ${e.localidad}${e.provincia && e.provincia !== e.localidad ? ` (${e.provincia})` : ""}`, nombrePais(e.pais, l)],
        lineas: (await detallar(lineas, l)).map(({ titulo, detalle, cantidad, precio }) => ({ titulo, detalle, cantidad, precio })),
      }))),
    };
  } catch (e) {
    return fallo("No se ha podido leer la cuenta", e);
  }
}

/** Para rellenar el carrito. Si algo falla, se compra como invitado. */
export async function misDatos(): Promise<{ email: string; datos: cuentas.Datos | null } | null> {
  try {
    const c = await leer();
    return c && { email: c.email, datos: c.datos };
  } catch (e) {
    console.error("No se han podido leer los datos de la cuenta:", e);
    return null;
  }
}

export async function guardar(p: { datos: Partial<Cliente>; prefijo: string }): Promise<Resultado> {
  const { email: _, notas: __, ...datos } = limpiarCliente(p?.datos);
  const { email: ___, ...campos } = revisarCliente({ ...datos, email: "", notas: "" });
  if (!campos.pais && !seEnviaA(datos.pais)) campos.pais = "raro";
  const telefono = telefonoInternacional(datos.telefono, String(p?.prefijo));
  if (!telefono && !campos.telefono) campos.telefono = "telefono";
  if (!telefono || Object.keys(campos).length) return { error: "datos", campos };
  try {
    return await cuentas.guardarDatos({ ...datos, telefono }) ? null : { error: "sesion" };
  } catch (e) {
    return fallo("No se han podido guardar los datos", e);
  }
}

export async function salir(): Promise<void> {
  await cuentas.cerrarSesion();
}

/** El código para borrar va siempre al correo de la cuenta, no al que diga el navegador. */
export async function pedirBorrado(lang: string): Promise<Resultado> {
  try {
    const c = await cuentas.leerCuenta();
    if (!c) return { error: "sesion" };
    const codigo = await cuentas.generarCodigo(c.email);
    if (!codigo) return { error: "demasiados" };
    await mandarCodigo(c.email, codigo, idioma(lang), "borrar");
    return null;
  } catch (e) {
    return fallo("No se ha podido mandar el código para borrar la cuenta", e);
  }
}

export async function borrar(p: { codigo: string; lang: string }): Promise<Resultado> {
  const codigo = limpiarCodigo(p?.codigo);
  if (!CODIGO.test(codigo)) return { error: "codigo" };
  try {
    const c = await cuentas.leerCuenta();
    if (!c) return { error: "sesion" };
    const error = await cuentas.borrarCuenta(c, codigo);
    if (error) return { error };
    await avisarBorrado(c.email, idioma(p.lang)).catch((e) => console.error("Cuenta borrada, pero el aviso no ha salido:", e));
    return null;
  } catch (e) {
    return fallo("No se ha podido borrar la cuenta", e);
  }
}
