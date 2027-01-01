type Fila = {
  producto: string;
  clave: string;
  pvp_centimos: number;
  iva_porcentaje: number;
  stock_unidades: number;
};

/** Para pedir los datos otra vez en cuanto un pedido cambia el stock. */
export const ETIQUETA_PRECIOS = "precios";

/**
 * Precio (con IVA), tipo de IVA y stock de lo que está a la venta, desde Supabase.
 * Pasado un minuto, la siguiente visita pide los datos nuevos y la que viene detrás ya los ve.
 *
 * Si la base no responde se lanza el error a propósito: Next sigue sirviendo la
 * última página buena y reintenta. Un precio de respaldo escrito aquí se
 * quedaría viejo sin que nadie lo notara.
 */
export async function preciosDeVenta(): Promise<Map<string, Fila>> {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Faltan SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY");
  }
  const r = await fetch(`${SUPABASE_URL}/rest/v1/venta_web?select=*`, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    next: { revalidate: 60, tags: [ETIQUETA_PRECIOS] },
  });
  if (!r.ok) throw new Error(`Supabase respondió ${r.status} al pedir los precios`);
  const filas: Fila[] = await r.json();
  return new Map(filas.map((f) => [claveDe(f.producto, f.clave), f]));
}

export const claveDe = (producto: string, variante: string) => `${producto}/${variante}`;
