import { bloquesDe, CATEGORIAS, fichasDe, type Idioma } from "./contenido";
import { claveDe, preciosDeVenta } from "./precios";
import { conIva, type Articulo } from "./ventas";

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
          return fila ? [{ ...v, precio: conIva(fila.pvp_centimos, fila.iva_porcentaje), stock: fila.stock_unidades, iva: fila.iva_porcentaje }] : [];
        });
        return enVenta.length
          ? [{ clave, titulo, antetitulo, caracter, foto, venta: enVenta, info, iva: enVenta[0].iva }]
          : [];
      }));
}
