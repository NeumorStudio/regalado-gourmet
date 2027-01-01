/** Datos que pide el carrito. Los nombres son las columnas de `comercio.pedidos`. */
export const CAMPOS = [
  { nombre: "nombre", tipo: "text", auto: "name", max: 120 },
  { nombre: "email", tipo: "email", auto: "email", max: 200 },
  { nombre: "pais", tipo: "text", auto: "country", max: 2 },
  { nombre: "telefono", tipo: "tel", auto: "tel", max: 30 },
  { nombre: "direccion", tipo: "text", auto: "street-address", max: 250, ancho: true },
  { nombre: "codigo_postal", tipo: "text", auto: "postal-code", max: 15 },
  { nombre: "localidad", tipo: "text", auto: "address-level2", max: 100 },
  { nombre: "provincia", tipo: "text", auto: "address-level1", max: 100 },
  { nombre: "notas", tipo: "text", auto: "off", max: 1000, ancho: true },
] as const satisfies readonly { nombre: string; tipo: string; auto: string; max: number; ancho?: true }[];

export type Campo = (typeof CAMPOS)[number]["nombre"];
/** `pais` es el código ISO de dos letras. */
export type Cliente = Record<Campo, string>;
export type Errores = Partial<Record<Campo, "falta" | "raro" | "email" | "telefono" | "codigo_postal" | "zona">>;

/** Fuera de España hay muchas direcciones sin provincia. */
export const esOpcional = (campo: Campo, pais: string) => campo === "notas" || (campo === "provincia" && pais !== "ES");

// Letras de cualquier alfabeto y la puntuación de un nombre o una dirección. Sin < > { } @ ni emojis.
const NOMBRE = /^[\p{L}\p{M}\p{N} .,'’`´&ºª°/()·–-]+$/u;
const DIRECCION = /^[\p{L}\p{M}\p{N} .,'’`´&ºª°/()·#:;+"“”«»–-]+$/u;
const EMAIL = /^[a-z0-9_%+'-]+(\.[a-z0-9_%+'-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
export const esEmail = (texto: string) => texto.length <= 200 && EMAIL.test(texto);
const TELEFONO = /^\(?\+?[\d\s().\-/]{4,}$/;
const POSTAL = new Map(Object.entries({
  ES: /^(0[1-9]|[1-4]\d|5[0-2])\d{3}$/,
  PT: /^\d{4}([ -]?\d{3})?$/,
  FR: /^\d{5}$/,
  IT: /^\d{5}$/,
  DE: /^\d{5}$/,
  NO: /^\d{4}$/,
}));
/** Baleares, Canarias, Ceuta y Melilla: de momento solo se envía a la península. */
const FUERA_DE_LA_PENINSULA = /^(07|35|38|51|52)/;
const POSTAL_RESTO = /^[a-z0-9][a-z0-9 -]{1,13}$/i;
const letras = (texto: string) => texto.match(/\p{L}/gu)?.length ?? 0;

/** Quita espacios de sobra y caracteres invisibles. Solo las notas conservan los saltos de línea. */
export function limpiarCliente(crudo: Partial<Record<Campo, unknown>> | null | undefined): Cliente {
  return Object.fromEntries(CAMPOS.map(({ nombre }) => {
    const valor = crudo?.[nombre];
    const texto = (typeof valor === "string" ? valor : "").normalize("NFC");
    return [nombre, (nombre === "notas"
      ? texto.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "")
      : texto.replace(/\s+/g, " ").replace(/\p{C}/gu, "")).trim()];
  })) as Cliente;
}

/** Si el teléfono se ha escrito con prefijo (+49…, 0049…), lo separa y dice de qué país es. */
export function separarPrefijo(telefono: string, prefijos: { codigo: string; prefijo: string }[]) {
  const internacional = telefono.trim().replace(/^\(?\s*(\+|00)\s*/, "+");
  if (!internacional.startsWith("+")) return null;
  for (const { codigo, prefijo } of prefijos) {
    const resto = internacional.match(new RegExp(`^\\+${prefijo.slice(1).split("").join("[\\s-]*")}[\\s).-]*(.*)$`));
    if (resto) return { codigo, telefono: resto[1] };
  }
  return null;
}

/** Las mismas reglas en el navegador y en el servidor. El teléfono se remata en el servidor. */
export function revisarCliente(c: Cliente): Errores {
  const errores: Errores = {};
  for (const { nombre, max } of CAMPOS) {
    const v = c[nombre];
    if (!v) {
      if (!esOpcional(nombre, c.pais)) errores[nombre] = "falta";
      continue;
    }
    if (v.length > max) errores[nombre] = "raro";
    else if (nombre === "email" && !EMAIL.test(v)) errores.email = "email";
    else if (nombre === "telefono" && !TELEFONO.test(v)) errores.telefono = "telefono";
    else if (nombre === "codigo_postal" && !(POSTAL.get(c.pais) ?? POSTAL_RESTO).test(v)) errores.codigo_postal = "codigo_postal";
    else if (nombre === "codigo_postal" && c.pais === "ES" && FUERA_DE_LA_PENINSULA.test(v)) errores.codigo_postal = "zona";
    else if (nombre === "pais" && !/^[A-Z]{2}$/.test(v)) errores.pais = "raro";
    else if (nombre === "nombre" && (!NOMBRE.test(v) || letras(v) < 2)) errores.nombre = "raro";
    else if (nombre === "direccion" && (!DIRECCION.test(v) || letras(v) < 2)) errores.direccion = "raro";
    // Hay pueblos de una sola letra.
    else if ((nombre === "localidad" || nombre === "provincia") && (!NOMBRE.test(v) || letras(v) < 1)) errores[nombre] = "raro";
  }
  return errores;
}
