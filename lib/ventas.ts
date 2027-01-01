import type { Idioma } from "./contenido";
import type { InfoProducto } from "./etiqueta";

export type Articulo = {
  clave: string;
  titulo: string;
  antetitulo: string;
  caracter: string;
  foto: string;
  /** `precio` en céntimos y con IVA. Con `stock` 0 se ve el precio pero no se puede comprar. */
  venta: { id: string; texto: string; precio: number; stock: number; info?: InfoProducto }[];
  /** Tipo de IVA en %. */
  iva: number;
  /** La etiqueta común; la de una variante, si la tiene, va en `venta`. */
  info?: InfoProducto;
};
export type Linea = { clave: string; variante: string; cantidad: number };

/** En céntimos. Si los productos con IVA superan `envioGratisDesde` el envío no se
 *  cobra; si no, cuesta `gastosEnvio`, sin IVA añadido. Los dos importes salen también en `aviso`. */
export const envioGratisDesde = 5000;
export const gastosEnvio = 550;

/** El desglose de un carrito, en céntimos. `precio` lleva el IVA: `cuota` es la parte de `productos`
 *  que es IVA, no se suma. Un solo redondeo por tipo, como en una factura.
 *  `crear_pedido` hace la misma cuenta. */
export function cuentas(lineas: { precio: number; iva: number; cantidad: number }[]) {
  const productos = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const impuestos = [...new Set(lineas.map((l) => l.iva))].sort((a, b) => a - b).map((tipo) => ({
    tipo,
    cuota: Math.round(lineas.reduce((s, l) => l.iva === tipo ? s + l.precio * l.cantidad : s, 0) * tipo / (100 + tipo)),
  }));
  const portes = productos > envioGratisDesde ? 0 : gastosEnvio;
  return { productos, impuestos, portes, total: productos + portes };
}

export const nombreDe = (a: Articulo, variante: string) =>
  [a.antetitulo, a.titulo, a.caracter, a.venta.find((v) => v.id === variante)?.texto].filter(Boolean).join(" · ");

/** "IVA incluido (10 %)" */
export const ivaIncluido = (lang: Idioma, tipo: number) =>
  `${tarifas[lang].conIva} (${new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 2 }).format(tipo / 100)})`;

export function euros(lang: Idioma, centimos: number) {
  return new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(centimos / 100);
}

export const tarifas = {
  es: { precio: "Precio por unidad", total: "Total", unidad: "ud.", aviso: "Envío: 5,50 €. Gratis en pedidos superiores a 50 €, IVA incluido", entrega: "Entrega aproximada: 48-72 h desde la confirmación del pedido", exportar: "Precios para España peninsular. Para exportar, consúltenos", conIva: "IVA incluido", gratis: "Gratis", agotado: "Sin stock", noOnline: "No disponible online", cantidad: "Cantidad", agregar: "Añadir al carrito", pedir: "Ir a pagar" },
  en: { precio: "Unit price", total: "Total", unidad: "unit", aviso: "Shipping: €5.50. Free on orders over €50, VAT included", entrega: "Estimated delivery: 48–72 hours after order confirmation", exportar: "Prices for mainland Spain. For exports, please contact us", conIva: "VAT included", gratis: "Free", agotado: "Out of stock", noOnline: "Not available online", cantidad: "Quantity", agregar: "Add to cart", pedir: "Proceed to payment" },
  nb: { precio: "Enhetspris", total: "Totalt", unidad: "stk.", aviso: "Frakt: 5,50 €. Gratis på bestillinger over 50 €, inkl. mva.", entrega: "Estimert levering: 48–72 timer etter ordrebekreftelsen", exportar: "Priser for det spanske fastlandet. Kontakt oss for eksport", conIva: "Inkl. mva.", gratis: "Gratis", agotado: "Utsolgt", noOnline: "Ikke tilgjengelig på nett", cantidad: "Antall", agregar: "Legg i handlekurven", pedir: "Gå til betaling" },
  fr: { precio: "Prix unitaire", total: "Total", unidad: "unité", aviso: "Livraison : 5,50 €. Offerte dès que la commande dépasse 50 € TVA incluse", entrega: "Livraison estimée : 48 à 72 h après confirmation de la commande", exportar: "Prix pour l’Espagne péninsulaire. Pour l’exportation, consultez-nous", conIva: "TVA incluse", gratis: "Offerte", agotado: "Rupture de stock", noOnline: "Non disponible en ligne", cantidad: "Quantité", agregar: "Ajouter au panier", pedir: "Passer au paiement" },
  pt: { precio: "Preço por unidade", total: "Total", unidad: "un.", aviso: "Envio: 5,50 €. Grátis em encomendas superiores a 50 €, IVA incluído", entrega: "Entrega estimada: 48 a 72 h após a confirmação da encomenda", exportar: "Preços para Espanha continental. Para exportação, contacte-nos", conIva: "IVA incluído", gratis: "Grátis", agotado: "Esgotado", noOnline: "Não disponível online", cantidad: "Quantidade", agregar: "Adicionar ao carrinho", pedir: "Ir para o pagamento" },
  it: { precio: "Prezzo unitario", total: "Totale", unidad: "pz.", aviso: "Spedizione: 5,50 €. Gratuita per ordini superiori a 50 €, IVA inclusa", entrega: "Consegna stimata: 48-72 ore dalla conferma dell’ordine", exportar: "Prezzi per la Spagna peninsulare. Per l’esportazione, ci contatti", conIva: "IVA inclusa", gratis: "Gratuita", agotado: "Esaurito", noOnline: "Non disponibile online", cantidad: "Quantità", agregar: "Aggiungi al carrello", pedir: "Vai al pagamento" },
  de: { precio: "Stückpreis", total: "Gesamt", unidad: "Stk.", aviso: "Versand: 5,50 €. Kostenlos bei Bestellungen über 50 € inkl. MwSt.", entrega: "Voraussichtliche Lieferzeit: 48–72 Stunden nach Auftragsbestätigung", exportar: "Preise für das spanische Festland. Für Export kontaktieren Sie uns bitte", conIva: "Inkl. MwSt.", gratis: "Kostenlos", agotado: "Nicht vorrätig", noOnline: "Online nicht verfügbar", cantidad: "Menge", agregar: "In den Warenkorb", pedir: "Weiter zur Zahlung" },
} satisfies Record<Idioma, Record<string, string>>;

