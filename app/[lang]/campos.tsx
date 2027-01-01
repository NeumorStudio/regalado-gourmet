"use client";

import { useState } from "react";
import { CAMPOS, esOpcional, separarPrefijo, type Campo, type Cliente, type Errores } from "@/lib/cliente";
import type { Idioma } from "@/lib/contenido";
import type { Pais } from "@/lib/paises";
import { textosPedido } from "./cart/textos-pedido";

/** El país que sale marcado en cada idioma: el de envío, si se envía allí, y el del teléfono. */
const PAIS: Record<Idioma, string> = { es: "ES", en: "ES", nb: "NO", fr: "FR", pt: "PT", it: "IT", de: "DE" };

/** Lo guardado en la cuenta, tal como lo pide el formulario: el teléfono va sin su prefijo. */
export function desdeCuenta(datos: Partial<Cliente>, prefijos: Pais[]) {
  const t = separarPrefijo(datos.telefono ?? "", prefijos);
  return { cliente: t ? { ...datos, telefono: t.telefono } : datos, prefijo: t?.codigo };
}

/** Enseña los errores y lleva al primero. */
export function senalar(form: HTMLFormElement, campos: Errores, marcar: (e: Errores) => void) {
  marcar(campos);
  const primero = CAMPOS.find((c) => campos[c.nombre]);
  if (primero) (form.elements.namedItem(primero.nombre) as HTMLElement | null)?.focus();
}

type Props = {
  lang: Idioma;
  paises: Pais[];
  prefijos: Pais[];
  previo?: Partial<Cliente>;
  /** País del prefijo del teléfono ya guardado. */
  prefijoPrevio?: string;
  errores: Errores;
  marcar: (errores: Errores) => void;
  /** Con la sesión iniciada, el correo es el de la cuenta. */
  correoFijo?: boolean;
  sin?: Campo[];
};

/** Los datos de quien compra, en el carrito y en su cuenta. El prefijo del teléfono va en el campo `prefijo`. */
export function Campos({ lang, paises, prefijos, previo, prefijoPrevio, errores, marcar, correoFijo = false, sin = [] }: Props) {
  const t = textosPedido[lang];
  const [pais, elegirPais] = useState(() =>
    paises.length === 1 ? paises[0].codigo : paises.find((p) => p.codigo === PAIS[lang])?.codigo ?? "");
  const [prefijo, elegirPrefijo] = useState(prefijoPrevio ?? PAIS[lang]);
  return (
    <>
      {CAMPOS.filter((c) => !sin.includes(c.nombre)).map(({ nombre, tipo, auto, max, ...c }) => {
        const id = `pedido-${nombre}`;
        const fijo = nombre === "email" && correoFijo;
        const error = errores[nombre];
        const comun = {
          id, name: nombre, autoComplete: auto,
          defaultValue: previo?.[nombre],
          required: !esOpcional(nombre, pais),
          "aria-invalid": !!error,
          "aria-describedby": error && `${id}-error`,
          onInput: () => { if (error) marcar({ ...errores, [nombre]: undefined }); },
          className: `w-full min-w-0 rounded-sm border px-3 py-2.5 text-base text-tinta ${fijo ? "bg-crema/50" : "bg-white"} ${error ? "border-red-700" : "border-linea"}`,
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
                    <select name="prefijo" aria-label={t.prefijo} value={prefijo} autoComplete="tel-country-code"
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
              ) : <input type={tipo} maxLength={max} readOnly={fijo} {...comun} />}
            {fijo && <p className="mt-1.5 text-xs text-tinta-2">{t.correoFijo}</p>}
            {nombre === "pais" && <p className="mt-1.5 text-xs text-tinta-2">{t.enviamos}</p>}
            {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">{t.campos[error]}</p>}
          </div>
        );
      })}
    </>
  );
}
