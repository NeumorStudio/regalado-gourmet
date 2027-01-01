"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FichaCompra } from "./ficha-compra";
import { textosAviso, textosCarrito, tarifas, euros, type Articulo, type Linea } from "@/lib/ventas";
import type { Idioma } from "@/lib/contenido";

const almacenamiento = "gr:carrito:v2";
const Contexto = createContext<{
  abrir: (clave: string) => void;
  agregar: string;
  titulo: string;
  total: number;
  lang: Idioma;
  listo: boolean;
  catalogo: Map<string, Articulo>;
  lineas: Linea[];
  cambiar: (linea: Linea, cantidad: number) => void;
  vaciar: () => void;
} | null>(null);

export function useCarrito() {
  return useContext(Contexto)!;
}

/** Quita lo que ya no se vende y baja las cantidades a lo que queda. */
function ajustar(catalogo: Map<string, Articulo>, lineas: Linea[]) {
  return lineas.flatMap((l) => {
    const stock = catalogo.get(l?.clave)?.venta.find((v) => v.id === l.variante)?.stock ?? 0;
    if (stock < 1 || !Number.isSafeInteger(l.cantidad) || l.cantidad < 1) return [];
    return [l.cantidad > stock ? { ...l, cantidad: stock } : l];
  });
}

export function BotonCarrito({ cerrarMenu }: { cerrarMenu: () => void }) {
  const { titulo, total, lang } = useCarrito();
  return (
    <Link href={`/${lang}/cart/`} aria-label={`${titulo} (${total})`} onClick={cerrarMenu}
      className="relative ml-auto grid size-11 shrink-0 cursor-pointer place-items-center text-[var(--tinta-nav-fuerte)] hover:text-[var(--tinta-nav-activo)] lg:ml-0">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-6">
        <path d="M1.5 3H4l3.2 12.2a2 2 0 0 0 2 1.5h9.3M5 6h17l-2.2 7H6.7" />
        <circle cx="9" cy="20.5" r="1.15" />
        <circle cx="18" cy="20.5" r="1.15" />
      </svg>
      {total > 0 && (
        <span aria-hidden="true" className="absolute -top-0.5 left-6 grid h-5 min-w-5 place-items-center rounded-full bg-oro px-1 font-sans text-[0.65rem] font-bold text-negro shadow-sm">
          {total > 999 ? "999+" : total}
        </span>
      )}
    </Link>
  );
}

