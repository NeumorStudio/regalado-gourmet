import "server-only";
import type { Cliente } from "./cliente";
import { envioGratisDesde, gastosEnvio, type Linea } from "./ventas";

type Nuevo = {
  id: string;
  lang: string;
  cliente: Cliente;
  lineas: (Linea & { descripcion: string })[];
  total: number;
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

/** La base comprueba precio y stock, guarda el pedido y descuenta las unidades, todo o nada. */
export async function crearPedido({ id, lang, cliente, lineas, total }: Nuevo) {
  const r = await funcion("crear_pedido", {
    p: {
      id, idioma: lang, ...cliente, total,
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

export async function marcarAvisado(id: string) {
  const r = await funcion("pedido_avisado", { p_id: id });
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} al marcar el aviso`);
}
