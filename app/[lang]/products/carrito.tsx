"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Idioma } from "@/lib/contenido";

const textos = {
  es: ["Carrito", "Añadir", "Quitar", "El carrito está vacío", "Se abrirá tu correo para solicitar precios y disponibilidad. El envío no confirma un pedido."],
  en: ["Cart", "Add", "Remove", "Your cart is empty", "Your email app will open to request prices and availability. Sending the email does not confirm an order."],
  nb: ["Handlekurv", "Legg til", "Fjern", "Handlekurven er tom", "E-postappen åpnes for å be om pris og tilgjengelighet. E-posten bekrefter ingen bestilling."],
  fr: ["Panier", "Ajouter", "Retirer", "Votre panier est vide", "Votre messagerie s’ouvrira pour demander les prix et les disponibilités. L’envoi ne confirme aucune commande."],
  pt: ["Carrinho", "Adicionar", "Remover", "O carrinho está vazio", "O seu e-mail abrirá para consultar preços e disponibilidade. O envio não confirma a encomenda."],
  it: ["Carrello", "Aggiungi", "Rimuovi", "Il carrello è vuoto", "Si aprirà la posta per richiedere prezzi e disponibilità. L’invio non conferma un ordine."],
  de: ["Warenkorb", "Hinzufügen", "Entfernen", "Ihr Warenkorb ist leer", "Ihr E-Mail-Programm öffnet sich zur Anfrage von Preisen und Verfügbarkeit. Der Versand bestätigt keine Bestellung."],
} satisfies Record<Idioma, string[]>;

type Articulo = {
  clave: string;
  nombre: string;
  opciones: { etiqueta: string; valores: { id: string; texto: string }[] }[];
};
type Linea = { clave: string; seleccion: string[]; cantidad: number };
const almacenamiento = "gr:carrito:v1";
const Contexto = createContext<{
  catalogo: Map<string, Articulo>;
  agregar: string;
  incluir: (linea: Linea) => void;
} | null>(null);

function descripcion(catalogo: Map<string, Articulo>, linea: Linea) {
  const articulo = catalogo.get(linea?.clave);
  if (!articulo || !Array.isArray(linea.seleccion) ||
      articulo.opciones.length !== linea.seleccion.length ||
      !Number.isSafeInteger(linea.cantidad) || linea.cantidad < 1) return null;
  const formatos = articulo.opciones.map((opcion, i) =>
    opcion.valores.find((v) => v.id === linea.seleccion[i])?.texto);
  if (formatos.some((v) => !v)) return null;
  return [articulo.nombre, ...formatos].join(" · ");
}

export function Agregar({ clave }: { clave: string }) {
  const { catalogo, agregar, incluir } = useContext(Contexto)!;
  const articulo = catalogo.get(clave)!;
  const [seleccion, seleccionar] = useState(() => articulo.opciones.map((o) => o.valores[0].id));

  return (
    <div className="mt-4 grid gap-2 font-sans text-sm">
      {articulo.opciones.map(({ etiqueta, valores }, i) => (
        valores.length === 1 ? (
          <span key={etiqueta} className="placa-formato justify-self-start">{valores[0].texto}</span>
        ) : (
          <label key={etiqueta} className="grid min-w-0 gap-1 text-xs text-tinta-2">
            {etiqueta}
            <select className="min-h-11 w-full min-w-0 rounded-sm border border-linea bg-crema px-1 text-sm text-tinta"
              value={seleccion[i]} onChange={(e) =>
                seleccionar(seleccion.map((id, j) => i === j ? e.target.value : id))}>
              {valores.map((v) => <option key={v.id} value={v.id}>{v.texto}</option>)}
            </select>
          </label>
        )
      ))}
      <button type="button" className="min-h-11 cursor-pointer rounded-sm border border-oro-tinta text-oro-tinta hover:bg-crema"
        onClick={() => incluir({ clave, seleccion, cantidad: 1 })}>
        + {agregar}
      </button>
    </div>
  );
}

type Props = {
  lang: Idioma;
  articulos: Articulo[];
  email: string;
  cerrar: string;
  solicitar: string;
  children: React.ReactNode;
};

