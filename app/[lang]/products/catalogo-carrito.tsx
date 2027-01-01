import { bloquesDe, CATEGORIAS, type Idioma, fichasDe, T } from "@/lib/contenido";
import { claveDe, preciosDeVenta } from "@/lib/precios";
import { Carrito } from "./carrito";

export default async function CatalogoCarrito({ children, lang }: { children: React.ReactNode; lang: Idioma }) {
  const t = T[lang];
  const precios = await preciosDeVenta();
  // Solo datos públicos. Las filas de tarifa y los códigos internos se quedan en el servidor.
  const articulos = CATEGORIAS.filter((c) => !c.galeria?.length)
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

  return (
    <Carrito lang={lang} articulos={articulos} cerrar={t.cerrar} formato={t.formatos}>
      {children}
    </Carrito>
  );
}
