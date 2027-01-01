import { notFound } from "next/navigation";
import { esIdioma } from "@/lib/contenido";
import { paisesDe, prefijosDe } from "@/lib/paises";
import Cuenta from "./cuenta";
import { textosCuenta } from "./textos-cuenta";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return { title: textosCuenta[lang].titulo, robots: { index: false }, alternates: null };
}

/** Igual para todos: los datos de cada cliente los pide el navegador al abrirla. */
export default async function PaginaCuenta({ params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  return <Cuenta lang={lang} paises={paisesDe(lang)} prefijos={prefijosDe(lang)} />;
}