/** Precio y botón de lo que se vende. Lo demás enseña `children`: los formatos en que se sirve. */
export function Agregar({ clave, agotado, children }: { clave: string; agotado?: boolean; children?: React.ReactNode }) {
  const { abrir, agregar, catalogo, lang } = useCarrito();
  const venta = catalogo.get(clave)?.venta;
  // Sin `venta` no se vende online: lo dice, sin precio y sin botón. «Sin stock» es para lo que sí se vende y está agotado, o espera precio (`agotado`).
  const precios = [...new Set(venta?.map((v) => v.precio))].sort((a, b) => a - b);
  return (
    <>
    {!venta && children}
    <div className="mt-auto">
      {venta && (
        <p className="mt-3 text-lg tabular-nums">
          {precios.map((p) => euros(lang, p)).join(" – ")}
          <span className="block font-sans text-xs text-tinta-2">{tarifas[lang].conIva}</span>
        </p>
      )}
      {!venta?.some((v) => v.stock > 0) ? (
        <p className={`${venta ? "mt-2" : "mt-5"} flex min-h-12 items-center justify-center border border-linea px-2 text-center font-sans text-xs text-tinta-2`}>
          {venta || agotado ? tarifas[lang].agotado : tarifas[lang].noOnline}
        </p>
      ) : (
      <button type="button" className="placa placa-oro mt-2 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 bg-negro px-2 font-sans text-xs font-semibold tracking-[0.12em] text-crema uppercase hover:bg-tinta-2"
        aria-haspopup="dialog" onClick={() => abrir(clave)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.5" className="size-5 shrink-0 text-oro">
          <path d="M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />
        </svg>
        {agregar}
      </button>
      )}
    </div>
    </>
  );
}

type Props = {
  lang: Idioma;
  articulos: Articulo[];
  cerrar: string;
  formato: string;
  children: React.ReactNode;
};

export function Carrito({ lang, articulos, cerrar, formato, children }: Props) {
  const [titulo, agregar] = textosCarrito[lang];
  const [enAviso, enlaceAviso] = textosAviso[lang];
  const pagina = usePathname();
  const [listo, marcarListo] = useState(false);
  const catalogo = useMemo(() => new Map(articulos.map((a) => [a.clave, a])), [articulos]);
  const [producto, mostrar] = useState<Articulo | null>(null);
  const [anadido, avisar] = useState<Linea | null>(null);
  const [guardadas, actualizar] = useState<Linea[]>([]);
  const lineas = useMemo(() => ajustar(catalogo, guardadas), [catalogo, guardadas]);

  useEffect(() => {
    try {
      const datos = JSON.parse(localStorage.getItem(almacenamiento) ?? "[]");
      if (Array.isArray(datos)) actualizar(datos);
    } catch { /* El carrito funciona en memoria si el navegador bloquea el almacenamiento. */ }
    marcarListo(true);
  }, []);

  // La ficha vive en la plantilla común: sin esto seguiría abierta al ir a otra página.
  useEffect(() => {
    mostrar(null);
    avisar(null);
  }, [pagina]);

  useEffect(() => {
    if (!anadido) return;
    const reloj = setTimeout(() => avisar(null), 7000);
    return () => clearTimeout(reloj);
  }, [anadido]);

  function guardar(nuevas: Linea[]) {
    actualizar(nuevas);
    try {
      localStorage.setItem(almacenamiento, JSON.stringify(nuevas));
    } catch { /* Almacenamiento no disponible. */ }
  }

  function cambiar(linea: Linea, cantidad: number) {
    if (cantidad !== 0 && ajustar(catalogo, [{ ...linea, cantidad }])[0]?.cantidad !== cantidad) return;
    guardar(cantidad > 0
      ? lineas.map((l) => l === linea ? { ...l, cantidad } : l)
      : lineas.filter((l) => l !== linea));
  }

  function incluir(linea: Linea) {
    const previa = lineas.find((l) => l.clave === linea.clave && l.variante === linea.variante);
    const stock = catalogo.get(linea.clave)!.venta.find((v) => v.id === linea.variante)!.stock;
    if (previa) cambiar(previa, Math.min(stock, previa.cantidad + linea.cantidad));
    else guardar([...lineas, linea]);
    mostrar(null);
    avisar(linea);
  }

  const total = lineas.reduce((suma, l) => suma + l.cantidad, 0);

  return (
    <Contexto.Provider value={{
      agregar, titulo, total,
      abrir: (clave) => mostrar(catalogo.get(clave)!),
      lang, listo, catalogo, lineas, cambiar, vaciar: () => guardar([]),
    }}>
      {children}
      {producto && (
        <FichaCompra articulo={producto} lang={lang} cerrar={cerrar} formato={formato}
          salir={() => mostrar(null)} incluir={incluir} lineas={lineas} />
      )}
      {/* Siempre en la página, aunque vacío: así los lectores de pantalla leen el aviso al aparecer. */}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center sm:inset-x-6 sm:bottom-6 sm:justify-end">
        {anadido && (
          <div className="entra pointer-events-auto flex w-full max-w-md items-center justify-between gap-5 rounded-sm bg-negro py-3 pr-3 pl-5 font-sans text-sm text-crema shadow-2xl">
            <p className="min-w-0">
              <span className="block font-semibold text-oro">{enAviso}</span>
              <span className="block truncate text-xs">{catalogo.get(anadido.clave)?.titulo}</span>
            </p>
            <Link href={`/${lang}/cart/`} className="flex min-h-11 shrink-0 items-center px-3 text-xs font-semibold underline underline-offset-4 hover:text-oro">
              {enlaceAviso}
            </Link>
          </div>
        )}
      </div>
    </Contexto.Provider>
  );
}
