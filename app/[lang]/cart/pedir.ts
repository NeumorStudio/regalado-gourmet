"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { articulosEnVenta } from "@/lib/articulos";
import { limpiarCliente, revisarCliente, type Cliente, type Errores } from "@/lib/cliente";
import { esIdioma } from "@/lib/contenido";
import { avisarPedido } from "@/lib/correo";
import { nombrePais, seEnviaA, telefonoInternacional } from "@/lib/paises";
import { crearPedido, marcarAvisado } from "@/lib/pedidos";
import { ETIQUETA_PRECIOS } from "@/lib/precios";
import { cuentas, nombreDe, type Linea } from "@/lib/ventas";

export type Solicitud = {
  id: string;
  lang: string;
  cliente: Cliente;
  /** País del prefijo del teléfono, en código ISO. */
  prefijo: string;
  lineas: Linea[];
  /** El total que ha visto el cliente, en céntimos. Si ya no es ese, no se guarda. */
  total: number;
  /** Casilla invisible: solo la rellenan los robots. */
  web: string;
};
export type Respuesta =
  | { numero: number }
  | { error: "datos"; campos?: Errores }
  | { error: "stock" | "precio" | "demasiados" | "fallo" };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Lo que llega aquí puede venir de cualquiera, no solo del formulario. */
function limpiar(s: Solicitud): Solicitud | null {
  if (!s || typeof s !== "object" || !UUID.test(String(s.id)) || !esIdioma(String(s.lang))) return null;
  if (!Number.isSafeInteger(s.total) || !Array.isArray(s.lineas) || !s.lineas.length || s.lineas.length > 50) return null;
  const lineas = s.lineas.map((l) => ({ clave: String(l?.clave), variante: String(l?.variante), cantidad: l?.cantidad }));
  if (lineas.some((l) => !Number.isSafeInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > 10000)) return null;
  return { ...s, prefijo: String(s.prefijo), lineas, cliente: limpiarCliente(s.cliente) };
}

export async function pedir(solicitud: Solicitud): Promise<Respuesta> {
  const s = limpiar(solicitud);
  if (!s || s.web) return { error: "datos" };
  const campos = revisarCliente(s.cliente);
  if (!campos.pais && !seEnviaA(s.cliente.pais)) campos.pais = "raro";
  const telefono = telefonoInternacional(s.cliente.telefono, s.prefijo);
  if (!telefono && !campos.telefono) campos.telefono = "telefono";
  if (!telefono || Object.keys(campos).length) return { error: "datos", campos };
  // Edu lee el país en español y el teléfono listo para marcar.
  const cliente: Cliente = { ...s.cliente, telefono, pais: nombrePais(s.cliente.pais, "es") };
  try {
    // Edu lee el pedido en español, lo haga quien lo haga.
    const articulos = new Map((await articulosEnVenta("es")).map((a) => [a.clave, a]));
    const lineas = s.lineas.map((l) => {
      const a = articulos.get(l.clave);
      const v = a?.venta.find((v) => v.id === l.variante);
      return {
        ...l,
        descripcion: a ? nombreDe(a, l.variante) : l.clave,
        titulo: a?.titulo ?? l.clave,
        detalle: [a?.antetitulo, a?.caracter, v?.texto].filter(Boolean).join(" · "),
        precio: v?.precio ?? 0,
        iva: a?.iva ?? 0,
      };
    });
    const r = await crearPedido({ ...s, cliente, lineas });
    updateTag(ETIQUETA_PRECIOS);
    if ("error" in r) return r;
    if (!r.repetido) {
      after(async () => {
        try {
          // El total ya lo ha comprobado la base. Si los precios de aquí no dan lo mismo, van sin desglose.
          const c = cuentas(lineas);
          await avisarPedido({ numero: r.numero, idioma: s.lang, cliente, lineas, total: s.total, desglose: c.total === s.total ? c : null });
          await marcarAvisado(s.id);
        } catch (e) {
          // El pedido ya está guardado; queda con `avisado` a false.
          console.error(`Pedido ${r.numero} guardado, pero el aviso por correo no ha salido:`, e);
        }
      });
    }
    return { numero: r.numero };
  } catch (e) {
    console.error("No se ha podido guardar el pedido:", e);
    return { error: "fallo" };
  }
}
