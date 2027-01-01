import { bloquesDe, CATEGORIAS, type Idioma, fichasDe, T } from "@/lib/contenido";
import { ivaDe } from "@/lib/ventas";
import { Carrito } from "./carrito";

export default function CatalogoCarrito({ children, lang }: { children: React.ReactNode; lang: Idioma }) {
  const t = T[lang];
  // Solo datos públicos. Las filas de tarifa y los códigos internos se quedan en el servidor.
  const articulos = CATEGORIAS.filter((c) => !c.galeria?.length)
    .flatMap((c) => bloquesDe(c, lang)
      .flatMap((b) => [...b.sueltas, ...fichasDe(b.productos, lang)])
      .flatMap(({ clave, titulo, antetitulo, caracter, foto, venta, info }) =>
        venta ? [{ clave, titulo, antetitulo, caracter, foto, venta, info, iva: ivaDe(c.slug) }] : []));

  return (
    <Carrito lang={lang} articulos={articulos} cerrar={t.cerrar} formato={t.formatos}>
      {children}
    </Carrito>
  );
}
