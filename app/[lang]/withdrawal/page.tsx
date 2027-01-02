import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONTACTO, esIdioma, IDIOMAS, ruta, titular } from "@/lib/contenido";
import { Formulario } from "./formulario";
import { textosDesistir } from "./textos-desistir";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!esIdioma(lang)) return {};
  return {
    title: textosDesistir[lang].titulo,
    description: textosDesistir[lang].intro,
    alternates: {
      canonical: ruta(lang, "withdrawal"),
      languages: Object.fromEntries(IDIOMAS.map((l) => [l, ruta(l, "withdrawal")])),
    },
  };
}

export default async function Desistir({ params }: Props) {
  const { lang } = await params;
  if (!esIdioma(lang)) notFound();
  const t = textosDesistir[lang];
  return (
    <>
      <section className="border-b border-linea bg-crema">
        <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
          <h1 className="text-balance" style={{ fontSize: "var(--text-titulo)", lineHeight: 1.12 }}>{t.titulo}</h1>
          <div className="filete my-6" />
          <p className="max-w-2xl text-lg text-tinta-2 text-pretty">{t.intro}</p>
        </div>
      </section>
      <section className="mx-auto w-full max-w-xl px-6 py-14 sm:py-16">
        <Formulario lang={lang} />
        <p className="mt-10 border-t border-linea pt-5 font-sans text-sm leading-relaxed text-tinta-2">
          {t.reglas}{" "}
          <Link href={ruta(lang, "terms")} className="text-oro-tinta underline underline-offset-2">{titular(lang, "terms")}</Link>.<br />
          {t.otraVia}{" "}
          <a href={`mailto:${CONTACTO.email}`} className="text-oro-tinta underline underline-offset-2">{CONTACTO.email}</a>.
        </p>
      </section>
    </>
  );
}
