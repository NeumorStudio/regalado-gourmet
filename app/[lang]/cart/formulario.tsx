"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { limpiarCliente, revisarCliente, type Cliente, type Errores } from "@/lib/cliente";
import type { Idioma } from "@/lib/contenido";
import type { Pais } from "@/lib/paises";
import type { Linea } from "@/lib/ventas";
import { textosCuenta } from "../account/textos-cuenta";
import { Campos, senalar } from "../campos";
import { guardarVisita } from "./visita";
import { pedir, type Respuesta } from "./pedir";
import { textosPedido } from "./textos-pedido";

export const ID_FORMULARIO = "pedido";

export type Fallo = Extract<Respuesta, { error: string }>["error"] | null;

type Props = {
  lang: Idioma;
  paises: Pais[];
  prefijos: Pais[];
  lineas: Linea[];
  total: number;
  /** Correo ya redactado, por si el envío falla. */
  correo: string;
  error: Fallo;
  avisar: (error: Fallo) => void;
  enviando: (si: boolean) => void;
  /** Lo que ya había escrito antes de ir a pagar, o lo que tiene en su cuenta. */
  previo: { cliente: Partial<Cliente>; prefijo?: string; cuenta?: boolean } | null;
  correoFijo: boolean;
};

export function Formulario({ lang, paises, prefijos, lineas, total, correo, error, avisar, enviando, previo, correoFijo }: Props) {
  const t = textosPedido[lang];
  const [pendiente, empezar] = useTransition();
  const [errores, marcar] = useState<Errores>({});
  // Mismo carrito y misma elección, mismo identificador: reintentar no crea otro pedido.
  const intento = useRef({ carrito: "", id: "" });

  // El botón está en el resumen: el aviso puede quedar fuera de la pantalla.
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) aviso.current?.scrollIntoView({ block: "center" });
  }, [error]);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendiente) return;
    const form = e.currentTarget;
    const datos = new FormData(form);
    const prefijo = String(datos.get("prefijo"));
    const cliente = limpiarCliente(Object.fromEntries(datos));
    const campos = revisarCliente(cliente);
    avisar(null);
    senalar(form, campos, marcar);
    if (Object.keys(campos).length) return;
    const cuenta = datos.has("cuenta");
    const carrito = JSON.stringify([lineas, cuenta]);
    if (intento.current.carrito !== carrito) intento.current = { carrito, id: crypto.randomUUID() };
    enviando(true);
    empezar(async () => {
      let r: Respuesta;
      let respondido = true;
      try {
        r = await pedir({ id: intento.current.id, lang, cliente, prefijo, cuenta, lineas, total, web: String(datos.get("web") ?? "") });
      } catch {
        r = { error: "fallo" };
        respondido = false;
      }
      if ("url" in r) {
        guardarVisita({ pedido: intento.current.id, cliente, prefijo, cuenta });
        // El botón sigue desactivado hasta que se abre Stripe.
        window.location.assign(r.url);
        return;
      }
      enviando(false);
      // Ese pedido ya no vale: el siguiente intento es otro.
      if (respondido) intento.current = { carrito: "", id: "" };
      if (r.error === "datos" && r.campos) senalar(form, r.campos, marcar);
      else avisar(r.error);
    });
  }

  return (
    <form id={ID_FORMULARIO} noValidate onSubmit={enviar} className="mt-10 sm:mt-12">
      <h2 className="text-3xl leading-tight">{t.titulo}</h2>
      {!correoFijo && (
        <p className="mt-2 font-sans text-sm text-tinta-2">
          {textosCuenta[lang].invitado}{" "}
          <Link href={`/${lang}/account/?desde=cart`} className="text-oro-tinta underline underline-offset-2">{textosCuenta[lang].rellenar}</Link>.
        </p>
      )}
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4 font-sans text-sm sm:grid-cols-2">
        <Campos lang={lang} paises={paises} prefijos={prefijos} previo={previo?.cliente} prefijoPrevio={previo?.prefijo}
          errores={errores} marcar={marcar} correoFijo={correoFijo} />
        <div aria-hidden className="hidden">
          <input name="web" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      {!correoFijo && (
        <div className="mt-5 font-sans text-sm">
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
            <input type="checkbox" name="cuenta" defaultChecked={previo?.cuenta} aria-describedby="pedido-cuenta-ayuda" className="size-4 shrink-0 accent-negro" />
            {t.cuenta}
          </label>
          <p id="pedido-cuenta-ayuda" className="pl-7 text-xs leading-relaxed text-tinta-2">{t.cuentaAyuda}</p>
        </div>
      )}
      <p className="mt-4 font-sans text-xs leading-relaxed text-tinta-2">
        {t.uso}{" "}
        <Link href={`/${lang}/privacy/`} target="_blank" className="text-oro-tinta underline underline-offset-2">{t.privacidad}</Link>.{" "}
        {t.acepta}{" "}
        <Link href={`/${lang}/terms/`} target="_blank" className="text-oro-tinta underline underline-offset-2">{t.terminos}</Link>.
      </p>
      <div ref={aviso} role="alert" className="font-sans text-sm">
        {error && (
          <p className="mt-5 border-l-2 border-oro bg-crema px-4 py-3">
            {t.errores[error]}{" "}
            {error === "fallo" && <a href={correo} className="text-oro-tinta underline underline-offset-2">{t.porCorreo}</a>}
          </p>
        )}
      </div>
    </form>
  );
}
