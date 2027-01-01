import type { Idioma } from "./contenido";
import type { InfoProducto } from "./etiqueta";

export type Articulo = {
  clave: string;
  titulo: string;
  antetitulo: string;
  caracter: string;
  foto: string;
  venta: { id: string; texto: string; precio: number; stock: number }[];
  info?: InfoProducto;
};
export type Linea = { clave: string; variante: string; cantidad: number };

/** En céntimos. Por encima de `envioGratisDesde` el envío no se cobra; si no se
 *  supera, cuesta `gastosEnvio`. Los dos importes salen también en `aviso`. */
export const envioGratisDesde = 5000;
export const gastosEnvio = 550;

export function euros(lang: Idioma, centimos: number) {
  return new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(centimos / 100);
}

export const tarifas = {
  es: { precio: "Precio por unidad", total: "Total", unidad: "ud.", aviso: "Envío: 5,50 €. Gratis en pedidos superiores a 50 €", gratis: "Gratis", agotado: "Sin stock", cantidad: "Cantidad", agregar: "Añadir al carrito", pedir: "Solicitar pedido" },
  en: { precio: "Unit price", total: "Total", unidad: "unit", aviso: "Shipping: €5.50. Free on orders over €50", gratis: "Free", agotado: "Out of stock", cantidad: "Quantity", agregar: "Add to cart", pedir: "Request order" },
  nb: { precio: "Enhetspris", total: "Totalt", unidad: "stk.", aviso: "Frakt: 5,50 €. Gratis på bestillinger over 50 €", gratis: "Gratis", agotado: "Utsolgt", cantidad: "Antall", agregar: "Legg i handlekurven", pedir: "Send bestilling" },
  fr: { precio: "Prix unitaire", total: "Total", unidad: "unité", aviso: "Livraison : 5,50 €. Offerte dès que la commande dépasse 50 €", gratis: "Offerte", agotado: "Rupture de stock", cantidad: "Quantité", agregar: "Ajouter au panier", pedir: "Demander la commande" },
  pt: { precio: "Preço por unidade", total: "Total", unidad: "un.", aviso: "Envio: 5,50 €. Grátis em encomendas superiores a 50 €", gratis: "Grátis", agotado: "Esgotado", cantidad: "Quantidade", agregar: "Adicionar ao carrinho", pedir: "Pedir encomenda" },
  it: { precio: "Prezzo unitario", total: "Totale", unidad: "pz.", aviso: "Spedizione: 5,50 €. Gratuita per ordini superiori a 50 €", gratis: "Gratuita", agotado: "Esaurito", cantidad: "Quantità", agregar: "Aggiungi al carrello", pedir: "Richiedi ordine" },
  de: { precio: "Stückpreis", total: "Gesamt", unidad: "Stk.", aviso: "Versand: 5,50 €. Kostenlos bei Bestellungen über 50 €", gratis: "Kostenlos", agotado: "Nicht vorrätig", cantidad: "Menge", agregar: "In den Warenkorb", pedir: "Bestellung anfragen" },
} satisfies Record<Idioma, Record<string, string>>;

export const textosCarrito = {
  es: ["Carrito", "Añadir", "Quitar", "El carrito está vacío", "Se abrirá tu correo para solicitar el pedido. El envío del mensaje no lo confirma."],
  en: ["Cart", "Add", "Remove", "Your cart is empty", "Your email app will open to request the order. Sending the email does not confirm it."],
  nb: ["Handlekurv", "Legg til", "Fjern", "Handlekurven er tom", "E-postappen åpnes for å sende bestillingen. E-posten bekrefter den ikke."],
  fr: ["Panier", "Ajouter", "Retirer", "Votre panier est vide", "Votre messagerie s’ouvrira pour demander la commande. L’envoi ne la confirme pas."],
  pt: ["Carrinho", "Adicionar", "Remover", "O carrinho está vazio", "O seu e-mail abrirá para pedir a encomenda. O envio não a confirma."],
  it: ["Carrello", "Aggiungi", "Rimuovi", "Il carrello è vuoto", "Si aprirà la posta per richiedere l’ordine. L’invio non lo conferma."],
  de: ["Warenkorb", "Hinzufügen", "Entfernen", "Ihr Warenkorb ist leer", "Ihr E-Mail-Programm öffnet sich zur Bestellanfrage. Der Versand bestätigt sie nicht."],
} satisfies Record<Idioma, string[]>;
