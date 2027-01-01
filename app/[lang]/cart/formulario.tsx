"use client";

import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";
import { CAMPOS, type Cliente, type Linea } from "@/lib/ventas";
import type { Idioma } from "@/lib/contenido";
import { pedir, type Respuesta } from "./pedir";
import { textosPedido } from "./textos-pedido";

export const ID_FORMULARIO = "pedido";
export type Fallo = Extract<Respuesta, { error: string }>["error"] | null;

type Props = {
  lang: Idioma;
  lineas: Linea[];
  total: number;
  /** Correo ya redactado, por si el envío falla. */
  correo: string;
  error: Fallo;
  avisar: (error: Fallo) => void;
  enviando: (si: boolean) => void;
  hecho: (numero: number, email: string) => void;
};

export function Formulario({ lang, lineas, total, correo, error, avisar, enviando, hecho }: Props) {
  const t = textosPedido[lang];
  const [pendiente, empezar] = useTransition();
  // Mismo carrito, mismo identificador: reintentar no crea otro pedido.
  const intento = useRef({ carrito: "", id: "" });

  // El botón está en el resumen: el aviso puede quedar fuera de la pantalla.
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) aviso.current?.scrollIntoView({ block: "center" });
  }, [error]);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendiente) return;
    const datos = new FormData(e.currentTarget);
    const cliente = Object.fromEntries(CAMPOS.map((c) => [c.nombre, String(datos.get(c.nombre) ?? "")])) as Cliente;
    const carrito = JSON.stringify(lineas);
    if (intento.current.carrito !== carrito) intento.current = { carrito, id: crypto.randomUUID() };
    avisar(null);
    enviando(true);
    empezar(async () => {
      let r: Respuesta;
      try {
        r = await pedir({ id: intento.current.id, lang, cliente, lineas, total, web: String(datos.get("web") ?? "") });
      } catch {
        r = { error: "fallo" };
      }
      enviando(false);
      if ("numero" in r) hecho(r.numero, cliente.email.trim());
      else avisar(r.error);
    });
  }

  return (
    <form id={ID_FORMULARIO} onSubmit={enviar} className="mt-10 sm:mt-12">
      <h2 className="text-3xl leading-tight">{t.titulo}</h2>
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4 font-sans text-sm sm:grid-cols-2">
        {CAMPOS.map((c) => {
          const comun = {
            id: `pedido-${c.nombre}`, name: c.nombre, maxLength: c.max, autoComplete: c.auto,
            required: !("opcional" in c),
            className: "mt-1.5 w-full rounded-sm border border-linea bg-white px-3 py-2.5 text-base text-tinta",
          };
          return (
            <div key={c.nombre} className={"ancho" in c ? "sm:col-span-2" : undefined}>
              <label htmlFor={comun.id} className="text-tinta-2">{t[c.nombre]}</label>
              {c.nombre === "notas" ? <textarea rows={3} {...comun} /> : <input type={c.tipo} {...comun} />}
            </div>
          );
        })}
        <div aria-hidden className="hidden">
          <input name="web" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      <p className="mt-4 font-sans text-xs leading-relaxed text-tinta-2">
        {t.uso}{" "}
        <Link href={`/${lang}/privacy/`} target="_blank" className="text-oro-tinta underline underline-offset-2">{t.privacidad}</Link>.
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
