import type { Idioma } from "./contenido";
import type { InfoProducto } from "./etiqueta";

export type Articulo = {
  clave: string;
  titulo: string;
  antetitulo: string;
  caracter: string;
  foto: string;
  /** `precio` en céntimos y sin IVA. Con `stock` 0 se ve el precio pero no se puede comprar. */
  venta: { id: string; texto: string; precio: number; stock: number }[];
  /** Tipo de IVA en %. */
  iva: number;
  info?: InfoProducto;
};
export type Linea = { clave: string; variante: string; cantidad: number };

/** En céntimos. Si los productos con IVA superan `envioGratisDesde` el envío no se
 *  cobra; si no, cuesta `gastosEnvio`, sin IVA añadido. Los dos importes salen también en `aviso`. */
export const envioGratisDesde = 5000;
export const gastosEnvio = 550;

/** Datos que pide el carrito. Los nombres son las columnas de `comercio.pedidos`. */
export const CAMPOS = [
  { nombre: "nombre", tipo: "text", auto: "name", max: 120, ancho: true },
  { nombre: "email", tipo: "email", auto: "email", max: 200 },
  { nombre: "telefono", tipo: "tel", auto: "tel", max: 30 },
  { nombre: "direccion", tipo: "text", auto: "street-address", max: 250, ancho: true },
  { nombre: "codigo_postal", tipo: "text", auto: "postal-code", max: 15 },
  { nombre: "localidad", tipo: "text", auto: "address-level2", max: 100 },
  { nombre: "provincia", tipo: "text", auto: "address-level1", max: 100 },
  { nombre: "pais", tipo: "text", auto: "country-name", max: 60 },
  { nombre: "notas", tipo: "text", auto: "off", max: 1000, ancho: true, opcional: true },
] as const satisfies readonly { nombre: string; tipo: string; auto: string; max: number; ancho?: true; opcional?: true }[];
export type Cliente = Record<(typeof CAMPOS)[number]["nombre"], string>;

export const nombreDe = (a: Articulo, variante: string) =>
  [a.antetitulo, a.titulo, a.caracter, a.venta.find((v) => v.id === variante)?.texto].filter(Boolean).join(" · ");

export function euros(lang: Idioma, centimos: number) {
  return new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(centimos / 100);
}

export const tarifas = {
  es: { precio: "Precio por unidad", total: "Total", unidad: "ud.", aviso: "Envío: 5,50 €. Gratis en pedidos superiores a 50 €, IVA incluido", sinIva: "IVA no incluido", iva: "IVA", gratis: "Gratis", agotado: "Sin stock", cantidad: "Cantidad", agregar: "Añadir al carrito", pedir: "Solicitar pedido" },
  en: { precio: "Unit price", total: "Total", unidad: "unit", aviso: "Shipping: €5.50. Free on orders over €50, VAT included", sinIva: "VAT not included", iva: "VAT", gratis: "Free", agotado: "Out of stock", cantidad: "Quantity", agregar: "Add to cart", pedir: "Request order" },
  nb: { precio: "Enhetspris", total: "Totalt", unidad: "stk.", aviso: "Frakt: 5,50 €. Gratis på bestillinger over 50 €, inkl. mva.", sinIva: "Ekskl. mva.", iva: "Mva.", gratis: "Gratis", agotado: "Utsolgt", cantidad: "Antall", agregar: "Legg i handlekurven", pedir: "Send bestilling" },
  fr: { precio: "Prix unitaire", total: "Total", unidad: "unité", aviso: "Livraison : 5,50 €. Offerte dès que la commande dépasse 50 € TVA incluse", sinIva: "TVA non incluse", iva: "TVA", gratis: "Offerte", agotado: "Rupture de stock", cantidad: "Quantité", agregar: "Ajouter au panier", pedir: "Demander la commande" },
  pt: { precio: "Preço por unidade", total: "Total", unidad: "un.", aviso: "Envio: 5,50 €. Grátis em encomendas superiores a 50 €, IVA incluído", sinIva: "IVA não incluído", iva: "IVA", gratis: "Grátis", agotado: "Esgotado", cantidad: "Quantidade", agregar: "Adicionar ao carrinho", pedir: "Pedir encomenda" },
  it: { precio: "Prezzo unitario", total: "Totale", unidad: "pz.", aviso: "Spedizione: 5,50 €. Gratuita per ordini superiori a 50 €, IVA inclusa", sinIva: "IVA esclusa", iva: "IVA", gratis: "Gratuita", agotado: "Esaurito", cantidad: "Quantità", agregar: "Aggiungi al carrello", pedir: "Richiedi ordine" },
  de: { precio: "Stückpreis", total: "Gesamt", unidad: "Stk.", aviso: "Versand: 5,50 €. Kostenlos bei Bestellungen über 50 € inkl. MwSt.", sinIva: "Zzgl. MwSt.", iva: "MwSt.", gratis: "Kostenlos", agotado: "Nicht vorrätig", cantidad: "Menge", agregar: "In den Warenkorb", pedir: "Bestellung anfragen" },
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

export const textosCarrito = {
  es: ["Carrito", "Añadir", "Quitar", "El carrito está vacío"],
  en: ["Cart", "Add", "Remove", "Your cart is empty"],
  nb: ["Handlekurv", "Legg til", "Fjern", "Handlekurven er tom"],
  fr: ["Panier", "Ajouter", "Retirer", "Votre panier est vide"],
  pt: ["Carrinho", "Adicionar", "Remover", "O carrinho está vazio"],
  it: ["Carrello", "Aggiungi", "Rimuovi", "Il carrello è vuoto"],
  de: ["Warenkorb", "Hinzufügen", "Entfernen", "Ihr Warenkorb ist leer"],
} satisfies Record<Idioma, string[]>;
