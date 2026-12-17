"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FichaCompra } from "./ficha-compra";
import { textosCarrito, minimoExportacion, type Articulo, type Linea } from "@/lib/ventas";
import type { Idioma } from "@/lib/contenido";

const almacenamiento = "gr:carrito:v1";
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
} | null>(null);

export function useCarrito() {
  return useContext(Contexto)!;
}

export function descripcion(catalogo: Map<string, Articulo>, linea: Linea) {
  const articulo = catalogo.get(linea?.clave);
  if (!articulo || (linea.exportacion && linea.cantidad < minimoExportacion) || !Array.isArray(linea.seleccion) ||
      articulo.opciones.length !== linea.seleccion.length ||
      !Number.isSafeInteger(linea.cantidad) || linea.cantidad < 1) return null;
  const formatos = articulo.opciones.map((opcion, i) =>
    opcion.valores.find((v) => v.id === linea.seleccion[i])?.texto);
  if (formatos.some((v) => !v)) return null;
  return [articulo.antetitulo, articulo.titulo, articulo.caracter, ...formatos].filter(Boolean).join(" · ");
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

export function Agregar({ clave }: { clave: string }) {
  const { abrir, agregar } = useCarrito();
  return (
    <div className="mt-auto">
      <button type="button" className="placa placa-oro mt-5 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 bg-negro px-2 font-sans text-xs font-semibold tracking-[0.12em] text-crema uppercase hover:bg-tinta-2"
        aria-haspopup="dialog" onClick={() => abrir(clave)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.5" className="size-5 shrink-0 text-oro">
          <path d="M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4" />
        </svg>
        {agregar}
      </button>
    </div>
  );
}

type Props = {
  lang: Idioma;
  articulos: Articulo[];
  cerrar: string;
  children: React.ReactNode;
};

export function Carrito({ lang, articulos, cerrar, children }: Props) {
  const [titulo, agregar] = textosCarrito[lang];
  const router = useRouter();
  const [listo, marcarListo] = useState(false);
  const [catalogo] = useState(() => new Map(articulos.map((a) => [a.clave, a])));
  const [producto, mostrar] = useState<Articulo | null>(null);
  const [lineas, actualizar] = useState<Linea[]>([]);

  useEffect(() => {
    try {
      const datos = JSON.parse(localStorage.getItem(almacenamiento) ?? "[]");
      if (Array.isArray(datos)) actualizar(datos.filter((l) => descripcion(catalogo, l)));
    } catch { /* El carrito funciona en memoria si el navegador bloquea el almacenamiento. */ }
    marcarListo(true);
  }, [catalogo]);

  function guardar(nuevas: Linea[]) {
    actualizar(nuevas);
    try {
      localStorage.setItem(almacenamiento, JSON.stringify(nuevas));
    } catch { /* Almacenamiento no disponible. */ }
  }

  function cambiar(linea: Linea, cantidad: number) {
    if (!Number.isSafeInteger(cantidad) || (cantidad !== 0 && cantidad < (linea.exportacion ? minimoExportacion : 1))) return;
    guardar(cantidad > 0
      ? lineas.map((l) => l === linea ? { ...l, cantidad } : l)
      : lineas.filter((l) => l !== linea));
  }

  function incluir(linea: Linea) {
    const previa = lineas.find((l) => l.clave === linea.clave && !!l.exportacion === linea.exportacion &&
      l.seleccion.every((v, i) => v === linea.seleccion[i]));
    if (previa) cambiar(previa, previa.cantidad + linea.cantidad);
    else guardar([...lineas, linea]);
    mostrar(null);
    router.push(`/${lang}/cart/`);
  }

  const total = lineas.reduce((suma, l) => suma + l.cantidad, 0);

  return (
    <Contexto.Provider value={{
      agregar, titulo, total,
      abrir: (clave) => mostrar(catalogo.get(clave)!),
      lang, listo, catalogo, lineas, cambiar,
    }}>
      {children}
      {producto && (
        <FichaCompra articulo={producto} lang={lang} cerrar={cerrar}
          salir={() => mostrar(null)} incluir={incluir} />
      )}
    </Contexto.Provider>
  );
}
