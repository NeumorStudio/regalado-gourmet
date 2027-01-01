import "server-only";
import { type CountryCode, getCountries, getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { Idioma } from "./contenido";

/** A dónde se envía, en códigos ISO. De momento solo España, según el cliente, y solo a la
 *  península: los códigos postales que quedan fuera están en `cliente.ts`. */
const ENVIOS: CountryCode[] = ["ES"];

export type Pais = { codigo: string; nombre: string; prefijo: string };

export function nombrePais(codigo: string, lang: Idioma) {
  return new Intl.DisplayNames(lang, { type: "region" }).of(codigo) ?? codigo;
}

function listar(codigos: CountryCode[], lang: Idioma): Pais[] {
  return codigos
    .map((codigo) => ({ codigo, nombre: nombrePais(codigo, lang), prefijo: `+${getCountryCallingCode(codigo)}` }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
}

export const paisesDe = (lang: Idioma) => listar(ENVIOS, lang);
/** Los prefijos de teléfono de todo el mundo: quien compra puede tener un número de fuera. */
export const prefijosDe = (lang: Idioma) => listar(getCountries(), lang);

export const seEnviaA = (codigo: string) => (ENVIOS as string[]).includes(codigo);

/** El número en formato internacional, o null si no existe. `pais` es el del
 *  prefijo elegido; si el número ya trae el suyo, manda ese. */
export function telefonoInternacional(telefono: string, pais: string) {
  if (!isSupportedCountry(pais)) return null;
  const numero = parsePhoneNumberFromString(telefono, pais);
  return numero?.isValid() ? numero.formatInternational() : null;
}
