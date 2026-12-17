"use client";

import estilos from "./propuestas.module.css";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Idioma } from "@/lib/contenido";

export type Articulo = {
  clave: string;
  titulo: string;
  antetitulo: string;
  caracter: string;
  foto: string;
  opciones: { etiqueta: string; valores: { id: string; texto: string }[] }[];
};
export type Linea = { clave: string; seleccion: string[]; cantidad: number; exportacion: boolean };

export const tarifas = {
  es: { precio: "Precio por unidad", total: "Total", pais: "España", particular: "Particulares", mayor: "Mayoristas", exterior: "Exportación", unidad: "ud.", aviso: "Precios y mínimos simulados · Envío aparte", cantidad: "Cantidad", agregar: "Añadir al carrito" },
  en: { precio: "Unit price", total: "Total", pais: "Spain", particular: "Retail", mayor: "Wholesale", exterior: "Export", unidad: "unit", aviso: "Sample prices and minimums · Shipping excluded", cantidad: "Quantity", agregar: "Add to cart" },
  nb: { precio: "Enhetspris", total: "Totalt", pais: "Spania", particular: "Privatkunder", mayor: "Engros", exterior: "Eksport", unidad: "stk.", aviso: "Eksempelpriser og minsteantall · Frakt tilkommer", cantidad: "Antall", agregar: "Legg i handlekurven" },
  fr: { precio: "Prix unitaire", total: "Total", pais: "Espagne", particular: "Particuliers", mayor: "Gros", exterior: "Exportation", unidad: "unité", aviso: "Tarifs et minimums fictifs · Hors livraison", cantidad: "Quantité", agregar: "Ajouter au panier" },
  pt: { precio: "Preço por unidade", total: "Total", pais: "Espanha", particular: "Particulares", mayor: "Grossistas", exterior: "Exportação", unidad: "un.", aviso: "Preços e mínimos simulados · Portes à parte", cantidad: "Quantidade", agregar: "Adicionar ao carrinho" },
  it: { precio: "Prezzo unitario", total: "Totale", pais: "Spagna", particular: "Privati", mayor: "Ingrosso", exterior: "Esportazione", unidad: "pz.", aviso: "Prezzi e minimi simulati · Spedizione esclusa", cantidad: "Quantità", agregar: "Aggiungi al carrello" },
  de: { precio: "Stückpreis", total: "Gesamt", pais: "Spanien", particular: "Privatkunden", mayor: "Großhandel", exterior: "Export", unidad: "Stk.", aviso: "Beispielpreise und Mindestmengen · zzgl. Versand", cantidad: "Menge", agregar: "In den Warenkorb" },
} satisfies Record<Idioma, Record<string, string>>;

// Solo para la maqueta. Los importes en céntimos nunca se envían ni se guardan.
const minimoMayor = 12;
export const minimoExportacion = 100;
function precioDemo(clave: string, seleccion: string[]) {
  const bases: Record<string, number> = {
    "1 kg": 2490, "2 kg": 4690, "3 kg": 6790, "½ pieza": 3590,
    "750 g": 1990, "250 g": 790, "150 g": 490, "3 × 250 g": 2990,
    "250 ml": 890, "500 ml": 1490, "500 ml + estuche": 1790, "1 L": 2390, "2 L": 4290,
  };
  const base = seleccion.map((id) => bases[id]).find(Boolean) ?? (clave.startsWith("manchego") ? 950 : 1290);
  return Math.round(base * (seleccion.includes("Gran Reserva") ? 1.25 : seleccion.includes("Curado") ? 1.1 : 1));
}

type Props = {
  articulo: Articulo;
  lang: Idioma;
  cerrar: string;
  salir: () => void;
  incluir: (linea: Linea) => void;
};

