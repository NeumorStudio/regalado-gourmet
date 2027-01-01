import { bloquesDe, CATEGORIAS, fichasDe, type Idioma } from "./contenido";
import { claveDe, preciosDeVenta } from "./precios";
import { nombreDe, type Articulo, type Linea } from "./ventas";

/** Lo que se puede comprar ahora: textos del catálogo y precio, IVA y stock de la base. */
export async function articulosEnVenta(lang: Idioma): Promise<Articulo[]> {
  const precios = await preciosDeVenta();
  // Solo datos públicos. Las filas de tarifa y los códigos internos se quedan en el servidor.
  return CATEGORIAS.filter((c) => !c.galeria?.length)
    .flatMap((c) => bloquesDe(c, lang)
      .flatMap((b) => [...b.sueltas, ...fichasDe(b.productos, lang)])
      .flatMap(({ clave, titulo, antetitulo, caracter, foto, venta, info }) => {
        // Lo que la base no tiene a la venta se queda como ficha de catálogo.
        const enVenta = (venta ?? []).flatMap((v) => {
          const fila = precios.get(claveDe(clave, v.id));
          return fila ? [{ ...v, precio: fila.pvp_centimos, stock: fila.stock_unidades, iva: fila.iva_porcentaje }] : [];
        });
        return enVenta.length
          ? [{ clave, titulo, antetitulo, caracter, foto, venta: enVenta, info, iva: enVenta[0].iva }]
          : [];
      }));
}

/** Añade a cada línea el nombre, la foto, el precio y el IVA del artículo. Lo que la línea ya trae, manda. */
export async function detallar<L extends Linea & { descripcion?: string; precio?: number; iva?: number }>(lineas: L[], lang: Idioma) {
  const articulos = new Map((await articulosEnVenta(lang)).map((a) => [a.clave, a]));
  return lineas.map((l) => {
    const a = articulos.get(l.clave);
    const v = a?.venta.find((v) => v.id === l.variante);
    return {
      ...l,
      descripcion: l.descripcion ?? (a ? nombreDe(a, l.variante) : l.clave),
      titulo: a?.titulo ?? l.descripcion ?? l.clave,
      detalle: [a?.antetitulo, a?.caracter, v?.texto].filter(Boolean).join(" · "),
      foto: a?.foto ?? "",
      precio: l.precio ?? v?.precio ?? 0,
      iva: l.iva ?? a?.iva ?? 0,
    };
  });
}
