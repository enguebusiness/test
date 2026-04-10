import type { JSONContent } from "@tiptap/core";

export interface GlobalTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  content_json: JSONContent;
}

function section(content: JSONContent["content"], opts?: {
  bgColor?: string;
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  align?: string;
}): JSONContent {
  return {
    type: "section",
    attrs: {
      backgroundColor:   opts?.bgColor       ?? "#ffffff",
      align:             opts?.align          ?? "left",
      borderRadius:      0,
      borderWidth:       0,
      borderColor:       "transparent",
      paddingTop:        opts?.paddingTop     ?? 16,
      paddingRight:      opts?.paddingRight   ?? 24,
      paddingBottom:     opts?.paddingBottom  ?? 16,
      paddingLeft:       opts?.paddingLeft    ?? 24,
      marginTop:         0,
      marginRight:       "auto",
      marginBottom:      0,
      marginLeft:        "auto",
      showIfKey:         null,
    },
    content,
  };
}

function paragraph(text: string, attrs?: Record<string, unknown>): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: "left", ...attrs },
    content: [{ type: "text", text }],
  };
}

function paragraphWithVar(parts: (string | { var: string })[], attrs?: Record<string, unknown>): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: "left", ...attrs },
    content: parts.map((p) =>
      typeof p === "string"
        ? { type: "text", text: p }
        : { type: "variable", attrs: { id: p.var, fallback: "", required: false } }
    ),
  };
}

function heading(text: string, level: 1 | 2 | 3 = 2): JSONContent {
  return {
    type: `heading`,
    attrs: { textAlign: "center", level },
    content: [{ type: "text", text }],
  };
}

function spacer(height = 16): JSONContent {
  return { type: "spacer", attrs: { height } };
}

function divider(): JSONContent {
  return { type: "horizontalRule" };
}

function button(text: string, url = "#"): JSONContent {
  return {
    type: "button",
    attrs: {
      text,
      url,
      alignment: "center",
      variant: "filled",
      borderRadius: "round",
      buttonColor: "#5865F2",
      textColor: "#ffffff",
      paddingTop: 12,
      paddingRight: 32,
      paddingBottom: 12,
      paddingLeft: 32,
    },
  };
}

function footer(): JSONContent {
  return {
    type: "footer",
    attrs: { textAlign: "center", maily: true },
    content: [
      { type: "text", text: "Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité de " },
      { type: "variable", attrs: { id: "shopName", fallback: "la boutique", required: false } },
      { type: "text", text: ". " },
      {
        type: "text",
        marks: [{ type: "link", attrs: { href: null, target: "_blank" } }],
        text: "Se désabonner",
        // We'll insert unsubscribeUrl via variable in the link — handled via setVariableValues
      },
    ],
  };
}

function doc(content: JSONContent[]): JSONContent {
  return { type: "doc", content };
}

// ── Templates ─────────────────────────────────────────────────────────────────

