"use server";

import { esIdioma } from "@/lib/contenido";
import { acusarDesistimiento, avisarDesistimiento } from "@/lib/correo";
import { fechaHora } from "@/lib/correo-desistimiento";
import { esPrueba } from "@/lib/pago";
import { desistirDe, marcarDesistimiento } from "@/lib/pedidos";

export type Datos = { numero: string; email: string; nombre: string; productos: string };
export type Estado =
  | null
  | { hecho: { numero: number; email: string; fecha: string } }
  /** `datos` vuelve al formulario: React lo vacía después de enviarlo. */
  | { error: "datos" | "noCoincide" | "demasiados" | "correo" | "fallo"; datos: Datos };

/** Sin caracteres invisibles. Solo los productos conservan los saltos de línea. */
function leer(form: FormData, campo: string, max: number, lineas = false) {
  const texto = String(form.get(campo) ?? "").normalize("NFC").slice(0, max);
  return (lineas
    ? texto.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "")
    : texto.replace(/\s+/g, " ").replace(/\p{C}/gu, "")).trim();
}

/** Registra la declaración y manda el justificante. No cancela el pedido ni devuelve dinero. */
export async function desistir(_: Estado, form: FormData): Promise<Estado> {
  const lang = String(form.get("lang"));
  const datos: Datos = {
    numero: leer(form, "numero", 40), email: leer(form, "email", 200),
    nombre: leer(form, "nombre", 120), productos: leer(form, "productos", 1000, true),
  };
  // Hay quien escribe «Pedido 1033» o «#1033».
  const numero = Number(datos.numero.replace(/\D/g, ""));
  // `web` es una casilla invisible: solo la rellenan los robots.
  if (!esIdioma(lang) || form.get("web") || !numero || !Number.isSafeInteger(numero) || !datos.email || !datos.nombre) {
    return { error: "datos", datos };
  }
  try {
    const d = await desistirDe({ ...datos, numero, idioma: lang, prueba: esPrueba() });
    if ("error" in d) return { error: d.error === "DEMASIADOS" ? "demasiados" : "noCoincide", datos };
    const [aviso, acuse] = await Promise.allSettled([
      d.avisado ? null : avisarDesistimiento(d, lang),
      acusarDesistimiento(d, lang),
    ]);
    for (const r of [aviso, acuse]) {
      if (r.status === "rejected") console.error(`Desistimiento del pedido ${d.numero} guardado, pero falla un correo:`, r.reason);
    }
    const avisado = aviso.status === "fulfilled", acusado = acuse.status === "fulfilled";
    await marcarDesistimiento(d.id, avisado, acusado)
      .catch((e) => console.error(`No se han podido marcar los correos del desistimiento ${d.id}:`, e));
    if (!avisado || !acusado) return { error: "correo", datos };
    return { hecho: { numero: d.numero, email: d.email, fecha: fechaHora(d.recibido, lang) } };
  } catch (e) {
    console.error("No se ha podido registrar el desistimiento:", e);
    return { error: "fallo", datos };
  }
}