/** Por qué no se pueden pedir más. `puestas` son las que ya están en el carrito. */
export function quedan(lang: Idioma, stock: number, puestas = 0) {
  const [una, varias, carrito] = textosQuedan[lang];
  return (stock === 1 ? una : varias.replace("#", String(stock))) + (puestas ? `. ${carrito}: ${puestas}` : "");
}
const textosQuedan: Record<Idioma, [una: string, varias: string, carrito: string]> = {
  es: ["Solo queda 1 unidad", "Solo quedan # unidades", "En tu carrito"],
  en: ["Only 1 unit left", "Only # units left", "In your cart"],
  nb: ["Bare 1 igjen", "Bare # igjen", "I handlekurven"],
  fr: ["Il ne reste qu’1 unité", "Il ne reste que # unités", "Dans votre panier"],
  pt: ["Só resta 1 unidade", "Só restam # unidades", "No seu carrinho"],
  it: ["Resta solo 1 unità", "Restano solo # unità", "Nel tuo carrello"],
  de: ["Nur noch 1 Stück verfügbar", "Nur noch # Stück verfügbar", "In Ihrem Warenkorb"],
};

/** Aviso al añadir un producto y enlace al carrito. */
export const textosAviso: Record<Idioma, [string, string]> = {
  es: ["Añadido al carrito", "Ver carrito"],
  en: ["Added to your cart", "View cart"],
  nb: ["Lagt i handlekurven", "Se handlekurven"],
  fr: ["Ajouté au panier", "Voir le panier"],
  pt: ["Adicionado ao carrinho", "Ver carrinho"],
  it: ["Aggiunto al carrello", "Vedi il carrello"],
  de: ["In den Warenkorb gelegt", "Warenkorb ansehen"],
};

export const textosCarrito = {
  es: ["Carrito", "Añadir", "Quitar", "El carrito está vacío"],
  en: ["Cart", "Add", "Remove", "Your cart is empty"],
  nb: ["Handlekurv", "Legg til", "Fjern", "Handlekurven er tom"],
  fr: ["Panier", "Ajouter", "Retirer", "Votre panier est vide"],
  pt: ["Carrinho", "Adicionar", "Remover", "O carrinho está vazio"],
  it: ["Carrello", "Aggiungi", "Rimuovi", "Il carrello è vuoto"],
  de: ["Warenkorb", "Hinzufügen", "Entfernen", "Ihr Warenkorb ist leer"],
} satisfies Record<Idioma, string[]>;
