import { revalidateTag } from "next/cache";
import type Stripe from "stripe";
import { detallar } from "@/lib/articulos";
import { avisarPedido, confirmarPedido } from "@/lib/correo";
import { crearCuenta } from "@/lib/cuenta";
import { nombrePais } from "@/lib/paises";
import { stripe } from "@/lib/pago";
import { marcarAvisado, pagarPedido, soltarPedido } from "@/lib/pedidos";
import { ETIQUETA_PRECIOS } from "@/lib/precios";
import { cuentas } from "@/lib/ventas";

/**
 * Stripe avisa aquí de cada pago. Si no respondemos bien lo repite durante días, así que un fallo
 * de la base o del correo de la tienda devuelve un error a propósito.
 */
export async function POST(peticion: Request) {
  const { STRIPE_WEBHOOK_SECRET } = process.env;
  if (!STRIPE_WEBHOOK_SECRET) throw new Error("Falta STRIPE_WEBHOOK_SECRET");
  let evento: Stripe.Event;
  try {
    evento = await stripe().webhooks.constructEventAsync(
      await peticion.text(), peticion.headers.get("stripe-signature") ?? "", STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }
  switch (evento.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      // Hay métodos que se cobran más tarde: esos llegan aquí sin pagar y avisan de nuevo al cobrarse.
      if (evento.data.object.payment_status === "paid") await cobrado(evento.data.object);
      break;
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      if (evento.data.object.client_reference_id) {
        await soltarPedido(evento.data.object.client_reference_id);
        revalidateTag(ETIQUETA_PRECIOS, { expire: 0 });
      }
  }
  return new Response(null, { status: 204 });
}

async function cobrado(s: Stripe.Checkout.Session) {
  if (!s.client_reference_id) return;
  const pago = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? "";
  const p = await pagarPedido(s.client_reference_id, pago, s.amount_total ?? 0);
  if (p.avisado) return;
  const [lineas, suyas] = await Promise.all([detallar(p.lineas, "es"), detallar(p.lineas, p.idioma)]);
  const c = cuentas(p.lineas);
  const aviso = { ...p, lineas, desglose: c.total === p.total ? c : null };
  // Edu lee el pedido en español, lo haga quien lo haga; el cliente, en su idioma.
  await avisarPedido({ ...aviso, cliente: { ...p.cliente, pais: nombrePais(p.cliente.pais, "es") } });
  await marcarAvisado(s.client_reference_id);
  // Si falla no se pierde nada: la cuenta también se crea la primera vez que pide un código.
  const cuentaCreada = s.metadata?.cuenta === "si" && await crearCuenta(p.cliente.email).catch((e) => {
    console.error(`Pedido ${p.numero} pagado, pero no se ha podido crear la cuenta:`, e);
    return false;
  });
  try {
    await confirmarPedido({ ...aviso, cuentaCreada, lineas: suyas, cliente: { ...p.cliente, pais: nombrePais(p.cliente.pais, p.idioma) } });
  } catch (e) {
    console.error(`Pedido ${p.numero} pagado, pero el correo al cliente no ha salido:`, e);
  }
}
