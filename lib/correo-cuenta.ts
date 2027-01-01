import type { Idioma } from "./contenido";
import { type Correo, filaDestacada, MARCA, marco, SERIF } from "./correo-pedido";

const textos: Record<Idioma, {
  cuenta: string; codigo: string; entrar: string; borrar: string; caduca: string; ajeno: string;
  borrada: string; hecho: string; pedidos: string; dudas: string;
}> = {
  es: {
    cuenta: "Tu cuenta", codigo: "Tu código", entrar: "Escríbelo en la web para entrar en tu cuenta.",
    borrar: "Escríbelo en la web para borrar tu cuenta. Si no has pedido borrarla, no lo compartas con nadie.",
    caduca: "Caduca en 10 minutos.", ajeno: "Si no lo has pedido tú, ignora este correo.",
    borrada: "Hemos borrado tu cuenta", hecho: "Hemos borrado tu cuenta y los datos que tenías guardados en ella.",
    pedidos: "Conservamos tus pedidos durante los plazos legales.",
    dudas: "Si no la has borrado tú, responde a este correo.",
  },
  en: {
    cuenta: "Your account", codigo: "Your code", entrar: "Enter it on the website to sign in to your account.",
    borrar: "Enter it on the website to delete your account. If you did not ask to delete it, do not share this code with anyone.",
    caduca: "It expires in 10 minutes.", ajeno: "If you did not request it, please ignore this email.",
    borrada: "We have deleted your account", hecho: "We have deleted your account and the details saved in it.",
    pedidos: "We keep your orders for the legally applicable periods.",
    dudas: "If you did not delete it, please reply to this email.",
  },
  nb: {
    cuenta: "Din konto", codigo: "Koden din", entrar: "Skriv den inn på nettstedet for å logge inn på kontoen din.",
    borrar: "Skriv den inn på nettstedet for å slette kontoen din. Har du ikke bedt om å slette den, må du ikke dele koden med noen.",
    caduca: "Den utløper om 10 minutter.", ajeno: "Har du ikke bedt om den, kan du se bort fra denne e-posten.",
    borrada: "Vi har slettet kontoen din", hecho: "Vi har slettet kontoen din og opplysningene som var lagret i den.",
    pedidos: "Vi beholder bestillingene dine i de lovbestemte fristene.",
    dudas: "Hvis det ikke var du som slettet den, kan du svare på denne e-posten.",
  },
  fr: {
    cuenta: "Votre compte", codigo: "Votre code", entrar: "Saisissez-le sur le site pour accéder à votre compte.",
    borrar: "Saisissez-le sur le site pour supprimer votre compte. Si vous n’avez pas demandé sa suppression, ne communiquez ce code à personne.",
    caduca: "Il expire dans 10 minutes.", ajeno: "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.",
    borrada: "Nous avons supprimé votre compte", hecho: "Nous avons supprimé votre compte et les données qui y étaient enregistrées.",
    pedidos: "Nous conservons vos commandes pendant les délais légaux.",
    dudas: "Si vous n’êtes pas à l’origine de cette suppression, répondez à cet e-mail.",
  },
  pt: {
    cuenta: "A sua conta", codigo: "O seu código", entrar: "Introduza-o no sítio para entrar na sua conta.",
    borrar: "Introduza-o no sítio para eliminar a sua conta. Se não pediu para a eliminar, não partilhe este código com ninguém.",
    caduca: "Expira dentro de 10 minutos.", ajeno: "Se não o pediu, ignore este e-mail.",
    borrada: "Eliminámos a sua conta", hecho: "Eliminámos a sua conta e os dados que tinha guardados nela.",
    pedidos: "Conservamos as suas encomendas durante os prazos legais.",
    dudas: "Se não foi você que a eliminou, responda a este e-mail.",
  },
  it: {
    cuenta: "Il tuo account", codigo: "Il tuo codice", entrar: "Inseriscilo sul sito per accedere al tuo account.",
    borrar: "Inseriscilo sul sito per eliminare il tuo account. Se non hai chiesto di eliminarlo, non condividere questo codice con nessuno.",
    caduca: "Scade tra 10 minuti.", ajeno: "Se non l’hai richiesto tu, ignora questa e-mail.",
    borrada: "Abbiamo eliminato il tuo account", hecho: "Abbiamo eliminato il tuo account e i dati che vi erano salvati.",
    pedidos: "Conserviamo i tuoi ordini per i termini di legge.",
    dudas: "Se non sei stato tu a eliminarlo, rispondi a questa e-mail.",
  },
  de: {
    cuenta: "Ihr Konto", codigo: "Ihr Code", entrar: "Geben Sie ihn auf der Website ein, um sich in Ihrem Konto anzumelden.",
    borrar: "Geben Sie ihn auf der Website ein, um Ihr Konto zu löschen. Falls Sie die Löschung nicht angefordert haben, geben Sie diesen Code an niemanden weiter.",
    caduca: "Er ist 10 Minuten gültig.", ajeno: "Falls Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail.",
    borrada: "Wir haben Ihr Konto gelöscht", hecho: "Wir haben Ihr Konto und die darin gespeicherten Daten gelöscht.",
    pedidos: "Ihre Bestellungen bewahren wir für die Dauer der gesetzlichen Fristen auf.",
    dudas: "Falls Sie es nicht selbst gelöscht haben, antworten Sie bitte auf diese E-Mail.",
  },
};

const fin = `
<tr><td style="padding:0 0 32px;font-size:0;line-height:0;">&nbsp;</td></tr>`;

/** El código va también en el asunto: en el móvil se lee sin abrir el correo. */
export function correoCodigo(codigo: string, lang: Idioma, para: "entrar" | "borrar", logo: string | null): Correo {
  const t = textos[lang];
  return {
    asunto: `${t.codigo}: ${codigo}`,
    texto: [`${t.codigo}: ${codigo}`, "", t[para], t.caduca, "", t.ajeno, "", MARCA].join("\n"),
    html: marco({
      lang, logo, previa: `${codigo}. ${t.caduca}`, antetitulo: t.cuenta, titulo: t.codigo, pie: t.ajeno,
      filas: `
<tr><td align="center" style="padding:24px 24px 0;${SERIF}font-size:40px;line-height:48px;letter-spacing:8px;color:#7d600f;">${codigo}</td></tr>
${filaDestacada(`${t[para]} ${t.caduca}`)}${fin}`,
    }),
  };
}

export function correoBorrada(lang: Idioma, logo: string | null): Correo {
  const t = textos[lang];
  return {
    asunto: t.borrada,
    texto: [t.hecho, t.pedidos, "", t.dudas, "", MARCA].join("\n"),
    html: marco({
      lang, logo, previa: t.hecho, antetitulo: t.cuenta, titulo: t.borrada, pie: t.dudas,
      filas: `${filaDestacada(`${t.hecho} ${t.pedidos}`)}${fin}`,
    }),
  };
}
