import { notFound } from "next/navigation";
import { CONTACTO, esIdioma } from "@/lib/contenido";
import { paisesDe, prefijosDe } from "@/lib/paises";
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
  return <Resumen email={CONTACTO.email} paises={paisesDe(lang)} prefijos={prefijosDe(lang)} />;
}
