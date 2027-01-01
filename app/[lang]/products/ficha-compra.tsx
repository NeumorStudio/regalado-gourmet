"use client";

import estilos from "./propuestas.module.css";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Idioma } from "@/lib/contenido";

import { tarifas, euros, quedan, type Articulo, type Linea } from "@/lib/ventas";
import { DatosProducto } from "./datos-producto";

type Props = {
  articulo: Articulo;
  lang: Idioma;
  cerrar: string;
  salir: () => void;
  formato: string;
  incluir: (linea: Linea) => void;
  lineas: Linea[];
};

export function FichaCompra({ articulo, lang, cerrar, formato, salir, incluir, lineas }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const foto = useRef<HTMLDivElement>(null);
  const [variante, elegirVariante] = useState(() => articulo.venta.find((v) => v.stock > 0)!.id);
  const [valor, cambiar] = useState("1");
  const t = tarifas[lang];
  const { precio, stock, info = articulo.info } = articulo.venta.find((v) => v.id === variante)!;
  const cantidad = Number(valor);
  // Lo que ya está en el carrito también cuenta.
  const puestas = lineas.find((l) => l.clave === articulo.clave && l.variante === variante)?.cantidad ?? 0;
  const disponible = stock - puestas;
  const valida = Number.isSafeInteger(cantidad) && cantidad >= 1 && cantidad <= disponible;

  useEffect(() => {
    const ficha = dialogo.current!;
    // Las alternativas se activan solo al abrir el catálogo con ?ficha=…
    const propuesta = new URLSearchParams(window.location.search).get("ficha");
    if (articulo.foto && propuesta && ["clasica", "reserva", "reserva-tarjeta", "lateral", "comparativa"].includes(propuesta)) {
      ficha.dataset.ficha = propuesta;
    }
    ficha.showModal();
  }, [articulo.foto]);

  return (
    <dialog ref={dialogo} aria-labelledby="nombre-producto" onClose={salir}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className={`${estilos.modal} m-auto max-h-[94dvh] w-[940px] max-w-[94vw] overscroll-contain rounded-sm bg-white text-tinta shadow-2xl backdrop:bg-negro/65 backdrop:backdrop-blur-sm`}>
      <div className={`${estilos.panel} relative grid md:grid-cols-[44%_1fr]`}>
        <button type="button" aria-label={cerrar} onClick={() => dialogo.current?.close()}
          className={`${estilos.cerrar} absolute top-2 right-2 z-10 size-11 cursor-pointer rounded-full! bg-white/85 text-2xl -outline-offset-2! md:bg-transparent text-tinta-2 hover:text-oro-tinta`}>×</button>
        {articulo.foto && (
          <div ref={foto} className={`${estilos.foto} relative h-52 w-full md:sticky md:top-0 md:h-[var(--alto,100%)] md:max-h-[94dvh] md:self-start md:bg-crema`}>
            <Image src={articulo.foto} alt="" fill sizes="(min-width: 768px) 460px, 94vw"
              className="object-contain md:object-cover" />
          </div>
        )}
        <div className={`${estilos.datos} min-w-0 p-5 md:p-8 lg:p-10 ${articulo.foto ? "" : "md:col-span-2"}`}>
          <header className={"pr-5"}>
            {articulo.antetitulo && <p className="etiqueta">{articulo.antetitulo}</p>}
            <h2 id="nombre-producto" className="mt-1 text-[1.65rem] leading-[1.05] md:text-4xl">{articulo.titulo.replaceAll(" %", "\u00a0%")}</h2>
            {articulo.caracter && <p className="mt-1 font-sans text-sm text-tinta-2">{articulo.caracter}</p>}
          </header>
          {articulo.venta.some((v) => v.texto) && (
            <fieldset className={`${estilos.opciones} mt-5 min-w-0`}>
              <legend className="etiqueta mb-2">{formato}</legend>
              <div className="flex flex-wrap gap-2">
                {articulo.venta.map((v) => (
                  <label key={v.id} className="grid min-h-10 flex-1 cursor-pointer place-items-center rounded-xs border border-linea px-2 text-center text-sm hover:border-oro-tinta has-checked:border-oro-tinta has-checked:bg-crema has-checked:text-oro-tinta has-disabled:cursor-default has-disabled:opacity-40 has-focus-visible:outline-2">
                    <input type="radio" name="variante" className="sr-only" checked={variante === v.id} disabled={v.stock < 1}
                      onChange={() => { elegirVariante(v.id); cambiar("1"); }} />
                    {v.texto}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className={`${estilos.tarifas} mt-5 flex items-baseline justify-between gap-2 border-b border-linea pb-3`}>
            <span className="etiqueta">{t.precio}</span>
            <span className="text-right font-display text-2xl tabular-nums">
              {euros(lang, precio)}
              <span className="block font-sans text-xs text-tinta-2">{t.conIva}</span>
            </span>
          </div>
          <p className={`${estilos.nota} mt-2 font-sans text-xs text-oro-tinta`}>{t.aviso}<br />{t.entrega}<br /><Link href={`/${lang}/contact/`} className="underline underline-offset-2">{t.exportar}</Link></p>
          <div className={`${estilos.cantidad} mt-5 flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex items-center border border-linea font-sans text-sm">
              <button type="button" className="size-11 cursor-pointer disabled:opacity-30" disabled={!valida || cantidad <= 1}
                onClick={() => cambiar(String(cantidad - 1))}>−</button>
              <input aria-label={t.cantidad} type="number" inputMode="numeric" min={1} max={disponible} aria-invalid={!valida}
                className="w-16 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                value={valor}
                onChange={(e) => cambiar(e.target.valueAsNumber > disponible ? String(Math.max(disponible, 1)) : e.target.value)} />
              <button type="button" className="size-11 cursor-pointer disabled:opacity-30" disabled={cantidad >= disponible}
                onClick={() => cambiar(String(valida ? cantidad + 1 : 1))}>+</button>
            </div>
            <output className="ml-auto text-right text-xl tabular-nums md:text-2xl">
              <span className="block font-sans text-xs text-tinta-2">{t.total} · {t.conIva}</span>
              {valida ? euros(lang, precio * cantidad) : "—"}
            </output>
          </div>
          <p role="status" className="mt-2 font-sans text-xs text-oro-tinta empty:hidden">
            {cantidad >= disponible && quedan(lang, stock, puestas)}
          </p>
          <button type="button" disabled={!valida}
            onClick={() => {
              dialogo.current?.close();
              incluir({ clave: articulo.clave, variante, cantidad });
            }}
            className={`${estilos.comprar} placa placa-oro max-md:sticky! max-md:bottom-3 max-md:z-10 max-md:shadow-[0_0_0_12px_var(--fondo,white)] mt-4 min-h-13 w-full cursor-pointer bg-negro px-2 font-sans text-xs font-semibold tracking-[0.12em] text-crema uppercase hover:bg-tinta-2 disabled:opacity-50`}>
            {t.agregar}
          </button>
          {info && (
            <details className="mt-3 border-t border-linea">
              {/* Al abrirse, la ficha crece: la foto se queda con la altura que tenía para no ampliarse y perder nitidez. */}
              <summary className="etiqueta min-h-11 cursor-pointer py-3" onClick={(e) => {
                const abierta = (e.currentTarget.parentElement as HTMLDetailsElement).open;
                if (abierta) foto.current?.style.removeProperty("--alto");
                else foto.current?.style.setProperty("--alto", `${foto.current.offsetHeight}px`);
              }}>{info.titulo}</summary>
              <DatosProducto info={info} />
            </details>
          )}
        </div>
      </div>
    </dialog>
  );
}
