import { notFound } from "next/navigation";
import { CONTACTO, esIdioma, T } from "@/lib/contenido";
import { textosCarrito } from "@/lib/ventas";
import Resumen from "./resumen";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return {
    title: textosCarrito[lang][0],
    robots: { index: false },
    alternates: null,
  };
}

export default async function PaginaCarrito({ params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return <Resumen email={CONTACTO.email} solicitar={T[lang].solicitarPrecio} />;
}
