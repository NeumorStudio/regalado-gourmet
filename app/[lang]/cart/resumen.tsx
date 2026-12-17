"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Idioma } from "@/lib/contenido";
import { calcularTarifa, minimoExportacion, tarifas, textosCarrito, type Linea } from "@/lib/ventas";
import { descripcion, useCarrito } from "../products/carrito";

const etiquetas = {
  es: ["Seguir comprando", "Resumen del pedido", "Productos", "Descuento por volumen", "Envío", "Por confirmar", "Total estimado", "Explorar el catálogo"],
  en: ["Continue shopping", "Order summary", "Products", "Volume discount", "Shipping", "To be confirmed", "Estimated total", "Browse catalogue"],
  nb: ["Fortsett å handle", "Ordresammendrag", "Varer", "Kvantumsrabatt", "Frakt", "Avklares senere", "Estimert total", "Se katalogen"],
  fr: ["Continuer mes achats", "Récapitulatif", "Produits", "Remise quantitative", "Livraison", "À confirmer", "Total estimé", "Voir le catalogue"],
  pt: ["Continuar a comprar", "Resumo da encomenda", "Produtos", "Desconto por volume", "Envio", "A confirmar", "Total estimado", "Ver catálogo"],
  it: ["Continua gli acquisti", "Riepilogo ordine", "Prodotti", "Sconto quantità", "Spedizione", "Da confermare", "Totale stimato", "Sfoglia il catalogo"],
  de: ["Weiter einkaufen", "Bestellübersicht", "Produkte", "Mengenrabatt", "Versand", "Noch offen", "Geschätzter Gesamtbetrag", "Zum Katalog"],
} satisfies Record<Idioma, string[]>;

function Cantidad({ linea, nombre }: { linea: Linea; nombre: string }) {
  const { cambiar, lang } = useCarrito();
  const [borrador, editar] = useState<string | null>(null);
  const minimo = linea.exportacion ? minimoExportacion : 1;
  const texto = tarifas[lang].cantidad + " · " + nombre;
  return (
    <div className="flex items-center rounded-sm border border-linea bg-white font-sans text-sm">
      <button aria-label={`− ${texto}`} disabled={linea.cantidad <= minimo}
        className="size-11 cursor-pointer hover:bg-crema disabled:cursor-default disabled:opacity-30"
        onClick={() => cambiar(linea, linea.cantidad - 1)}>−</button>
      <input type="number" inputMode="numeric" min={minimo} aria-label={texto}
        className="h-10 w-14 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        value={borrador ?? linea.cantidad}
        onChange={(e) => {
          editar(e.target.value);
          const n = e.target.valueAsNumber;
          if (n >= minimo && Number.isSafeInteger(n)) cambiar(linea, n);
        }}
        onFocus={(e) => e.target.select()} onBlur={() => editar(null)}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      <button aria-label={`+ ${texto}`} className="size-11 cursor-pointer hover:bg-crema"
        onClick={() => cambiar(linea, linea.cantidad + 1)}>+</button>
    </div>
  );
}

