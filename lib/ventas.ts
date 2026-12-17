import type { Idioma } from "./contenido";

export type Articulo = {
  clave: string;
  titulo: string;
  antetitulo: string;
  caracter: string;
  foto: string;
  opciones: { etiqueta: string; valores: { id: string; texto: string }[] }[];
};
export type Linea = { clave: string; seleccion: string[]; cantidad: number; exportacion: boolean };

export const tarifas = {
  es: { precio: "Precio por unidad", total: "Total", pais: "España", particular: "Particulares", mayor: "Mayoristas", exterior: "Exportación", unidad: "ud.", aviso: "Precios y mínimos simulados · Envío aparte", cantidad: "Cantidad", agregar: "Añadir al carrito" },
  en: { precio: "Unit price", total: "Total", pais: "Spain", particular: "Retail", mayor: "Wholesale", exterior: "Export", unidad: "unit", aviso: "Sample prices and minimums · Shipping excluded", cantidad: "Quantity", agregar: "Add to cart" },
  nb: { precio: "Enhetspris", total: "Totalt", pais: "Spania", particular: "Privatkunder", mayor: "Engros", exterior: "Eksport", unidad: "stk.", aviso: "Eksempelpriser og minsteantall · Frakt tilkommer", cantidad: "Antall", agregar: "Legg i handlekurven" },
  fr: { precio: "Prix unitaire", total: "Total", pais: "Espagne", particular: "Particuliers", mayor: "Gros", exterior: "Exportation", unidad: "unité", aviso: "Tarifs et minimums fictifs · Hors livraison", cantidad: "Quantité", agregar: "Ajouter au panier" },
  pt: { precio: "Preço por unidade", total: "Total", pais: "Espanha", particular: "Particulares", mayor: "Grossistas", exterior: "Exportação", unidad: "un.", aviso: "Preços e mínimos simulados · Portes à parte", cantidad: "Quantidade", agregar: "Adicionar ao carrinho" },
  it: { precio: "Prezzo unitario", total: "Totale", pais: "Spagna", particular: "Privati", mayor: "Ingrosso", exterior: "Esportazione", unidad: "pz.", aviso: "Prezzi e minimi simulati · Spedizione esclusa", cantidad: "Quantità", agregar: "Aggiungi al carrello" },
  de: { precio: "Stückpreis", total: "Gesamt", pais: "Spanien", particular: "Privatkunden", mayor: "Großhandel", exterior: "Export", unidad: "Stk.", aviso: "Beispielpreise und Mindestmengen · zzgl. Versand", cantidad: "Menge", agregar: "In den Warenkorb" },
} satisfies Record<Idioma, Record<string, string>>;

// Solo para la maqueta. Los importes en céntimos nunca se envían ni se guardan.
export const minimoMayor = 12;
export const minimoExportacion = 100;
function precioDemo(clave: string, seleccion: string[]) {
  const bases: Record<string, number> = {
    "1 kg": 2490, "2 kg": 4690, "3 kg": 6790, "½ pieza": 3590,
    "750 g": 1990, "250 g": 790, "150 g": 490, "3 × 250 g": 2990,
    "250 ml": 890, "500 ml": 1490, "500 ml + estuche": 1790, "1 L": 2390, "2 L": 4290,
  };
  const base = seleccion.map((id) => bases[id]).find(Boolean) ?? (clave.startsWith("manchego") ? 950 : 1290);
  return Math.round(base * (seleccion.includes("Gran Reserva") ? 1.25 : seleccion.includes("Curado") ? 1.1 : 1));
}

export function calcularTarifa(lang: Idioma, { clave, seleccion, cantidad, exportacion }: Linea) {
  const t = tarifas[lang];
  const base = precioDemo(clave, seleccion);
  const tramos = [
    { nombre: t.pais + " · " + t.particular, rango: "1–" + (minimoMayor - 1), importe: base },
    { nombre: t.pais + " · " + t.mayor, rango: minimoMayor + "+", importe: Math.round(base * 0.85) },
    { nombre: t.exterior, rango: minimoExportacion + "+", importe: Math.round(base * 0.75) },
  ];
  const activo = exportacion ? 2 : cantidad >= minimoMayor ? 1 : 0;

  return { base, tramos, activo, tarifa: tramos[activo] };
}

export const textosCarrito = {
  es: ["Carrito", "Añadir", "Quitar", "El carrito está vacío", "Se abrirá tu correo para solicitar precios y disponibilidad. El envío no confirma un pedido."],
  en: ["Cart", "Add", "Remove", "Your cart is empty", "Your email app will open to request prices and availability. Sending the email does not confirm an order."],
  nb: ["Handlekurv", "Legg til", "Fjern", "Handlekurven er tom", "E-postappen åpnes for å be om pris og tilgjengelighet. E-posten bekrefter ingen bestilling."],
  fr: ["Panier", "Ajouter", "Retirer", "Votre panier est vide", "Votre messagerie s’ouvrira pour demander les prix et les disponibilités. L’envoi ne confirme aucune commande."],
  pt: ["Carrinho", "Adicionar", "Remover", "O carrinho está vazio", "O seu e-mail abrirá para consultar preços e disponibilidade. O envio não confirma a encomenda."],
  it: ["Carrello", "Aggiungi", "Rimuovi", "Il carrello è vuoto", "Si aprirà la posta per richiedere prezzi e disponibilità. L’invio non conferma un ordine."],
  de: ["Warenkorb", "Hinzufügen", "Entfernen", "Ihr Warenkorb ist leer", "Ihr E-Mail-Programm öffnet sich zur Anfrage von Preisen und Verfügbarkeit. Der Versand bestätigt keine Bestellung."],
} satisfies Record<Idioma, string[]>;
