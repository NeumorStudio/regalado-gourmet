import { notFound } from "next/navigation";
import { bloquesDe, CATEGORIAS, CONTACTO, esIdioma, fichasDe, T } from "@/lib/contenido";
import { Carrito } from "./carrito";

export default async function Catalogo({ children, params }: LayoutProps<"/[lang]/products">) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = T[lang];
  // Solo datos públicos. Las filas de tarifa y los códigos internos se quedan en el servidor.
  const articulos = CATEGORIAS.filter((c) => !c.galeria?.length)
    .flatMap((c) => bloquesDe(c, lang))
    .flatMap((b) => [...b.sueltas, ...fichasDe(b.productos, lang)])
    .map((f) => ({
      clave: f.clave,
      titulo: f.titulo,
      antetitulo: f.antetitulo,
      caracter: f.caracter,
      foto: f.foto,
      opciones: f.formatos.map(({ forma, valores }) => ({
        etiqueta: t[forma || "formatos"],
        valores,
      })),
    }));

  return (
    <Carrito lang={lang} articulos={articulos} email={CONTACTO.email}
      cerrar={t.cerrar} solicitar={t.solicitarPrecio}>
      {children}
    </Carrito>
  );
}
