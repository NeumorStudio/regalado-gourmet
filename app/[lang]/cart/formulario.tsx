"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { CAMPOS, esOpcional, limpiarCliente, revisarCliente, separarPrefijo, type Errores } from "@/lib/cliente";
import type { Idioma } from "@/lib/contenido";
import type { Pais } from "@/lib/paises";
import type { Linea } from "@/lib/ventas";
import { guardarVisita, type Visita } from "./visita";
import { pedir, type Respuesta } from "./pedir";
import { textosPedido } from "./textos-pedido";

export const ID_FORMULARIO = "pedido";
/** El país que sale marcado en cada idioma: el de envío, si se envía allí, y el del teléfono. */
const PAIS: Record<Idioma, string> = { es: "ES", en: "ES", nb: "NO", fr: "FR", pt: "PT", it: "IT", de: "DE" };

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
  /** Lo que ya había escrito antes de ir a pagar. */
  previo: Visita | null;
};

export function Formulario({ lang, paises, prefijos, lineas, total, correo, error, avisar, enviando, previo }: Props) {
  const t = textosPedido[lang];
  const [pendiente, empezar] = useTransition();
  const [pais, elegirPais] = useState(() =>
    paises.length === 1 ? paises[0].codigo : paises.find((p) => p.codigo === PAIS[lang])?.codigo ?? "");
  const [prefijo, elegirPrefijo] = useState(previo?.prefijo ?? PAIS[lang]);
  const [errores, marcar] = useState<Errores>({});
  // Mismo carrito, mismo identificador: reintentar no crea otro pedido.
  const intento = useRef({ carrito: "", id: "" });

  // El botón está en el resumen: el aviso puede quedar fuera de la pantalla.
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) aviso.current?.scrollIntoView({ block: "center" });
  }, [error]);

  function senalar(form: HTMLFormElement, campos: Errores) {
    marcar(campos);
    const primero = CAMPOS.find((c) => campos[c.nombre]);
    if (primero) (form.elements.namedItem(primero.nombre) as HTMLElement).focus();
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendiente) return;
    const form = e.currentTarget;
    const datos = new FormData(form);
    const cliente = limpiarCliente(Object.fromEntries(datos));
    const campos = revisarCliente(cliente);
    avisar(null);
    senalar(form, campos);
    if (Object.keys(campos).length) return;
    const carrito = JSON.stringify(lineas);
    if (intento.current.carrito !== carrito) intento.current = { carrito, id: crypto.randomUUID() };
    enviando(true);
    empezar(async () => {
      let r: Respuesta;
      let respondido = true;
      try {
        r = await pedir({ id: intento.current.id, lang, cliente, prefijo, lineas, total, web: String(datos.get("web") ?? "") });
      } catch {
        r = { error: "fallo" };
        respondido = false;
      }
      if ("url" in r) {
        guardarVisita({ pedido: intento.current.id, cliente, prefijo });
        // El botón sigue desactivado hasta que se abre Stripe.
        window.location.assign(r.url);
        return;
      }
      enviando(false);
      // Ese pedido ya no vale: el siguiente intento es otro.
      if (respondido) intento.current = { carrito: "", id: "" };
      if (r.error === "datos" && r.campos) senalar(form, r.campos);
      else avisar(r.error);
    });
  }

  return (
    <form id={ID_FORMULARIO} noValidate onSubmit={enviar} className="mt-10 sm:mt-12">
      <h2 className="text-3xl leading-tight">{t.titulo}</h2>
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4 font-sans text-sm sm:grid-cols-2">
        {CAMPOS.map(({ nombre, tipo, auto, max, ...c }) => {
          const id = `pedido-${nombre}`;
          const error = errores[nombre];
          const comun = {
            id, name: nombre, autoComplete: auto,
            defaultValue: previo?.cliente[nombre],
            required: !esOpcional(nombre, pais),
            "aria-invalid": !!error,
            "aria-describedby": error && `${id}-error`,
            onInput: () => { if (error) marcar({ ...errores, [nombre]: undefined }); },
            className: `w-full min-w-0 rounded-sm border bg-white px-3 py-2.5 text-base text-tinta ${error ? "border-red-700" : "border-linea"}`,
          };
          return (
            <div key={nombre} className={"ancho" in c ? "sm:col-span-2" : undefined}>
              <label htmlFor={id} className="mb-1.5 block text-tinta-2">
                {t[nombre]}{esOpcional(nombre, pais) && ` (${t.opcional})`}
              </label>
              {nombre === "notas" ? <textarea rows={3} maxLength={max} {...comun} />
                : nombre === "pais" ? (
                  <select {...comun} defaultValue={undefined} value={pais} onChange={(e) => elegirPais(e.target.value)}>
                    <option value="" disabled>{t.elige}</option>
                    {paises.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
                  </select>
                ) : nombre === "telefono" ? (
                  <div className="flex items-center gap-2">
                    {/* Cerrado se ve solo el prefijo; al abrirlo, la lista de países. */}
                    <div className="relative shrink-0 rounded-sm border border-linea bg-white focus-within:outline-2 focus-within:outline-oro">
                      <span aria-hidden className="flex items-center gap-1.5 px-3 py-2.5 text-base tabular-nums">
                        {prefijos.find((p) => p.codigo === prefijo)?.prefijo}<span className="text-xs text-tinta-2">▾</span>
                      </span>
                      <select aria-label={t.prefijo} value={prefijo} autoComplete="tel-country-code"
                        onChange={(e) => { elegirPrefijo(e.target.value); marcar({ ...errores, telefono: undefined }); }}
                        className="absolute inset-0 w-full cursor-pointer text-base opacity-0">
                        {prefijos.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre} ({p.prefijo})</option>)}
                      </select>
                    </div>
                    <input type={tipo} maxLength={max} {...comun} onBlur={(e) => {
                      const r = separarPrefijo(e.target.value, prefijos);
                      if (!r) return;
                      elegirPrefijo(r.codigo);
                      e.target.value = r.telefono;
                    }} />
                  </div>
                ) : <input type={tipo} maxLength={max} {...comun} />}
              {nombre === "pais" && <p className="mt-1.5 text-xs text-tinta-2">{t.enviamos}</p>}
              {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">{t.campos[error]}</p>}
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