export function FichaCompra({ articulo, lang, cerrar, salir, incluir }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [seleccion, seleccionar] = useState(() => articulo.opciones.map((o) => o.valores[0].id));
  const [exportacion, exportar] = useState(false);
  const [valor, cambiar] = useState("1");
  const t = tarifas[lang];
  const euros = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  const precio = (centimos: number) => euros.format(centimos / 100);
  const base = precioDemo(articulo.clave, seleccion);
  const minimo = exportacion ? minimoExportacion : 1;
  const cantidad = Number(valor);
  const valida = Number.isSafeInteger(cantidad * base) && cantidad >= minimo;
  const tramos = [
    { nombre: t.pais + " · " + t.particular, rango: "1–" + (minimoMayor - 1), importe: base },
    { nombre: t.pais + " · " + t.mayor, rango: minimoMayor + "+", importe: Math.round(base * 0.85) },
    { nombre: t.exterior, rango: minimoExportacion + "+", importe: Math.round(base * 0.75) },
  ];
  const activo = exportacion ? 2 : cantidad >= minimoMayor ? 1 : 0;

  useEffect(() => {
    const ficha = dialogo.current!;
    // Las alternativas se activan solo al abrir el catálogo con ?ficha=…
    const propuesta = new URLSearchParams(window.location.search).get("ficha");
    if (articulo.foto && propuesta && ["clasica", "reserva", "reserva-tarjeta", "lateral", "comparativa"].includes(propuesta)) {
      ficha.dataset.ficha = propuesta;
    }
    ficha.showModal();
  }, [articulo.foto]);

  function elegir(i: number) {
    exportar(i === 2);
    if (i !== activo || !valida) {
      cambiar(String(i === 2 ? Math.max(minimoExportacion, valida ? cantidad : 0) : i === 1 ? minimoMayor : 1));
    }
  }

  return (
    <dialog ref={dialogo} aria-labelledby="nombre-producto" onClose={salir}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className={`${estilos.modal} m-auto max-h-[94dvh] w-[940px] max-w-[94vw] overscroll-contain rounded-sm bg-white text-tinta shadow-2xl backdrop:bg-negro/65 backdrop:backdrop-blur-sm`}>
      <div className={`${estilos.panel} relative grid md:grid-cols-[44%_1fr]`}>
        <button type="button" aria-label={cerrar} onClick={() => dialogo.current?.close()}
          className={`${estilos.cerrar} absolute top-1 right-1 z-10 size-11 cursor-pointer text-2xl text-tinta-2 hover:text-oro-tinta`}>×</button>
        {articulo.foto && (
          <div className={`${estilos.foto} absolute top-5 left-5 size-20 md:relative md:inset-auto md:h-full md:w-full md:bg-crema`}>
            <Image src={articulo.foto} alt="" fill sizes="(min-width: 768px) 460px, 180px"
              className="object-cover" />
          </div>
        )}
        <div className={`${estilos.datos} min-w-0 p-5 md:p-8 lg:p-10 ${articulo.foto ? "" : "md:col-span-2"}`}>
          <header className={`pr-5 ${articulo.foto ? "min-h-20 pl-24 md:min-h-0 md:pl-0" : ""}`}>
            {articulo.antetitulo && <p className="etiqueta">{articulo.antetitulo}</p>}
            <h2 id="nombre-producto" className="mt-1 text-[1.65rem] leading-[1.05] md:text-4xl">{articulo.titulo}</h2>
            {articulo.caracter && <p className="mt-1 font-sans text-sm text-tinta-2">{articulo.caracter}</p>}
          </header>
          {articulo.opciones.map(({ etiqueta, valores }, i) => (
            <fieldset key={etiqueta} className={`${estilos.opciones} mt-5 min-w-0`}>
              <legend className="etiqueta mb-2">{etiqueta}</legend>
              <div className="flex flex-wrap gap-2">
                {valores.map((v) => (
                  <label key={v.id} className="grid min-h-10 flex-1 cursor-pointer place-items-center rounded-xs border border-linea px-2 text-center text-sm hover:border-oro-tinta has-checked:border-oro-tinta has-checked:bg-crema has-checked:text-oro-tinta has-focus-visible:outline-2">
                    <input type="radio" name={etiqueta} className="sr-only" checked={seleccion[i] === v.id}
                      onChange={() => seleccionar(seleccion.map((id, j) => i === j ? v.id : id))} />
                    {v.texto}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset className={`${estilos.tarifas} mt-5 min-w-0 border-b border-linea`}>
            <legend className="etiqueta mb-2">{t.precio}</legend>
            {tramos.map((tramo, i) => (
              <label key={tramo.nombre} className="flex min-h-12 cursor-pointer items-center gap-2 border-b border-linea px-2 py-2 font-sans text-xs last:border-0 hover:bg-crema has-checked:bg-crema has-focus-visible:outline-2 md:text-sm">
                <input type="radio" name="tarifa" checked={activo === i} onChange={() => elegir(i)} className="shrink-0 accent-oro-tinta" />
                <span className="flex-1">{tramo.nombre}</span>
                <span className="text-xs whitespace-nowrap text-tinta-2">{tramo.rango} {t.unidad}</span>
                <span className="min-w-[4.5rem] text-right font-display text-base whitespace-nowrap">{precio(tramo.importe)}</span>
              </label>
            ))}
          </fieldset>
          <p className={`${estilos.nota} mt-2 font-sans text-xs text-oro-tinta`}>{t.aviso}</p>
          <div className={`${estilos.cantidad} mt-5 flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex items-center border border-linea font-sans text-sm">
              <button type="button" className="size-11 cursor-pointer disabled:opacity-30" disabled={!valida || cantidad <= minimo}
                onClick={() => cambiar(String(cantidad - 1))}>−</button>
              <input aria-label={t.cantidad} type="number" inputMode="numeric" min={minimo} aria-invalid={!valida}
                className="w-16 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                value={valor} onChange={(e) => cambiar(e.target.value)}
                />
              <button type="button" className="size-11 cursor-pointer disabled:opacity-30" disabled={!Number.isSafeInteger((cantidad + 1) * base)}
                onClick={() => cambiar(String(valida ? cantidad + 1 : minimo))}>+</button>
            </div>
            <output className="ml-auto text-right text-xl tabular-nums md:text-2xl">
              <span className="block font-sans text-xs text-tinta-2">{t.total}</span>
              {valida ? precio(tramos[activo].importe * cantidad) : "—"}
            </output>
          </div>
          <button type="button" disabled={!valida}
            onClick={() => {
              dialogo.current?.close();
              incluir({ clave: articulo.clave, seleccion, cantidad, exportacion });
            }}
            className={`${estilos.comprar} placa placa-oro mt-4 min-h-13 w-full cursor-pointer bg-negro px-2 font-sans text-xs font-semibold tracking-[0.12em] text-crema uppercase hover:bg-tinta-2 disabled:opacity-50`}>
            {t.agregar}
          </button>
        </div>
      </div>
    </dialog>
  );
}
