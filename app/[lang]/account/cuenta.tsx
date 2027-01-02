"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { limpiarCliente, revisarCliente, type Errores } from "@/lib/cliente";
import type { Idioma } from "@/lib/contenido";
import type { Pais } from "@/lib/paises";
import { euros, tarifas } from "@/lib/ventas";
import { Campos, desdeCuenta, senalar } from "../campos";
import { textosPedido } from "../cart/textos-pedido";
import { borrar, entrar, guardar, pedirBorrado, pedirCodigo, salir, verCuenta, type Problema, type Resultado, type Vista } from "./acciones";
import { textosCuenta } from "./textos-cuenta";

const BOTON = "placa placa-oro cursor-pointer bg-negro px-7 py-4 font-sans text-xs font-semibold tracking-widest text-crema uppercase hover:bg-tinta-2 disabled:cursor-default disabled:opacity-60";
const ENLACE = "min-h-11 cursor-pointer font-sans text-sm text-oro-tinta underline underline-offset-4 disabled:cursor-default disabled:opacity-60";
const CAMPO = "w-full min-w-0 rounded-sm border border-linea bg-white px-3 py-2.5 text-base text-tinta";

const PEDIDO = "gr:codigo";

/** Una acción cada vez. Si no hay conexión, cuenta como fallo. */
function useAccion() {
  const [ocupado, empezar] = useTransition();
  const [error, avisar] = useState<Problema | null>(null);
  const hacer = (accion: () => Promise<Resultado>, bien: () => void, mal?: (r: NonNullable<Resultado>) => void) => {
    if (ocupado) return;
    avisar(null);
    empezar(async () => {
      const r = await accion().catch((): Resultado => ({ error: "fallo" }));
      if (!r) return bien();
      avisar(r.error);
      mal?.(r);
    });
  };
  return { ocupado, error, avisar, hacer };
}

function Aviso({ lang, error }: { lang: Idioma; error: Problema | null }) {
  return (
    <div role="alert" className="font-sans text-sm">
      {error && <p className="mt-5 border-l-2 border-oro bg-crema px-4 py-3">{textosCuenta[lang].errores[error]}</p>}
    </div>
  );
}

function Codigo({ lang, id }: { lang: Idioma; id: string }) {
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-tinta-2">{textosCuenta[lang].codigo}</label>
      <input id={id} name="codigo" required inputMode="numeric" autoComplete="one-time-code" maxLength={20} autoFocus
        className={`${CAMPO} text-center text-xl tracking-[0.3em] tabular-nums`} />
    </>
  );
}