export default function Resumen({ email, solicitar }: { email: string; solicitar: string }) {
  const { lang, catalogo, lineas, total, cambiar, listo } = useCarrito();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const [titulo, , quitar, vacio, nota] = textosCarrito[lang];
  const [seguir, resumen, productos, descuento, envio, pendiente, estimado, explorar] = etiquetas[lang];
  const t = tarifas[lang];
  const euros = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  const precio = (centimos: number) => euros.format(centimos / 100);
  const detalle = lineas.map((linea) => ({
    linea, articulo: catalogo.get(linea.clave)!, ...calcularTarifa(lang, linea),
  }));
  const bruto = detalle.reduce((s, d) => s + d.base * d.linea.cantidad, 0);
  const importe = detalle.reduce((s, d) => s + d.tarifa.importe * d.linea.cantidad, 0);
  const cuerpo = detalle.map(({ linea, tarifa }) =>
    `${linea.cantidad} × ${descripcion(catalogo, linea)} — ${tarifa.nombre}`).join("\r\n");
  const correo = `mailto:${email}?subject=${encodeURIComponent(solicitar)}&body=${encodeURIComponent(cuerpo)}`;
  const ruta = `/${lang}/products/`;

  return (
    <section className="mx-auto min-h-[65dvh] w-full max-w-6xl px-5 pt-8 pb-20 sm:px-6 sm:pt-12" aria-busy={!listo}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mb-10">
        <h1 className="text-5xl leading-tight sm:text-6xl">{titulo}</h1>
        {total > 0 && (
          <Link href={ruta} className="inline-flex min-h-11 items-center gap-2 font-sans text-sm text-oro-tinta hover:underline">
            <span aria-hidden>←</span> {seguir}
          </Link>
        )}
      </div>
      {!listo ? null : !total ? (
        <div className="border-y border-linea bg-crema/50 px-5 py-16 text-center">
          <svg aria-hidden className="mx-auto size-12 text-oro-tinta" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8">
            <path d="M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />
          </svg>
          <h2 className="mt-5 text-4xl">{vacio}</h2>
          <Link href={ruta} className="placa placa-oro mt-8 inline-block bg-negro px-7 py-4 font-sans text-xs font-semibold tracking-widest text-crema uppercase hover:bg-tinta-2">
            {explorar} <span aria-hidden>→</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-9 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14">
          <div className="min-w-0">
            <div className="flex items-center justify-between border-b border-tinta pb-4">
              <h2 className="etiqueta">{productos} ({total} {t.unidad})</h2>
              <span className="etiqueta">{t.total}</span>
            </div>
            <ul className="divide-y divide-linea border-b border-linea">
              {detalle.map(({ linea, articulo: a, tarifa }) => {
                const formato = a.opciones.map((op, i) => op.valores.find((v) => v.id === linea.seleccion[i])?.texto).join(" · ");
                const nombre = [a.titulo, a.antetitulo, formato, tarifa.nombre].filter(Boolean).join(" · ");
                return (
                  <li key={JSON.stringify([linea.clave, linea.seleccion, linea.exportacion])}
                    className="grid grid-cols-[5.5rem_1fr] items-start gap-x-4 gap-y-3 py-6 sm:grid-cols-[8rem_1fr_auto] sm:gap-x-6 sm:py-7">
                    <div className="grabado relative aspect-square overflow-hidden rounded-sm border border-linea bg-crema sm:row-span-2">
                      {a.foto && <Image src={a.foto} alt="" width={256} height={256} className="h-full w-full object-contain p-1.5" />}
                    </div>
                    <div className="min-w-0">
                      {a.antetitulo && <p className="etiqueta">{a.antetitulo}</p>}
                      <h3 className="text-lg leading-snug text-balance sm:text-xl">{a.titulo}</h3>
                      {(formato || a.caracter) && <p className="mt-1 font-sans text-sm text-tinta-2">{formato || a.caracter}</p>}
                      <p className="mt-1 font-sans text-xs text-tinta-2">{tarifa.nombre} · {precio(tarifa.importe)}/{t.unidad}</p>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:contents">
                      <div className="w-fit sm:col-start-2 sm:row-start-2">
                        <Cantidad linea={linea} nombre={nombre} />
                      </div>
                      <p className="ml-auto text-lg tabular-nums sm:col-start-3 sm:row-start-1 sm:text-xl">
                        {precio(tarifa.importe * linea.cantidad)}
                      </p>
                    </div>
                    <button className="col-span-2 flex min-h-11 cursor-pointer items-center justify-self-end gap-2 font-sans text-sm text-tinta-2 underline-offset-4 hover:text-oro-tinta hover:underline sm:col-span-1 sm:col-start-3 sm:row-start-2"
                      aria-label={`${quitar} · ${nombre}`} onClick={() => cambiar(linea, 0)}>
                      <svg aria-hidden viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.5" className="size-4">
                        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                      </svg>{quitar}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <aside className="rounded-sm bg-negro p-2 text-crema lg:sticky lg:top-28">
            <div className="border border-oro/35 px-5 py-7 sm:px-6">
              <h2 className="text-3xl leading-tight text-oro">{resumen}</h2>
              <dl className="mt-6 grid gap-4 font-sans text-sm tabular-nums">
                <div className="flex justify-between gap-3"><dt>{productos} ({total})</dt><dd>{precio(bruto)}</dd></div>
                {bruto > importe && <div className="flex justify-between gap-3 text-oro"><dt>{descuento}</dt><dd>−{precio(bruto - importe)}</dd></div>}
                <div className="flex justify-between gap-3"><dt>{envio}</dt><dd>{pendiente}</dd></div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-oro/35 pt-5 font-display">
                  <dt className="text-base">{estimado}</dt><dd className="text-2xl" aria-live="polite">{precio(importe)}</dd>
                </div>
              </dl>
              <p className="mt-2 font-sans text-xs text-oro">{t.aviso}</p>
              <a href={correo} className="placa oro-lamina mt-7 block px-3 py-4 text-center font-sans text-xs font-semibold tracking-widest text-negro uppercase">
                {solicitar} <span aria-hidden>→</span>
              </a>
              <p className="mt-4 font-sans text-xs leading-relaxed text-crema/80">{nota}</p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