const feteMeres: GlobalTemplate = {
  id:       "global-fete-meres",
  name:     "Fête des Mères",
  category: "saisonnier",
  subject:  "Bonne fête des Mères 💐",
  content_json: doc([
    section([
      spacer(8),
      heading("Bonne fête des Mères 💐", 1),
      spacer(8),
    ], { bgColor: "#FFF0F5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"], { textAlign: "left" }),
      spacer(8),
      paragraph("En ce jour spécial, toute l'équipe de ", { textAlign: "left" }),
      paragraphWithVar([{ var: "shopName" }, " vous souhaite une très belle fête des Mères. 💐"]),
      spacer(8),
      paragraph("Pour célébrer toutes les mamans, nous vous réservons une surprise exclusive en boutique. Venez nous rendre visite !"),
      spacer(16),
      button("Voir nos offres", "#"),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const fetePeres: GlobalTemplate = {
  id:       "global-fete-peres",
  name:     "Fête des Pères",
  category: "saisonnier",
  subject:  "Bonne fête des Pères 🎉",
  content_json: doc([
    section([
      spacer(8),
      heading("Bonne fête des Pères 🎉", 1),
      spacer(8),
    ], { bgColor: "#EFF6FF", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Toute l'équipe de ", { var: "shopName" }, " est heureuse de vous souhaiter une très belle fête des Pères ! 🎉"]),
      spacer(8),
      paragraph("Pour l'occasion, une attention particulière vous attend en boutique. Venez en profiter !"),
      spacer(16),
      button("Découvrir l'offre", "#"),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const noel: GlobalTemplate = {
  id:       "global-noel",
  name:     "Noël / Fin d'année",
  category: "saisonnier",
  subject:  "Joyeux Noël et bonne année 🎄",
  content_json: doc([
    section([
      spacer(8),
      heading("Joyeuses fêtes 🎄", 1),
      spacer(8),
    ], { bgColor: "#FFF5F5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["En cette période de fêtes, toute l'équipe de ", { var: "shopName" }, " vous adresse ses meilleurs vœux !"]),
      spacer(8),
      paragraph("Que cette nouvelle année vous apporte joie, santé et bonheur. Nous sommes impatients de vous retrouver en boutique."),
      spacer(8),
      paragraph("🎁 Des offres de fin d'année vous attendent — venez nous rendre visite !"),
      spacer(16),
      button("Voir nos offres de Noël", "#"),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const nouveauProduit: GlobalTemplate = {
  id:       "global-nouveau-produit",
  name:     "Nouveau produit",
  category: "actualite",
  subject:  "Découvrez notre nouveauté 🆕",
  content_json: doc([
    section([
      spacer(8),
      heading("Nouvelle arrivée ✨", 1),
      spacer(8),
    ], { bgColor: "#F5F3FF", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Chez ", { var: "shopName" }, ", nous avons le plaisir de vous présenter notre toute dernière nouveauté !"]),
      spacer(8),
      paragraph("[ Décrivez votre nouveau produit ici — photo, caractéristiques, prix... ]"),
      spacer(16),
      button("Découvrir le produit", "#"),
      spacer(8),
      paragraph("En avant-première pour nos clients fidèles, venez le découvrir en boutique."),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertureExceptionnelle: GlobalTemplate = {
  id:       "global-ouverture-exceptionnelle",
  name:     "Ouverture exceptionnelle",
  category: "actualite",
  subject:  "Ouverture exceptionnelle — on vous attend !",
  content_json: doc([
    section([
      spacer(8),
      heading("Ouverture exceptionnelle 🔓", 1),
      spacer(8),
    ], { bgColor: "#ECFDF5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([{ var: "shopName" }, " ouvre exceptionnellement ses portes !"]),
      spacer(8),
      paragraph("📅 Date : [ À compléter ]"),
      paragraph("🕐 Horaires : [ À compléter ]"),
      spacer(8),
      paragraph("C'est l'occasion parfaite pour passer nous rendre visite. On vous attend avec plaisir !"),
      spacer(16),
      button("Voir l'itinéraire", "#"),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const reouvertureVacances: GlobalTemplate = {
  id:       "global-reouverture-vacances",
  name:     "Réouverture après vacances",
  category: "actualite",
  subject:  "On est de retour ! 🎉",
  content_json: doc([
    section([
      spacer(8),
      heading("On est de retour ! 🎉", 1),
      spacer(8),
    ], { bgColor: "#FFFBEB", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Les vacances, c'est terminé — ", { var: "shopName" }, " rouvre ses portes et on était impatients de vous retrouver !"]),
      spacer(8),
      paragraph("📅 Réouverture le : [ À compléter ]"),
      spacer(8),
      paragraphWithVar(["Nos horaires habituels reprennent. Venez nous rendre visite, nous avons des nouveautés qui vous attendent !"]),
      spacer(8),
      paragraphWithVar(["Horaires : ", { var: "storeHours" }]),
      spacer(16),
      button("Nous retrouver", "#"),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const promoFlash: GlobalTemplate = {
  id:       "global-promo-flash",
  name:     "Promotion / Offre spéciale",
  category: "promo",
  subject:  "Offre exclusive pour vous 🎁",
  content_json: doc([
    section([
      spacer(8),
      heading("Offre exclusive 🎁", 1),
      spacer(8),
    ], { bgColor: "#FFF9E6", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["En tant que client(e) fidèle de ", { var: "shopName" }, ", nous avons une offre exclusive pour vous :"]),
      spacer(8),
      paragraph("[ Décrivez votre offre ici — réduction, cadeau, avantage exclusif... ]"),
      spacer(16),
      button("Profiter de l'offre", "#"),
      spacer(8),
      paragraph("Offre valable en boutique sur présentation de cet email. Dans la limite des stocks disponibles."),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 24 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

export const GLOBAL_TEMPLATES: GlobalTemplate[] = [
  feteMeres,
  fetePeres,
  noel,
  nouveauProduit,
  ouvertureExceptionnelle,
  reouvertureVacances,
  promoFlash,
];