function Entrada({ lang, aviso, dentro }: { lang: Idioma; aviso: string | null; dentro: () => void }) {
  const t = textosCuenta[lang];
  const p = textosPedido[lang];
  const [email, fijar] = useState("");
  const [enviado, mostrar] = useState(false);
  // En el móvil, ir a mirar el correo puede recargar esta página: al volver sigue pidiendo el código.
  useEffect(() => {
    try {
      const pedido = JSON.parse(sessionStorage.getItem(PEDIDO) ?? "null");
      if (!pedido || Date.now() - pedido.momento > 10 * 60 * 1000) return;
      fijar(pedido.email);
      mostrar(true);
    } catch { /* Sin almacenamiento queda el enlace «ya tengo un código». */ }
  }, []);
  function marcar(si: boolean) {
    mostrar(si);
    try {
      if (si) sessionStorage.setItem(PEDIDO, JSON.stringify({ email: email.trim(), momento: Date.now() }));
      else sessionStorage.removeItem(PEDIDO);
    } catch { /* Almacenamiento no disponible. */ }
  }
  const { ocupado, error, avisar, hacer } = useAccion();
  const pedir = (correo: string, web = "") => hacer(() => pedirCodigo({ email: correo, lang, web }), () => marcar(true));

  return (
    <div className="mx-auto max-w-md">
      {aviso && <p role="status" className="mb-8 border-l-2 border-oro bg-crema px-4 py-3 font-sans text-sm">{aviso}</p>}
      <h2 className="text-3xl leading-tight">{t.entra}</h2>
      {!enviado ? (
        <form noValidate className="mt-4 font-sans text-sm" onSubmit={(e) => {
          e.preventDefault();
          const correo = email.trim();
          // Sin escribir nada no hace falta preguntar al servidor.
          if (!correo) return avisar("email");
          pedir(correo, String(new FormData(e.currentTarget).get("web") ?? ""));
        }}>
          <p className="leading-relaxed text-tinta-2">{t.explica}</p>
          <label htmlFor="cuenta-email" className="mt-6 mb-1.5 block text-tinta-2">{p.email}</label>
          <input id="cuenta-email" name="email" type="email" autoComplete="email" required maxLength={200} className={CAMPO}
            value={email} onChange={(e) => fijar(e.target.value)} />
          <div aria-hidden className="hidden"><input name="web" tabIndex={-1} autoComplete="off" /></div>
          <Aviso lang={lang} error={error} />
          <button disabled={ocupado} className={`${BOTON} mt-6 w-full`}>{ocupado ? t.enviando : t.pedir}</button>
          <button type="button" disabled={ocupado} className={`${ENLACE} mt-3 block`}
            onClick={() => { if (email.trim()) { avisar(null); mostrar(true); } else avisar("email"); }}>{t.tengo}</button>
          <p className="mt-2 text-xs leading-relaxed text-tinta-2">
            <Link href={`/${lang}/privacy/`} target="_blank" className="text-oro-tinta underline underline-offset-2">{p.privacidad}</Link>
          </p>
        </form>
      ) : (
        <form noValidate className="mt-4 font-sans text-sm" onSubmit={(e) => {
          e.preventDefault();
          const datos = new FormData(e.currentTarget);
          const codigo = String(datos.get("codigo"));
          hacer(() => entrar({ email: email.trim(), codigo, recordar: datos.has("recordar") }), () => { marcar(false); dentro(); });
        }}>
          <p role="status" className="leading-relaxed text-tinta-2">
            {t.enviado} <strong className="break-words text-tinta">{email.trim()}</strong>. {t.espera}
          </p>
          <div className="mt-6"><Codigo lang={lang} id="cuenta-codigo" /></div>
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-tinta-2">
            <input type="checkbox" name="recordar" className="size-4 shrink-0 accent-negro" />
            {t.recordar}
          </label>
          <Aviso lang={lang} error={error} />
          <button disabled={ocupado} className={`${BOTON} mt-6 w-full`}>{t.entrar}</button>
          <div className="mt-3 flex flex-wrap justify-between gap-x-6">
            <button type="button" disabled={ocupado} className={ENLACE} onClick={() => pedir(email.trim())}>{t.otro}</button>
            <button type="button" disabled={ocupado} className={ENLACE} onClick={() => { avisar(null); marcar(false); }}>{t.cambiar}</button>
          </div>
        </form>
      )}
    </div>
  );
}

