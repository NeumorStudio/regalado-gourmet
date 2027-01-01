"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Idioma } from "@/lib/contenido";
import type { Pais } from "@/lib/paises";
import { cuentas, euros, ivaIncluido, nombreDe, quedan, tarifas, textosCarrito, type Linea } from "@/lib/ventas";
import { misDatos } from "../account/acciones";
import { textosCuenta } from "../account/textos-cuenta";
import { desdeCuenta } from "../campos";
import { useCarrito } from "../products/carrito";
import { type Fallo, Formulario, ID_FORMULARIO } from "./formulario";
import { dejarPago, pedidoPagado } from "./pedir";
import { textosPedido } from "./textos-pedido";
import { guardarVisita, leerVisita } from "./visita";

const etiquetas = {
  es: ["Seguir comprando", "Resumen del pedido", "Productos", "Envío", "Explorar el catálogo"],
  en: ["Continue shopping", "Order summary", "Products", "Shipping", "Browse catalogue"],
  nb: ["Fortsett å handle", "Ordresammendrag", "Varer", "Frakt", "Se katalogen"],
  fr: ["Continuer mes achats", "Récapitulatif", "Produits", "Livraison", "Voir le catalogue"],
  pt: ["Continuar a comprar", "Resumo da encomenda", "Produtos", "Envio", "Ver catálogo"],
  it: ["Continua gli acquisti", "Riepilogo ordine", "Prodotti", "Spedizione", "Sfoglia il catalogo"],
  de: ["Weiter einkaufen", "Bestellübersicht", "Produkte", "Versand", "Zum Katalog"],
} satisfies Record<Idioma, string[]>;

function Cantidad({ linea, nombre }: { linea: Linea; nombre: string }) {
  const { cambiar, lang } = useCarrito();
  const [borrador, editar] = useState<string | null>(null);
  const { catalogo } = useCarrito();
  const stock = catalogo.get(linea.clave)!.venta.find((v) => v.id === linea.variante)!.stock;
  const texto = tarifas[lang].cantidad + " · " + nombre;
  return (
    <>
      <div className="flex w-fit items-center rounded-sm border border-linea bg-white font-sans text-sm">
        <button aria-label={`− ${texto}`} disabled={linea.cantidad <= 1}
          className="size-11 cursor-pointer hover:bg-crema disabled:cursor-default disabled:opacity-30"
          onClick={() => cambiar(linea, linea.cantidad - 1)}>−</button>
        <input type="number" inputMode="numeric" min={1} max={stock} aria-label={texto}
          className="h-10 w-14 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          value={borrador ?? linea.cantidad}
          onChange={(e) => {
            const n = e.target.valueAsNumber;
            editar(n > stock ? null : e.target.value);
            if (n >= 1) cambiar(linea, Math.min(n, stock));
          }}
          onFocus={(e) => e.target.select()} onBlur={() => editar(null)}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
        <button aria-label={`+ ${texto}`} className="size-11 cursor-pointer hover:bg-crema disabled:cursor-default disabled:opacity-30"
          disabled={linea.cantidad >= stock} onClick={() => cambiar(linea, linea.cantidad + 1)}>+</button>
      </div>
      <p role="status" className="mt-2 font-sans text-xs text-oro-tinta empty:hidden">
        {linea.cantidad >= stock && quedan(lang, stock)}
      </p>
    </>
  );
}

