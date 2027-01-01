import "server-only";
import { type CountryCode, getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { Idioma } from "./contenido";

/** A dónde se envía, en códigos ISO. De momento solo España, según el cliente. */
const ENVIOS: CountryCode[] = ["ES"];

export type Pais = { codigo: string; nombre: string; prefijo: string };

export function nombrePais(codigo: string, lang: Idioma) {
  return new Intl.DisplayNames(lang, { type: "region" }).of(codigo) ?? codigo;
}

export function paisesDe(lang: Idioma): Pais[] {
  return ENVIOS
    .map((codigo) => ({ codigo, nombre: nombrePais(codigo, lang), prefijo: `+${getCountryCallingCode(codigo)}` }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
}

export const seEnviaA = (codigo: string) => (ENVIOS as string[]).includes(codigo);

/** El número en formato internacional, o null si no existe. Sin prefijo, se entiende del país
 *  elegido; con prefijo vale de cualquiera, se envíe allí o no. */
export function telefonoInternacional(telefono: string, pais: string) {
  if (!isSupportedCountry(pais)) return null;
  const numero = parsePhoneNumberFromString(telefono, pais);
  return numero?.isValid() ? numero.formatInternational() : null;
}
