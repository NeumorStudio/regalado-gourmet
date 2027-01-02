import "server-only";
import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { Cliente } from "./cliente";
import type { Linea } from "./ventas";

/**
 * Cuentas de cliente. Supabase guarda los usuarios y comprueba los códigos; los correos los manda la web.
 * Salvo `crearCuenta`, solo se puede llamar desde acciones de servidor: renovar la sesión escribe cookies, y al pintar una página no se puede.
 */

/** Lo que se guarda para no reescribirlo en el carrito. */
export type Datos = Omit<Cliente, "email" | "notas">;
export type Cuenta = {
  id: string;
  email: string;
  datos: Datos | null;
  /** Solo los pagados, del más nuevo al más viejo. */
  pedidos: {
    numero: number;
    pagado: string;
    estado: "pagado" | "enviado" | "cancelado";
    prueba: boolean;
    envio: number;
    total: number;
    entrega: Datos;
    lineas: (Linea & { descripcion: string; precio: number; iva: number })[];
  }[];
};
type Sesion = { access_token: string; refresh_token: string; user: { id: string } };

const ACCESO = "gr_acceso";
const RENOVAR = "gr_renovar";
/** La única que lee el navegador, y no lleva datos: evita preguntar al servidor por quien no ha entrado. */
const MARCA = "gr_cuenta";
/** Lo que vale la marca cuando el cliente ha pedido que la sesión dure. */
const LARGA = "30";
const TERMINADA = new Set(["validation_failed", "refresh_token_not_found", "refresh_token_already_used", "session_not_found", "session_expired", "user_not_found", "user_banned"]);
/** Sin entrar, hasta que hay que pedir otro código. Solo si el cliente lo elige: una sesión que sobrevive al navegador necesita su permiso. */
const DURACION = 30 * 24 * 60 * 60;

function entorno() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !SUPABASE_SECRET_KEY) {
    throw new Error("Faltan SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY o SUPABASE_SECRET_KEY");
  }
  return { url: SUPABASE_URL, publica: SUPABASE_PUBLISHABLE_KEY, secreta: SUPABASE_SECRET_KEY };
}

async function ip() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
}

/** Con `token`, en nombre del cliente y con sus permisos; sin él, con la clave secreta. */
async function llamar(ruta: string, { cuerpo, token, metodo = "POST" }: { cuerpo?: unknown; token?: string; metodo?: string } = {}) {
  const { url, publica, secreta } = entorno();
  const visitante = await ip();
  const r = await fetch(url + ruta, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { apikey: publica, Authorization: `Bearer ${token}` } : { apikey: secreta }),
      // Los límites de Supabase van por IP: sin esto, todos los clientes serían el mismo.
      ...(!token && visitante ? { "Sb-Forwarded-For": visitante } : {}),
    },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (r.status >= 500) throw new Error(`Supabase respondió ${r.status} en ${ruta}`);
  return r;
}

