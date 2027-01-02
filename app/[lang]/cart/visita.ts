import type { Cliente } from "@/lib/cliente";

/** Lo que hay que recordar mientras el cliente está en la página de pago. Solo en esta pestaña. */
export type Visita = { pedido: string; cliente: Cliente; prefijo: string; cuenta: boolean };
const CLAVE = "gr:pago";

export function leerVisita(): Visita | null {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
  } catch {
    return null;
  }
}

export function guardarVisita(v: Visita | null) {
  try {
    if (v) sessionStorage.setItem(CLAVE, JSON.stringify(v));
    else sessionStorage.removeItem(CLAVE);
  } catch { /* Sin almacenamiento, el pedido sin pagar lo suelta Stripe al caducar. */ }
}
