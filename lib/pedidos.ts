import "server-only";
import type { Cliente } from "./cliente";
import type { Idioma } from "./contenido";
import { envioGratisDesde, gastosEnvio, type Linea } from "./ventas";

type Nuevo = {
  id: string;
  lang: string;
  cliente: Cliente;
  lineas: (Linea & { descripcion: string })[];
  total: number;
  prueba: boolean;
};

/** Con la clave secreta: solo en el servidor. */
function funcion(nombre: string, cuerpo: unknown) {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY");
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/${nombre}`, {
    method: "POST",
    headers: { apikey: SUPABASE_SECRET_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    cache: "no-store",
  });
}

const errores = { SIN_STOCK: "stock", PRECIO: "precio", DEMASIADOS: "demasiados", CANTIDAD: "datos" } as const;

/** La base comprueba precio y stock, guarda el pedido pendiente de pago y reserva las unidades, todo o nada. */
export async function crearPedido({ id, lang, cliente, lineas, total, prueba }: Nuevo) {
  const r = await funcion("crear_pedido", {
    p: {
      id, idioma: lang, ...cliente, total, prueba,
      envio_gratis_desde: envioGratisDesde,
      gastos_envio: gastosEnvio,
      lineas: lineas.map((l) => ({ producto: l.clave, clave: l.variante, descripcion: l.descripcion, cantidad: l.cantidad })),
    },
  });
  const datos = await r.json();
  if (r.ok) return datos as { numero: number; repetido: boolean };
  const error = errores[datos.message as keyof typeof errores];
  if (error) return { error };
  throw new Error(`Supabase respondió ${r.status}: ${datos.message}`);
}

async function llamar<T>(nombre: string, cuerpo: unknown): Promise<T> {
  const r = await funcion(nombre, cuerpo);
  const texto = await r.text();
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} en ${nombre}: ${texto}`);
  return (texto ? JSON.parse(texto) : null) as T;
}

export const marcarAvisado = (id: string) => llamar<null>("pedido_avisado", { p_id: id });
export const guardarSesion = (id: string, sesion: string) => llamar<null>("pedido_en_pago", { p_id: id, p_sesion: sesion });
/** La de Stripe, solo si el pedido sigue sin pagar. */
export const sesionDe = (id: string) => llamar<string | null>("sesion_de_pedido", { p_id: id });
/** Cancela el pedido si no se ha pagado: las unidades vuelven a la venta. */
export const soltarPedido = (id: string) => llamar<boolean>("soltar_pedido", { p_id: id });

export type Pagado = {
  /** Si la tienda ya ha recibido el correo. */
  avisado: boolean;
  numero: number;
  idioma: Idioma;
  prueba: boolean;
  total: number;
  /** `pais` es el código ISO. */
  cliente: Cliente;
  lineas: (Linea & { descripcion: string; precio: number; iva: number })[];
};
/** Se puede repetir. Falla si lo cobrado no es el total del pedido. */
export const pagarPedido = (id: string, pago: string, total: number) =>
  llamar<Pagado>("pagar_pedido", { p_id: id, p_pago: pago, p_total: total });

export type Desistimiento = {
  id: string;
  /** Fecha y hora de la declaración, en ISO. Si se repite, la de la primera. */
  recibido: string;
  /** Si la tienda ya ha recibido el correo. */
  avisado: boolean;
  nombre: string;
  /** Lo que ha escrito el cliente. Vacío: todo el pedido. */
  productos: string;
  numero: number;
  email: string;
  telefono: string;
  pagado: string;
  estado: string;
  total: number;
  prueba: boolean;
  lineas: { descripcion: string; cantidad: number }[];
};
/** Guarda la declaración si el número y el correo son de un pedido pagado. No cancela ni devuelve nada. */
export const desistirDe = (p: { numero: number; email: string; nombre: string; productos: string; idioma: Idioma; prueba: boolean }) =>
  llamar<Desistimiento | { error: "NO_COINCIDE" | "DEMASIADOS" }>("desistir", { p });
export const marcarDesistimiento = (id: string, avisado: boolean, acusado: boolean) =>
  llamar<null>("desistimiento_enviado", { p_id: id, p_avisado: avisado, p_acusado: acusado });
