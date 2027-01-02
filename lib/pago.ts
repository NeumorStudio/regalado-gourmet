import "server-only";
import Stripe from "stripe";
import type { Idioma } from "./contenido";

/** Stripe no admite menos de 30 minutos; el resto es margen. Mientras, las unidades están reservadas. */
const RESERVA = 31 * 60;

function clave() {
  const { STRIPE_SECRET_KEY } = process.env;
  if (!STRIPE_SECRET_KEY) throw new Error("Falta STRIPE_SECRET_KEY");
  return STRIPE_SECRET_KEY;
}
export const stripe = () => new Stripe(clave(), { maxNetworkRetries: 2, timeout: 10_000 });
/** Con las claves de prueba no se mueve dinero de verdad. */
export const esPrueba = () => clave().includes("_test_");

type Cobro = {
  id: string;
  numero: number;
  lang: Idioma;
  email: string;
  /** Quiere una cuenta. Viaja con el pago, porque se crea al cobrarse. */
  cuenta: boolean;
  /** `precio` en céntimos, por unidad y con IVA. */
  lineas: { titulo: string; detalle: string; foto: string; cantidad: number; precio: number }[];
  portes: number;
  envio: string;
  /** Dirección de la web, para volver. */
  origen: string;
};

/** Abre la página de pago de Stripe para un pedido ya guardado. */
export async function abrirPago({ id, numero, lang, email, cuenta, lineas, portes, envio, origen }: Cobro) {
  const pedido = { pedido: id, numero: String(numero) };
  const sesion = await stripe().checkout.sessions.create({
    mode: "payment",
    locale: lang,
    customer_email: email,
    client_reference_id: id,
    metadata: cuenta ? { ...pedido, cuenta: "si" } : pedido,
    payment_intent_data: { description: `Pedido ${numero}`, metadata: pedido },
    line_items: lineas.map((l) => ({
      quantity: l.cantidad,
      price_data: {
        currency: "eur",
        unit_amount: l.precio,
        product_data: {
          name: l.titulo,
          description: l.detalle || undefined,
          // Stripe la descarga: tiene que estar publicada.
          images: l.foto && origen.startsWith("https:") ? [origen + l.foto] : undefined,
        },
      },
    })),
    shipping_options: [{
      shipping_rate_data: { type: "fixed_amount", display_name: envio, fixed_amount: { amount: portes, currency: "eur" } },
    }],
    expires_at: Math.floor(Date.now() / 1000) + RESERVA,
    success_url: `${origen}/${lang}/cart/?pago={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origen}/${lang}/cart/`,
  }, { idempotencyKey: id });
  if (!sesion.url) throw new Error("Stripe no ha devuelto la página de pago");
  return { sesion: sesion.id, url: sesion.url };
}