function Pedidos({ lang, pedidos }: { lang: Idioma; pedidos: Vista["pedidos"] }) {
  const t = textosCuenta[lang];
  return (
    <section>
      <h2 className="border-b border-tinta pb-4 text-3xl leading-tight">{t.pedidos}</h2>
      {!pedidos.length && <p className="mt-6 font-sans text-sm text-tinta-2">{t.ninguno}</p>}
      <ul className="divide-y divide-linea">
        {pedidos.map((p) => (
          <li key={p.numero}>
            <details className="group">
              <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-5 gap-y-1 py-5 [&::-webkit-details-marker]:hidden">
                <span className="text-lg">{t.pedido} {p.numero}</span>
                <span className="font-sans text-sm text-tinta-2">{p.fecha}</span>
                <span className="etiqueta">{t.estados[p.estado]}</span>
                <span className="ml-auto flex items-baseline gap-3">
                  <span className="text-lg tabular-nums">{euros(lang, p.total)}</span>
                  <span aria-hidden className="text-xs text-tinta-2 transition-transform group-open:rotate-180">▾</span>
                </span>
              </summary>
              <div className="pb-6 font-sans text-sm">
                <ul className="grid gap-3">
                  {p.lineas.map((l, i) => (
                    <li key={i} className="flex justify-between gap-4">
                      <span className="min-w-0">{l.cantidad} × {l.titulo}{l.detalle && <span className="text-tinta-2"> · {l.detalle}</span>}</span>
                      <span className="tabular-nums">{euros(lang, l.precio * l.cantidad)}</span>
                    </li>
                  ))}
                  <li className="flex justify-between gap-4 text-tinta-2">
                    <span>{textosPedido[lang].envio}</span><span className="tabular-nums">{p.envio ? euros(lang, p.envio) : tarifas[lang].gratis}</span>
                  </li>
                  <li className="flex justify-between gap-4 border-t border-linea pt-3">
                    <span>{tarifas[lang].total} · {tarifas[lang].conIva}</span><span className="tabular-nums">{euros(lang, p.total)}</span>
                  </li>
                </ul>
                <p className="mt-5 leading-relaxed break-words text-tinta-2">
                  <span className="etiqueta block">{t.entrega}</span>
                  {p.entrega.map((linea, i) => <span key={i} className="block">{linea}</span>)}
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MisDatos({ lang, paises, prefijos, datos, fuera }: { lang: Idioma; paises: Pais[]; prefijos: Pais[]; datos: Vista["datos"]; fuera: (error: Problema) => void }) {
  const t = textosCuenta[lang];
  const [errores, marcar] = useState<Errores>({});
  const [guardado, avisarGuardado] = useState(false);
  const { ocupado, error, hacer } = useAccion();
  const [previo] = useState(() => datos && desdeCuenta(datos, prefijos));

  return (
    <section>
      <h2 className="text-3xl leading-tight">{t.datos}</h2>
      <p className="mt-2 font-sans text-sm text-tinta-2">{t.uso}</p>
      <form noValidate onChange={() => avisarGuardado(false)} onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const crudo = Object.fromEntries(new FormData(form));
        const cliente = limpiarCliente(crudo);
        const { email: _, ...campos } = revisarCliente(cliente);
        avisarGuardado(false);
        senalar(form, campos, marcar);
        if (Object.keys(campos).length) return;
        hacer(() => guardar({ datos: cliente, prefijo: String(crudo.prefijo) }), () => avisarGuardado(true), (r) => {
          if (r.error === "sesion") fuera("sesion");
          else if (r.campos) senalar(form, r.campos, marcar);
        });
      }}>
        <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4 font-sans text-sm sm:grid-cols-2">
          <Campos lang={lang} paises={paises} prefijos={prefijos} previo={previo?.cliente} prefijoPrevio={previo?.prefijo}
            errores={errores} marcar={marcar} sin={["email", "notas"]} />
        </div>
        <Aviso lang={lang} error={error} />
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <button disabled={ocupado} className={BOTON}>{t.guardar}</button>
          <p role="status" className="font-sans text-sm text-oro-tinta">{guardado && t.guardado}</p>
        </div>
      </form>
    </section>
  );
}

function Borrar({ lang, email, hecho, fuera }: { lang: Idioma; email: string; hecho: () => void; fuera: (error: Problema) => void }) {
  const t = textosCuenta[lang];
  const [paso, ir] = useState<"cerrado" | "aviso" | "codigo">("cerrado");
  const { ocupado, error, avisar, hacer } = useAccion();
  const mal = (r: NonNullable<Resultado>) => { if (r.error === "sesion") fuera("sesion"); };
  const pedir = () => hacer(() => pedirBorrado(lang), () => ir("codigo"), mal);

  if (paso === "cerrado") return <button className={ENLACE} onClick={() => ir("aviso")}>{t.borrar}</button>;
  return (
    <section className="max-w-md border border-linea bg-crema/50 p-5 font-sans text-sm">
      <h2 className="font-display text-2xl">{t.borrar}</h2>
      <p className="mt-3 leading-relaxed text-tinta-2">{t.aviso}</p>
      {paso === "aviso" ? (
        <>
          <Aviso lang={lang} error={error} />
          <button disabled={ocupado} className={`${BOTON} mt-5 w-full`} onClick={pedir}>{ocupado ? t.enviando : t.seguir}</button>
        </>
      ) : (
        <form noValidate className="mt-5" onSubmit={(e) => {
          e.preventDefault();
          const codigo = String(new FormData(e.currentTarget).get("codigo"));
          hacer(() => borrar({ codigo, lang }), hecho, mal);
        }}>
          <p role="status" className="mb-4 leading-relaxed">{t.enviado} <strong className="break-words">{email}</strong>. {t.espera}</p>
          <Codigo lang={lang} id="borrar-codigo" />
          <Aviso lang={lang} error={error} />
          <button disabled={ocupado} className={`${BOTON} mt-5 w-full`}>{t.confirmar}</button>
          <button type="button" disabled={ocupado} className={`${ENLACE} mr-6`} onClick={pedir}>{t.otro}</button>
        </form>
      )}
      <button disabled={ocupado} className={ENLACE} onClick={() => { avisar(null); ir("cerrado"); }}>{t.cancelar}</button>
    </section>
  );
}

export default function Cuenta({ lang, paises, prefijos }: { lang: Idioma; paises: Pais[]; prefijos: Pais[] }) {
  const t = textosCuenta[lang];
  const router = useRouter();
  /** `undefined` mientras se pregunta; `null` si no ha entrado. */
  const [vista, ver] = useState<Vista | { error: "fallo" } | null | undefined>(undefined);
  const [aviso, avisar] = useState<string | null>(null);
  const [saliendo, empezar] = useTransition();
  const titulo = useRef<HTMLHeadingElement>(null);

  const leer = () => {
    ver(undefined);
    verCuenta(lang).catch(() => ({ error: "fallo" }) as const).then(ver);
  };
  // Solo al abrir la página.
  useEffect(leer, []);

  const fuera = (texto: string | null) => {
    avisar(texto);
    ver(null);
    window.scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus();
  };

  return (
    <section className="mx-auto min-h-[65dvh] w-full max-w-6xl px-5 pt-8 pb-20 sm:px-6 sm:pt-12" aria-busy={vista === undefined}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mb-10">
        <div className="min-w-0">
          <h1 ref={titulo} tabIndex={-1} className="text-5xl leading-tight outline-none sm:text-6xl">{t.titulo}</h1>
          {vista && "email" in vista && <p className="mt-2 font-sans text-sm break-words text-tinta-2">{vista.email}</p>}
        </div>
        {vista && "email" in vista && (
          <button disabled={saliendo} className={ENLACE} onClick={() => empezar(async () => {
            await salir().catch(() => {});
            // Recargar y no solo cambiar la vista: si no ha podido salir, se ve.
            window.location.reload();
          })}>{t.salir}</button>
        )}
      </div>
      {vista === undefined ? (
        <p role="status" className="font-sans text-sm text-tinta-2">{t.cargando}</p>
      ) : vista === null ? (
        <Entrada lang={lang} aviso={aviso} dentro={() => {
          avisar(null);
          if (new URLSearchParams(window.location.search).get("desde") === "cart") router.push(`/${lang}/cart/`);
          else leer();
        }} />
      ) : "error" in vista ? (
        <div role="alert" className="font-sans text-sm">
          <p>{t.errores.fallo}</p>
          <button className={ENLACE} onClick={leer}>{t.reintentar}</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-14 lg:grid-cols-2 xl:gap-20">
            <Pedidos lang={lang} pedidos={vista.pedidos} />
            <MisDatos lang={lang} paises={paises} prefijos={prefijos} datos={vista.datos} fuera={(e) => fuera(t.errores[e])} />
          </div>
          <div className="mt-14 border-t border-linea pt-6">
            <Borrar lang={lang} email={vista.email} hecho={() => fuera(t.borrada)} fuera={(e) => fuera(t.errores[e])} />
          </div>
        </>
      )}
    </section>
  );
}
