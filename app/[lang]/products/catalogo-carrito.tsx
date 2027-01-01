import { type Idioma, T } from "@/lib/contenido";
import { articulosEnVenta } from "@/lib/articulos";
import { Carrito } from "./carrito";

export default async function CatalogoCarrito({ children, lang }: { children: React.ReactNode; lang: Idioma }) {
  const t = T[lang];
  return (
    <Carrito lang={lang} articulos={await articulosEnVenta(lang)} cerrar={t.cerrar} formato={t.formatos}>
      {children}
    </Carrito>
  );
}
