"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import type { Idioma } from "@/lib/contenido";
import { desistir, type Estado } from "./desistir";
import { textosDesistir } from "./textos-desistir";

const CLASE = "w-full min-w-0 rounded-sm border border-linea bg-white px-3 py-2.5 text-base text-tinta";

export function Formulario({ lang }: { lang: Idioma }) {
  const t = textosDesistir[lang];
  // El idioma va en un campo oculto: con `desistir.bind(null, lang)` aquí, un envío sin JavaScript deja el servidor en un bucle sin fin.
  const [estado, accion, enviando] = useActionState<Estado, FormData>(desistir, null);
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (estado) aviso.current?.scrollIntoView({ block: "center" });
  }, [estado]);

  if (estado && "hecho" in estado) {
    const { numero, email, fecha } = estado.hecho;
    return (
      <div ref={aviso} role="status" className="border-y border-linea bg-crema/50 px-5 py-12 text-center">
        <h2 className="text-3xl leading-tight">{t.recibido}</h2>
        <p className="mt-5 font-sans text-sm text-tinta-2">{t.pedido} <strong className="text-tinta">{numero}</strong></p>
        <p className="mt-1 font-sans text-sm text-tinta-2">{fecha}</p>
        <p className="mt-5 font-sans text-sm text-tinta-2">{t.enviado} <strong className="mt-1 block text-base break-words text-tinta">{email}</strong></p>
      </div>
    );
  }

  const datos = estado?.datos;
  const campo = (nombre: "numero" | "email" | "nombre", ayuda: string | null, props: React.ComponentProps<"input">) => (
    <div>
      <label htmlFor={`desistir-${nombre}`} className="mb-1.5 block text-tinta-2">{t[nombre]}</label>
      <input id={`desistir-${nombre}`} name={nombre} required defaultValue={datos?.[nombre]} className={CLASE}
        aria-describedby={ayuda ? `desistir-${nombre}-ayuda` : undefined} {...props} />
      {ayuda && <p id={`desistir-${nombre}-ayuda`} className="mt-1.5 text-xs text-tinta-2">{ayuda}</p>}
    </div>
  );

  return (
    <form action={accion} className="grid gap-5 font-sans text-sm">
      <input type="hidden" name="lang" value={lang} />
      {campo("numero", t.numeroAyuda, { inputMode: "numeric", autoComplete: "off", maxLength: 40 })}
      {campo("email", t.emailAyuda, { type: "email", autoComplete: "email", maxLength: 200 })}
      {campo("nombre", null, { autoComplete: "name", maxLength: 120 })}
      <div>
        <label htmlFor="desistir-productos" className="mb-1.5 block text-tinta-2">{t.productos} ({t.opcional})</label>
        <textarea id="desistir-productos" name="productos" rows={2} maxLength={1000} defaultValue={datos?.productos}
          aria-describedby="desistir-productos-ayuda" className={CLASE} />
        <p id="desistir-productos-ayuda" className="mt-1.5 text-xs text-tinta-2">{t.productosAyuda}</p>
      </div>
      <div aria-hidden className="hidden">
        <input name="web" tabIndex={-1} autoComplete="off" />
      </div>
      <div ref={aviso} role="alert">
        {estado && "error" in estado && !enviando && (
          <p className="border-l-2 border-oro bg-crema px-4 py-3">{t.errores[estado.error]}</p>
        )}
      </div>
      <button type="submit" disabled={enviando}
        className="placa placa-oro min-h-13 w-full cursor-pointer bg-negro px-4 text-xs font-semibold tracking-[0.12em] text-crema uppercase hover:bg-tinta-2 disabled:cursor-default disabled:opacity-60">
        {enviando ? t.enviando : t.confirmar}
      </button>
      <p className="text-xs">
        <Link href={`/${lang}/privacy/`} className="text-oro-tinta underline underline-offset-2">{t.privacidad}</Link>
      </p>
    </form>
  );
}
