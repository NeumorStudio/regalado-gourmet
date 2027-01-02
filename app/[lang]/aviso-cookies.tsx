"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Idioma } from "@/lib/contenido";

const LEIDO = "gr:aviso-cookies";

const textos: Record<Idioma, { aviso: string; mas: string; cerrar: string }> = {
  es: { aviso: "Solo usamos cookies técnicas, sin publicidad ni seguimiento.", mas: "Más información", cerrar: "Entendido" },
  en: { aviso: "We only use technical cookies, with no advertising or tracking.", mas: "More information", cerrar: "Got it" },
  nb: { aviso: "Vi bruker bare tekniske informasjonskapsler, uten reklame eller sporing.", mas: "Mer informasjon", cerrar: "Greit" },
  fr: { aviso: "Nous utilisons uniquement des cookies techniques, sans publicité ni suivi.", mas: "En savoir plus", cerrar: "Compris" },
  pt: { aviso: "Só usamos cookies técnicos, sem publicidade nem rastreamento.", mas: "Mais informações", cerrar: "Entendido" },
  it: { aviso: "Usiamo solo cookie tecnici, senza pubblicità né tracciamento.", mas: "Maggiori informazioni", cerrar: "Ho capito" },
  de: { aviso: "Wir verwenden nur technische Cookies, ohne Werbung oder Tracking.", mas: "Mehr erfahren", cerrar: "Verstanden" },
};

/** Informa, no pide permiso: no hay ninguna cookie que se pueda rechazar. Si algún día se añade
 *  analítica o publicidad con cookies, esto no basta: hay que poder aceptar y rechazar antes de cargarlas. */
export default function AvisoCookies({ lang }: { lang: Idioma }) {
  const [visible, mostrar] = useState(false);
  useEffect(() => {
    try {
      mostrar(!localStorage.getItem(LEIDO));
    } catch { /* Sin almacenamiento no se podría cerrar para siempre: mejor no insistir en cada página. */ }
  }, []);
  if (!visible) return null;
  const t = textos[lang];
  return (
    <aside aria-label="Cookies" className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between gap-x-5 gap-y-1 border border-linea bg-crema px-5 py-3 font-sans text-sm shadow-lg sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-lg">
      <p className="leading-relaxed text-tinta-2">
        {t.aviso}{" "}
        <Link href={`/${lang}/privacy/`} className="text-oro-tinta underline underline-offset-2">{t.mas}</Link>
      </p>
      <button type="button" className="min-h-11 shrink-0 cursor-pointer font-semibold underline underline-offset-4"
        onClick={() => {
          mostrar(false);
          try { localStorage.setItem(LEIDO, "1"); } catch { /* Almacenamiento no disponible. */ }
        }}>{t.cerrar}</button>
    </aside>
  );
}
