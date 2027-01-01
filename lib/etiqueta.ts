import type { Idioma } from "./contenido";

type Texto = Record<Idioma, string>;

/** Lo que pone la etiqueta o la ficha del fabricante. Los números van con punto
 *  decimal y se formatean por idioma. Un campo que falta no se muestra. */
export type Etiqueta = {
  nombre?: Texto;
  ingredientes?: Texto;
  alergenos?: Texto;
  denominacion?: string;
  variedades?: string;
  grado?: string;
  neto?: string;
  conservacion?: Texto;
  origen?: Texto;
  certificacion?: string;
  productor?: string;
  nutricion?: {
    por: string; kj: string; kcal: string; grasas?: string; saturadas?: string;
    hidratos?: string; azucares?: string; proteinas?: string; sal?: string;
  };
};

export type InfoProducto = {
  titulo: string;
  filas: [string, string][];
  nutricion?: { titulo: string; filas: [string, string][] };
};

const CAMPOS = ["nombre", "ingredientes", "alergenos", "denominacion", "variedades", "grado", "neto", "conservacion", "origen", "certificacion", "productor"] as const;
const NUTRIENTES = ["grasas", "saturadas", "hidratos", "azucares", "proteinas", "sal"] as const;

type Clave = (typeof CAMPOS)[number] | (typeof NUTRIENTES)[number] | "titulo" | "nutricion" | "energia";

const ROTULOS: Record<Idioma, Record<Clave, string>> = {
  es: { titulo: "Información del producto", nombre: "Denominación", ingredientes: "Ingredientes", alergenos: "Alérgenos", denominacion: "Denominación de origen", variedades: "Variedades", grado: "Grado alcohólico", neto: "Cantidad neta", conservacion: "Conservación", origen: "País de origen", certificacion: "Certificado por", productor: "Elaborador", nutricion: "Valores medios por", energia: "Energía", grasas: "Grasas", saturadas: "de las cuales saturadas", hidratos: "Hidratos de carbono", azucares: "de los cuales azúcares", proteinas: "Proteínas", sal: "Sal" },
  en: { titulo: "Product information", nombre: "Product name", ingredientes: "Ingredients", alergenos: "Allergens", denominacion: "Designation of origin", variedades: "Grape varieties", grado: "Alcohol content", neto: "Net quantity", conservacion: "Storage", origen: "Country of origin", certificacion: "Certified by", productor: "Producer", nutricion: "Average values per", energia: "Energy", grasas: "Fat", saturadas: "of which saturates", hidratos: "Carbohydrate", azucares: "of which sugars", proteinas: "Protein", sal: "Salt" },
  nb: { titulo: "Produktinformasjon", nombre: "Varebetegnelse", ingredientes: "Ingredienser", alergenos: "Allergener", denominacion: "Opprinnelsesbetegnelse", variedades: "Druesorter", grado: "Alkoholinnhold", neto: "Nettoinnhold", conservacion: "Oppbevaring", origen: "Opprinnelsesland", certificacion: "Sertifisert av", productor: "Produsent", nutricion: "Gjennomsnittlig næringsinnhold per", energia: "Energi", grasas: "Fett", saturadas: "hvorav mettede fettsyrer", hidratos: "Karbohydrat", azucares: "hvorav sukkerarter", proteinas: "Protein", sal: "Salt" },
  fr: { titulo: "Informations sur le produit", nombre: "Dénomination", ingredientes: "Ingrédients", alergenos: "Allergènes", denominacion: "Appellation d’origine", variedades: "Cépages", grado: "Titre alcoométrique", neto: "Quantité nette", conservacion: "Conservation", origen: "Pays d’origine", certificacion: "Certifié par", productor: "Producteur", nutricion: "Valeurs moyennes pour", energia: "Énergie", grasas: "Matières grasses", saturadas: "dont acides gras saturés", hidratos: "Glucides", azucares: "dont sucres", proteinas: "Protéines", sal: "Sel" },
  pt: { titulo: "Informação do produto", nombre: "Denominação", ingredientes: "Ingredientes", alergenos: "Alergénios", denominacion: "Denominação de origem", variedades: "Castas", grado: "Teor alcoólico", neto: "Quantidade líquida", conservacion: "Conservação", origen: "País de origem", certificacion: "Certificado por", productor: "Produtor", nutricion: "Valores médios por", energia: "Energia", grasas: "Lípidos", saturadas: "dos quais saturados", hidratos: "Hidratos de carbono", azucares: "dos quais açúcares", proteinas: "Proteínas", sal: "Sal" },
  it: { titulo: "Informazioni sul prodotto", nombre: "Denominazione", ingredientes: "Ingredienti", alergenos: "Allergeni", denominacion: "Denominazione di origine", variedades: "Vitigni", grado: "Titolo alcolometrico", neto: "Quantità netta", conservacion: "Conservazione", origen: "Paese di origine", certificacion: "Certificato da", productor: "Produttore", nutricion: "Valori medi per", energia: "Energia", grasas: "Grassi", saturadas: "di cui acidi grassi saturi", hidratos: "Carboidrati", azucares: "di cui zuccheri", proteinas: "Proteine", sal: "Sale" },
  de: { titulo: "Produktinformationen", nombre: "Bezeichnung", ingredientes: "Zutaten", alergenos: "Allergene", denominacion: "Ursprungsbezeichnung", variedades: "Rebsorten", grado: "Alkoholgehalt", neto: "Nettofüllmenge", conservacion: "Aufbewahrung", origen: "Ursprungsland", certificacion: "Zertifiziert von", productor: "Hersteller", nutricion: "Durchschnittswerte je", energia: "Energie", grasas: "Fett", saturadas: "davon gesättigte Fettsäuren", hidratos: "Kohlenhydrate", azucares: "davon Zucker", proteinas: "Eiweiß", sal: "Salz" },
};

export function infoProducto(e: Etiqueta, lang: Idioma): InfoProducto {
  const r = ROTULOS[lang];
  const numero = (v: string) =>
    (v.startsWith("<") ? "<" : "") + new Intl.NumberFormat(lang).format(Number(v.replace("<", "")));
  const n = e.nutricion;
  return {
    titulo: r.titulo,
    filas: CAMPOS.flatMap((campo): [string, string][] => {
      const v = e[campo];
      if (!v) return [];
      const texto = typeof v !== "string" ? v[lang] : campo === "grado" ? `${numero(v)} % vol.` : v;
      return [[r[campo], texto]];
    }),
    nutricion: n && {
      titulo: `${r.nutricion} ${n.por}`,
      filas: [
        [r.energia, `${n.kj} kJ / ${n.kcal} kcal`],
        ...NUTRIENTES.flatMap((k): [string, string][] => (n[k] ? [[r[k], `${numero(n[k])} g`]] : [])),
      ],
    },
  };
}