export function Carrito({ lang, articulos, email, cerrar, solicitar, children }: Props) {
  const [titulo, agregar, quitar, vacio, nota] = textos[lang];
  const dialogo = useRef<HTMLDialogElement>(null);
  const [catalogo] = useState(() => new Map(articulos.map((a) => [a.clave, a])));
  const [lineas, actualizar] = useState<Linea[]>([]);

  useEffect(() => {
    try {
      const datos = JSON.parse(localStorage.getItem(almacenamiento) ?? "[]");
      if (Array.isArray(datos)) actualizar(datos.filter((l) => descripcion(catalogo, l)));
    } catch { /* El carrito funciona en memoria si el navegador bloquea el almacenamiento. */ }
  }, [catalogo]);

  function guardar(nuevas: Linea[]) {
    actualizar(nuevas);
    try {
      localStorage.setItem(almacenamiento, JSON.stringify(nuevas));
    } catch { /* Almacenamiento no disponible. */ }
  }

  function cambiar(linea: Linea, cantidad: number) {
    if (!Number.isSafeInteger(cantidad)) return;
    guardar(cantidad > 0
      ? lineas.map((l) => l === linea ? { ...l, cantidad } : l)
      : lineas.filter((l) => l !== linea));
  }

  function incluir(linea: Linea) {
    const previa = lineas.find((l) => l.clave === linea.clave &&
      l.seleccion.every((v, i) => v === linea.seleccion[i]));
    if (previa) cambiar(previa, previa.cantidad + 1);
    else guardar([...lineas, linea]);
    dialogo.current?.showModal();
  }

  const total = lineas.reduce((suma, l) => suma + l.cantidad, 0);
  const cuerpo = lineas.map((l) => `${l.cantidad} × ${descripcion(catalogo, l)}`).join("\r\n");
  const correo = `mailto:${email}?subject=${encodeURIComponent(solicitar)}&body=${encodeURIComponent(cuerpo)}`;

  return (
    <Contexto.Provider value={{ catalogo, agregar, incluir }}>
      {children}
      {total > 0 && (
        <button type="button" onClick={() => dialogo.current?.showModal()}
          className="fixed right-4 bottom-5 z-30 cursor-pointer rounded-sm bg-negro px-5 py-3 font-sans text-sm text-oro shadow-lg">
          {titulo} ({total})
        </button>
      )}
      <dialog ref={dialogo} aria-labelledby="titulo-carrito"
        className="m-auto max-h-[85dvh] w-md max-w-[94vw] rounded-sm bg-white p-5 text-tinta backdrop:bg-black/50">
        <div className="flex items-center justify-between">
          <h2 id="titulo-carrito" className="text-3xl">{titulo} ({total})</h2>
          <button type="button" className="size-11 cursor-pointer text-2xl" aria-label={cerrar}
            onClick={() => dialogo.current?.close()}>×</button>
        </div>
        <ul className="divide-y divide-linea">
          {lineas.map((l) => (
            <li key={JSON.stringify([l.clave, l.seleccion])} className="py-4">
              {descripcion(catalogo, l)}
              <div className="mt-2 flex items-center gap-3 font-sans text-sm">
                <button className="size-11 cursor-pointer bg-crema disabled:opacity-40"
                  disabled={l.cantidad === 1} onClick={() => cambiar(l, l.cantidad - 1)}>−</button>
                <span aria-live="polite">{l.cantidad}</span>
                <button className="size-11 cursor-pointer bg-crema" onClick={() => cambiar(l, l.cantidad + 1)}>+</button>
                <button className="ml-auto min-h-11 cursor-pointer underline" onClick={() => cambiar(l, 0)}>{quitar}</button>
              </div>
            </li>
          ))}
        </ul>
        {total ? (
          <>
            <p className="border-t border-linea py-4 font-sans text-sm text-tinta-2">{nota}</p>
            <a href={correo} className="block rounded-sm bg-oro p-3 text-center font-sans font-semibold">{solicitar}</a>
            <p className="mt-2 text-center font-sans text-xs">{email}</p>
          </>
        ) : <p className="py-5">{vacio}</p>}
      </dialog>
    </Contexto.Provider>
  );
}