export default function Resumen({ email, paises, prefijos }: { email: string; paises: Pais[]; prefijos: Pais[] }) {
  const { lang, catalogo, lineas, total, cambiar, vaciar, listo } = useCarrito();
  const [enviando, marcarEnviando] = useState(false);
  // Aquí y no en el formulario: si se agota lo único que había, el formulario desaparece.
  const [error, avisar] = useState<Fallo>(null);
  const [pedido, recibir] = useState<{ numero: number; email?: string } | null>(null);
  const [previo, recordar] = useState<React.ComponentProps<typeof Formulario>["previo"]>(null);
  const [conCuenta, entrar] = useState(false);
  // Hasta saber si viene de pagar no se enseña el carrito.
  const [mirando, mirar] = useState(true);
  useEffect(() => {
    async function volver() {
      const visita = leerVisita();
      const sesion = new URLSearchParams(window.location.search).get("pago");
      const numero = sesion && await pedidoPagado(sesion).catch(() => null);
      if (numero) {
        recibir({ numero, email: visita?.cliente.email });
        // Al recargar esta página ya no hay visita: no se vacía un carrito nuevo.
        if (visita) vaciar();
        guardarVisita(null);
      } else if (visita) {
        recordar(visita);
        await dejarPago(visita.pedido).catch(() => {});
        guardarVisita(null);
      }
      // Quien no ha entrado no espera, y quien sí, como mucho tres segundos. Lo escrito antes de ir a pagar manda sobre lo guardado.
      const mio = !numero && document.cookie.includes("gr_cuenta=1")
        ? await Promise.race([misDatos().catch(() => null), new Promise<null>((r) => setTimeout(r, 3000, null))]) : null;
      if (mio) {
        const { cliente, prefijo } = visita ?? desdeCuenta(mio.datos ?? {}, prefijos);
        recordar({ cliente: { ...cliente, email: mio.email }, prefijo });
        entrar(true);
      }
      mirar(false);
    }
    volver();
    // El botón «atrás» puede devolver la página congelada, tal como estaba al salir.
    const congelada = (e: PageTransitionEvent) => { if (e.persisted) window.location.reload(); };
    window.addEventListener("pageshow", congelada);
    return () => window.removeEventListener("pageshow", congelada);
    // Solo al entrar.
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pedido]);

  const [titulo, , quitar, vacio] = textosCarrito[lang];
  const [seguir, resumen, productos, envio, explorar] = etiquetas[lang];
  const t = tarifas[lang];
  const p = textosPedido[lang];
  const precio = (centimos: number) => euros(lang, centimos);
  const detalle = lineas.map((linea) => {
    const articulo = catalogo.get(linea.clave)!;
    return { linea, articulo, variante: articulo.venta.find((v) => v.id === linea.variante)! };
  });
  const { productos: importe, impuestos, portes, total: aPagar } = cuentas(detalle.map(({ linea, articulo, variante }) =>
    ({ precio: variante.precio, iva: articulo.iva, cantidad: linea.cantidad })));
  const textoEnvio = portes ? precio(portes) : t.gratis;
  const cuerpo = [...detalle.map(({ linea, articulo, variante }) =>
    `${linea.cantidad} × ${nombreDe(articulo, linea.variante)} — ${precio(variante.precio * linea.cantidad)}`),
    "", `${productos}: ${precio(importe)}`, ...impuestos.map((i) => `${ivaIncluido(lang, i.tipo)}: ${precio(i.cuota)}`),
    `${envio}: ${textoEnvio}`, `${t.total}: ${precio(aPagar)}`].join("\r\n");
  const correo = `mailto:${email}?subject=${encodeURIComponent(resumen)}&body=${encodeURIComponent(cuerpo)}`;
  const ruta = `/${lang}/products/`;

  return (
    <section className="mx-auto min-h-[65dvh] w-full max-w-6xl px-5 pt-8 pb-20 sm:px-6 sm:pt-12" aria-busy={!listo || mirando}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mb-10">
        <h1 className="text-5xl leading-tight sm:text-6xl">{titulo}</h1>
        {total > 0 && (
          <Link href={ruta} className="inline-flex min-h-11 items-center gap-2 font-sans text-sm text-oro-tinta hover:underline">
            <span aria-hidden>←</span> {seguir}
          </Link>
        )}
      </div>
      {!listo || mirando ? null : pedido ? (
        <div role="status" className="border-y border-linea bg-crema/50 px-5 py-16 text-center">
          <h2 className="text-4xl">{p.recibido}</h2>
          <p className="mt-5 font-sans text-sm text-tinta-2">{p.numero}</p>
          <p className="mt-1 text-3xl tabular-nums">{pedido.numero}</p>
          {pedido.email && (
            <p className="mt-5 font-sans text-sm text-tinta-2">{p.siguiente} <strong className="mt-1 block text-base break-words text-tinta">{pedido.email}</strong></p>
          )}
          <Link href={ruta} className="placa placa-oro mt-8 inline-block bg-negro px-7 py-4 font-sans text-xs font-semibold tracking-widest text-crema uppercase hover:bg-tinta-2">
            {explorar} <span aria-hidden>→</span>
          </Link>
          <Link href={`/${lang}/account/`} className="mx-auto mt-4 flex min-h-11 w-fit items-center font-sans text-sm text-oro-tinta underline underline-offset-4">
            {textosCuenta[lang].ver}
          </Link>
        </div>
      ) : !total ? (
        <div className="border-y border-linea bg-crema/50 px-5 py-16 text-center">
          <svg aria-hidden className="mx-auto size-12 text-oro-tinta" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8">
            <path d="M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />
          </svg>
          <h2 className="mt-5 text-4xl">{vacio}</h2>
          {error === "stock" && <p role="alert" className="mt-4 font-sans text-sm text-tinta-2">{p.agotado}</p>}
          <Link href={ruta} className="placa placa-oro mt-8 inline-block bg-negro px-7 py-4 font-sans text-xs font-semibold tracking-widest text-crema uppercase hover:bg-tinta-2">
            {explorar} <span aria-hidden>→</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-9 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14">
          <div className="min-w-0">
            <div className="flex items-center justify-between border-b border-tinta pb-4">
              <h2 className="etiqueta">{productos} ({total} {t.unidad})</h2>
              <span className="etiqueta text-right">{t.total} · {t.conIva}</span>
            </div>
            <ul className="divide-y divide-linea border-b border-linea">
              {detalle.map(({ linea, articulo: a, variante }) => {
                const formato = variante.texto;
                const nombre = [a.titulo, a.antetitulo, formato].filter(Boolean).join(" · ");
                return (
                  <li key={JSON.stringify([linea.clave, linea.variante])}
                    className="grid grid-cols-[5.5rem_1fr] items-start gap-x-4 gap-y-3 py-6 sm:grid-cols-[8rem_1fr_auto] sm:gap-x-6 sm:py-7">
                    <div className="grabado relative aspect-square overflow-hidden rounded-sm border border-linea bg-crema sm:row-span-2">
                      {a.foto && <Image src={a.foto} alt="" width={256} height={256} className="h-full w-full object-contain p-1.5" />}
                    </div>
                    <div className="min-w-0">
                      {a.antetitulo && <p className="etiqueta">{a.antetitulo}</p>}
                      <h3 className="text-lg leading-snug text-balance sm:text-xl">{a.titulo}</h3>
                      {(formato || a.caracter) && <p className="mt-1 font-sans text-sm text-tinta-2">{formato || a.caracter}</p>}
                      <p className="mt-1 font-sans text-xs text-tinta-2">{precio(variante.precio)}/{t.unidad}</p>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:contents">
                      <div className="w-fit sm:col-start-2 sm:row-start-2">
                        <Cantidad linea={linea} nombre={nombre} />
                      </div>
                      <p className="ml-auto text-lg tabular-nums sm:col-start-3 sm:row-start-1 sm:text-xl">
                        {precio(variante.precio * linea.cantidad)}
                      </p>
                    </div>
                    <button className="col-span-2 flex min-h-11 cursor-pointer items-center justify-self-end gap-2 font-sans text-sm text-tinta-2 underline-offset-4 hover:text-oro-tinta hover:underline sm:col-span-1 sm:col-start-3 sm:row-start-2"
                      aria-label={`${quitar} · ${nombre}`} onClick={() => { avisar(null); cambiar(linea, 0); }}>
                      <svg aria-hidden viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.5" className="size-4">
                        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                      </svg>{quitar}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Formulario lang={lang} paises={paises} prefijos={prefijos} lineas={lineas} total={aPagar} correo={correo}
              error={error} avisar={avisar} enviando={marcarEnviando} previo={previo} correoFijo={conCuenta} />
          </div>
          <aside className="rounded-sm bg-negro p-2 text-crema lg:sticky lg:top-28">
            <div className="border border-oro/35 px-5 py-7 sm:px-6">
              <h2 className="text-3xl leading-tight text-oro">{resumen}</h2>
              <dl className="mt-6 grid gap-4 font-sans text-sm tabular-nums">
                <div className="flex justify-between gap-3"><dt>{productos} ({total})</dt><dd>{precio(importe)}</dd></div>
                {impuestos.map((i) => (
                  <div key={i.tipo} className="-mt-2 flex justify-between gap-3 text-xs text-crema/70"><dt>{ivaIncluido(lang, i.tipo)}</dt><dd>{precio(i.cuota)}</dd></div>
                ))}
                <div className="flex justify-between gap-3"><dt>{envio}</dt><dd>{textoEnvio}</dd></div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-oro/35 pt-5 font-display">
                  <dt className="text-base">{t.total}</dt><dd className="text-2xl" aria-live="polite">{precio(aPagar)}</dd>
                </div>
              </dl>
              <p className="mt-2 font-sans text-xs text-oro">{t.aviso}<br />{t.entrega}<br /><Link href={`/${lang}/contact/`} className="underline underline-offset-2">{t.exportar}</Link></p>
              <button type="submit" form={ID_FORMULARIO} disabled={enviando}
                className="placa oro-lamina mt-7 block w-full cursor-pointer px-3 py-4 text-center font-sans text-xs font-semibold tracking-widest text-negro uppercase disabled:cursor-default disabled:opacity-60">
                {enviando ? p.enviando : <>{t.pedir} <span aria-hidden>→</span></>}
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