async function exigir(ruta: string, opciones?: Parameters<typeof llamar>[1]) {
  const r = await llamar(ruta, opciones);
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} en ${ruta}: ${await r.text()}`);
  return r;
}

/** Correo e IP se apuntan resumidos: para contar no hace falta saber cuáles son. */
const resumir = (texto: string) => createHmac("sha256", entorno().secreta).update(`codigo:${texto}`).digest("hex");

async function permitido(tipo: "envio" | "intento", email: string) {
  const r = await exigir("/rest/v1/rpc/permitir_codigo", {
    cuerpo: { p_tipo: tipo, p_correo: resumir(email), p_ip: resumir(await ip()) },
  });
  return (await r.json()) === true;
}

/** Un código nuevo para ese correo, o null si ha pedido demasiados. Supabase no manda nada, y crea el usuario si no existe. */
export async function generarCodigo(email: string): Promise<string | null> {
  if (!await permitido("envio", email)) return null;
  const r = await exigir("/auth/v1/admin/generate_link", { cuerpo: { type: "magiclink", email } });
  const { email_otp } = await r.json();
  if (!email_otp) throw new Error("Supabase no ha devuelto el código");
  return email_otp;
}

/**
 * La cuenta que pidió al hacer un pedido, ya pagado. False si ese correo ya tenía una: no se toca.
 * Con `invite` Supabase tampoco manda nada, y el correo sigue sin verificar hasta que entre con un código.
 * La dirección no se guarda aparte: mientras no guarde otra, `mi_cuenta` da la de su último pedido.
 */
export async function crearCuenta(email: string): Promise<boolean> {
  const r = await llamar("/auth/v1/admin/generate_link", { cuerpo: { type: "invite", email } });
  if (r.ok) return true;
  const { error_code } = await r.json().catch(() => ({}));
  if (error_code === "email_exists") return false;
  throw new Error(`Supabase respondió ${r.status} al crear la cuenta: ${error_code}`);
}

async function comprobar(email: string, codigo: string): Promise<Sesion | "codigo" | "demasiados"> {
  if (!await permitido("intento", email)) return "demasiados";
  const r = await llamar("/auth/v1/verify", { cuerpo: { type: "email", email, token: codigo } });
  if (r.ok) return r.json();
  return r.status === 429 ? "demasiados" : "codigo";
}

async function recordar(s: Sesion, larga: boolean) {
  const c = await cookies();
  // Sin `maxAge`, el navegador las borra al cerrarse.
  const comun = { secure: true, sameSite: "lax", path: "/", ...(larga && { maxAge: DURACION }) } as const;
  c.set(ACCESO, s.access_token, { ...comun, httpOnly: true });
  c.set(RENOVAR, s.refresh_token, { ...comun, httpOnly: true });
  c.set(MARCA, larga ? LARGA : "1", comun);
}

/** Si al permiso le queda más de un minuto. Lo comprueba la base; aquí solo se evita una llamada que va a fallar. */
function vale(token: string) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).exp * 1000 > Date.now() + 60_000;
  } catch {
    return false;
  }
}

async function olvidar() {
  const c = await cookies();
  for (const nombre of [ACCESO, RENOVAR, MARCA]) c.delete(nombre);
}

/** El permiso para hablar con la base en nombre del cliente, renovado si hace falta. Null si no ha entrado. */
async function acceso(): Promise<string | null> {
  const c = await cookies();
  const vigente = c.get(ACCESO)?.value;
  if (vigente && vale(vigente)) return vigente;
  const renovar = c.get(RENOVAR)?.value;
  if (renovar) {
    const r = await llamar("/auth/v1/token?grant_type=refresh_token", { cuerpo: { refresh_token: renovar } });
    if (r.ok) {
      const s: Sesion = await r.json();
      await recordar(s, c.get(MARCA)?.value === LARGA);
      return s.access_token;
    }
    // Solo se cierra si la sesión ha terminado de verdad. Un fallo pasajero la conserva.
    const { error_code } = await r.json().catch(() => ({}));
    if (!TERMINADA.has(error_code)) throw new Error(`Supabase respondió ${r.status} al renovar la sesión: ${error_code}`);
  }
  if (renovar || c.has(MARCA)) await olvidar();
  return null;
}

/** Una función de la base en nombre del cliente. Null si no ha entrado. Si el permiso ya no vale, lo renueva una vez. */
async function comoCliente(funcion: string, cuerpo: unknown) {
  for (const ultimo of [false, true]) {
    const token = await acceso();
    if (!token) return null;
    const r = await llamar(`/rest/v1/rpc/${funcion}`, { cuerpo, token });
    if (r.status !== 401) return r;
    if (ultimo) await olvidar();
    else (await cookies()).delete(ACCESO);
  }
  return null;
}

/** Entra con el código del correo. Devuelve por qué no, o null si ha entrado. */
export async function abrirSesion(email: string, codigo: string, larga: boolean) {
  const s = await comprobar(email, codigo);
  if (typeof s === "string") return s;
  await recordar(s, larga);
  return null;
}

/** Null si no ha entrado, si la sesión ya no vale o si la cuenta ya no existe. */
export async function leerCuenta(): Promise<Cuenta | null> {
  const r = await comoCliente("mi_cuenta", {});
  if (!r) return null;
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} en mi_cuenta: ${await r.text()}`);
  const cuenta: Cuenta | null = await r.json();
  if (!cuenta) await olvidar();
  return cuenta;
}

/** False si la sesión ya no vale. */
export async function guardarDatos(datos: Datos): Promise<boolean> {
  const r = await comoCliente("guardar_mis_datos", { p: datos });
  if (!r) return false;
  if (r.ok) return true;
  const error = await r.text();
  if (!error.includes("SIN_SESION")) throw new Error(`Supabase respondió ${r.status} en guardar_mis_datos: ${error}`);
  await olvidar();
  return false;
}

/** Cierra la sesión en este navegador, aunque Supabase no responda. */
export async function cerrarSesion() {
  try {
    const token = await acceso();
    if (token) await llamar("/auth/v1/logout?scope=local", { token });
  } catch (e) {
    console.error("La sesión se ha cerrado solo en el navegador:", e);
  }
  await olvidar();
}

/** Borra el usuario y sus datos guardados; los pedidos se quedan. Pide un código recién enviado a su correo. */
export async function borrarCuenta({ id, email }: Cuenta, codigo: string) {
  const s = await comprobar(email, codigo);
  if (typeof s === "string") return s;
  if (s.user.id !== id) throw new Error("El código es de otra cuenta");
  await exigir(`/auth/v1/admin/users/${id}`, { metodo: "DELETE" });
  await olvidar();
  return null;
}
