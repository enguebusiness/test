import type { JSONContent } from "@tiptap/core";

export interface GlobalTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  content_json: JSONContent;
}

// ─── Helpers de base ──────────────────────────────────────────────────────────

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

function paragraphCenter(text: string): JSONContent {
  return paragraph(text, { textAlign: "center" });
}

/** Paragraphe avec texte en couleur (pour sections sombres) */
function paragraphColored(text: string, color: string, align: "left" | "center" = "left"): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: align },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

/** Paragraphe multi-morceaux avec couleur */
function paragraphColoredParts(
  parts: (string | { var: string })[],
  color: string,
  align: "left" | "center" = "left"
): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: align },
    content: parts.map((p) =>
      typeof p === "string"
        ? { type: "text", text: p, marks: [{ type: "textStyle", attrs: { color } }] }
        : { type: "variable", attrs: { id: p.var, fallback: "", required: false } }
    ),
  };
}

function heading(text: string, level: 1 | 2 | 3 = 2): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [{ type: "text", text }],
  };
}

/** Titre avec couleur personnalisée */
function headingColored(text: string, color: string, level: 1 | 2 | 3 = 1): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

/** Titre aligné à gauche */
function headingLeft(text: string, level: 1 | 2 | 3 = 2): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "left", level },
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
      text, url,
      alignment: "center",
      variant: "filled",
      borderRadius: "round",
      buttonColor: "#5865F2",
      textColor: "#ffffff",
      paddingTop: 12, paddingRight: 32,
      paddingBottom: 12, paddingLeft: 32,
    },
  };
}

/** Bouton avec couleur personnalisée */
function buttonStyled(text: string, url = "#", bgColor = "#1C1C1E", textColor = "#ffffff"): JSONContent {
  return {
    type: "button",
    attrs: {
      text, url,
      alignment: "center",
      variant: "filled",
      borderRadius: "round",
      buttonColor: bgColor,
      textColor,
      paddingTop: 14, paddingRight: 40,
      paddingBottom: 14, paddingLeft: 40,
    },
  };
}

/** Bouton style outline */
function buttonOutline(text: string, url = "#"): JSONContent {
  return {
    type: "button",
    attrs: {
      text, url,
      alignment: "center",
      variant: "outline",
      borderRadius: "smooth",
      buttonColor: "#1C1C1E",
      textColor: "#1C1C1E",
      paddingTop: 12, paddingRight: 32,
      paddingBottom: 12, paddingLeft: 32,
    },
  };
}

/** Bloc image vide (zone de dépôt) */
function imagePlaceholder(alt = "Image", borderRadius = 0): JSONContent {
  return {
    type: "image",
    attrs: {
      src: "",
      alt,
      title: null,
      width: "auto",
      height: "auto",
      alignment: "center",
      externalLink: null,
      isExternalLinkVariable: false,
      isSrcVariable: false,
      borderRadius,
      showIfKey: null,
    },
  };
}

/** Layout 2 colonnes — contenu direct du doc (pas dans une section) */
function columns2(
  leftContent: JSONContent[],
  rightContent: JSONContent[],
  gap = 16
): JSONContent {
  return {
    type: "columns",
    attrs: { gap, showIfKey: null },
    content: [
      {
        type: "column",
        attrs: { columnId: "col-left", width: "50", verticalAlign: "top" },
        content: leftContent,
      },
      {
        type: "column",
        attrs: { columnId: "col-right", width: "50", verticalAlign: "top" },
        content: rightContent,
      },
    ],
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
      },
    ],
  };
}

function doc(content: JSONContent[]): JSONContent {
  return { type: "doc", content };
}

// ─── Templates existants ──────────────────────────────────────────────────────

const feteMeres: GlobalTemplate = {
  id:       "global-fete-meres",
  name:     "Fête des Mères",
  category: "saisonnier",
  subject:  "Bonne fête des Mères",
  content_json: doc([
    section([
      spacer(8),
      heading("Bonne fête des Mères", 1),
      spacer(8),
    ], { bgColor: "#FFF0F5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"], { textAlign: "left" }),
      spacer(8),
      paragraph("En ce jour spécial, toute l'équipe de "),
      paragraphWithVar([{ var: "shopName" }, " vous souhaite une très belle fête des Mères."]),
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
  subject:  "Bonne fête des Pères",
  content_json: doc([
    section([
      spacer(8),
      heading("Bonne fête des Pères", 1),
      spacer(8),
    ], { bgColor: "#EFF6FF", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Toute l'équipe de ", { var: "shopName" }, " est heureuse de vous souhaiter une très belle fête des Pères !"]),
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
  subject:  "Joyeux Noël et bonne année",
  content_json: doc([
    section([
      spacer(8),
      heading("Joyeuses fêtes", 1),
      spacer(8),
    ], { bgColor: "#FFF5F5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["En cette période de fêtes, toute l'équipe de ", { var: "shopName" }, " vous adresse ses meilleurs vœux !"]),
      spacer(8),
      paragraph("Que cette nouvelle année vous apporte joie, santé et bonheur. Nous sommes impatients de vous retrouver en boutique."),
      spacer(8),
      paragraph("Des offres de fin d'année vous attendent — venez nous rendre visite !"),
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
  subject:  "Découvrez notre nouveauté",
  content_json: doc([
    section([
      spacer(8),
      heading("Nouvelle arrivée", 1),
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
      heading("Ouverture exceptionnelle", 1),
      spacer(8),
    ], { bgColor: "#ECFDF5", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([{ var: "shopName" }, " ouvre exceptionnellement ses portes !"]),
      spacer(8),
      paragraph("Date : [ À compléter ]"),
      paragraph("Horaires : [ À compléter ]"),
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
  subject:  "On est de retour !",
  content_json: doc([
    section([
      spacer(8),
      heading("On est de retour !", 1),
      spacer(8),
    ], { bgColor: "#FFFBEB", align: "center", paddingTop: 32, paddingBottom: 24 }),
    section([
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Les vacances, c'est terminé — ", { var: "shopName" }, " rouvre ses portes et on était impatients de vous retrouver !"]),
      spacer(8),
      paragraph("Réouverture le : [ À compléter ]"),
      spacer(8),
      paragraph("Nos horaires habituels reprennent. Venez nous rendre visite, nous avons des nouveautés qui vous attendent !"),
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
  subject:  "Offre exclusive pour vous",
  content_json: doc([
    section([
      spacer(8),
      heading("Offre exclusive", 1),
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

// ─── Nouveaux templates haute qualité ────────────────────────────────────────

/**
 * Style Apple — minimaliste, épuré, un seul message fort
 * Structure : image hero + grand titre + CTA unique
 */
const minimaliste: GlobalTemplate = {
  id:       "global-minimaliste",
  name:     "Minimaliste (style Apple)",
  category: "actualite",
  subject:  "[ Votre sujet ]",
  content_json: doc([
    // Zone image plein cadre
    section([
      imagePlaceholder("Image principale", 0),
    ], { bgColor: "#F5F5F7", paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 }),
    // Titre + accroche
    section([
      spacer(40),
      heading("Un message fort.\nUne seule idée.", 1),
      spacer(16),
      paragraphCenter("La phrase qui donne envie — courte, directe, mémorable."),
      spacer(32),
      button("Découvrir", "#"),
      spacer(40),
    ], { bgColor: "#FFFFFF", paddingLeft: 48, paddingRight: 48, paddingTop: 0, paddingBottom: 0 }),
    // Footer
    section([divider(), spacer(8), footer()], { bgColor: "#F5F5F7", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Style éditorial — Zara / Sézane
 * Structure : grand visuel, headline audacieux, texte minimal
 */
const editorial: GlobalTemplate = {
  id:       "global-editorial",
  name:     "Éditorial (style Zara)",
  category: "saisonnier",
  subject:  "[ La nouvelle collection ]",
  content_json: doc([
    // Image plein cadre
    section([
      imagePlaceholder("Visuel éditorial", 0),
    ], { bgColor: "#000000", paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 }),
    // Headline fort
    section([
      spacer(48),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 1 },
        content: [{
          type: "text",
          text: "LA NOUVELLE\nCOLLECTION",
          marks: [{ type: "textStyle", attrs: { color: "#1C1C1E" } }],
        }],
      },
      spacer(20),
      paragraphCenter("Disponible maintenant en boutique."),
      spacer(32),
      buttonOutline("Voir la collection", "#"),
      spacer(48),
    ], { bgColor: "#FFFFFF", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    // Bande noire bas
    section([
      spacer(4),
      paragraphColored("© " + new Date().getFullYear() + " — Tous droits réservés", "#FFFFFF", "center"),
      spacer(4),
    ], { bgColor: "#1C1C1E", paddingTop: 12, paddingBottom: 12 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Offre Flash avec code promo mis en avant
 * Style Fnac / Booking — urgence, code bien visible
 */
const offreCodePromo: GlobalTemplate = {
  id:       "global-offre-code-promo",
  name:     "Code promo (style Fnac)",
  category: "promo",
  subject:  "Votre réduction exclusive vous attend",
  content_json: doc([
    // Header dark avec offre
    section([
      spacer(8),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "OFFRE EXCLUSIVE · CLIENTS FIDÈLES",
          marks: [
            { type: "textStyle", attrs: { color: "#C9A96E" } },
          ],
        }],
      },
      spacer(8),
      headingColored("−20% sur votre prochaine visite", "#FFFFFF", 1),
      spacer(4),
      paragraphColored("Offre valable jusqu'au [ date ]", "#A1A1AA", "center"),
      spacer(16),
    ], { bgColor: "#1C1C1E", paddingTop: 32, paddingBottom: 32, paddingLeft: 32, paddingRight: 32 }),
    // Corps du message
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["En remerciement de votre fidélité chez ", { var: "shopName" }, ", nous avons une réduction exclusive pour vous — valable sur votre prochain passage."]),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 8 }),
    // Bloc code promo
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "VOTRE CODE",
          marks: [{ type: "textStyle", attrs: { color: "#8E8E93" } }],
        }],
      },
      spacer(8),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 2 },
        content: [{
          type: "text",
          text: "FIDELITE20",
          marks: [
            { type: "bold" },
            { type: "textStyle", attrs: { color: "#1C1C1E" } },
          ],
        }],
      },
      spacer(8),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "→ Remplacez ce code par le vôtre",
          marks: [{ type: "textStyle", attrs: { color: "#8E8E93" } }],
        }],
      },
      spacer(16),
    ], { bgColor: "#F5F0E8", paddingTop: 0, paddingBottom: 0 }),
    // CTA + mentions légales
    section([
      spacer(24),
      button("J'en profite maintenant", "#"),
      spacer(16),
      paragraphCenter("Présentez cet email en boutique · Non cumulable avec d'autres offres"),
      spacer(8),
    ], { paddingTop: 0, paddingBottom: 16 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * VIP Exclusif — style luxe, sombre, Ferrari / Louis Vuitton
 * Fond très sombre, accents dorés, ton exclusif
 */
const vipExclusif: GlobalTemplate = {
  id:       "global-vip-exclusif",
  name:     "VIP Exclusif (style Luxe)",
  category: "promo",
  subject:  "Votre invitation privée",
  content_json: doc([
    // En-tête très sombre avec badge "VIP"
    section([
      spacer(32),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "— RÉSERVÉ À NOS CLIENTS VIP —",
          marks: [{ type: "textStyle", attrs: { color: "#C9A96E" } }],
        }],
      },
      spacer(12),
      headingColored("Votre invitation\nprivée", "#FFFFFF", 1),
      spacer(8),
      paragraphColored("Un accès exclusif que nous vous réservons à vous.", "#A1A1AA", "center"),
      spacer(32),
    ], { bgColor: "#111111", paddingTop: 0, paddingBottom: 0, paddingLeft: 40, paddingRight: 40 }),
    // Séparateur doré
    section([
      {
        type: "horizontalRule",
      },
    ], { bgColor: "#1C1C1E", paddingTop: 0, paddingBottom: 0 }),
    // Corps sombre — message personnalisé
    section([
      spacer(24),
      paragraphColoredParts([{ var: "firstName" }, ","], "#FFFFFF"),
      spacer(12),
      paragraphColored(
        "Vous faites partie de nos clients les plus précieux. C'est pourquoi nous vous adressons en avant-première cette invitation — avant tout le monde.",
        "#D4D4D8"
      ),
      spacer(16),
      paragraphColored("Ce que nous vous réservons :", "#C9A96E"),
      spacer(8),
      paragraphColored("· Accès prioritaire à notre nouveauté", "#FFFFFF"),
      paragraphColored("· Réduction exceptionnelle réservée VIP", "#FFFFFF"),
      paragraphColored("· [ Complétez avec votre avantage ]", "#FFFFFF"),
      spacer(24),
    ], { bgColor: "#1C1C1E", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    // CTA sur fond clair
    section([
      spacer(32),
      buttonStyled("Accéder à mon invitation", "#", "#C9A96E", "#111111"),
      spacer(12),
      paragraphCenter("Offre valable jusqu'au [ date ] · Réservée à ce destinataire"),
      spacer(32),
    ], { bgColor: "#FFFFFF", paddingTop: 0, paddingBottom: 0, paddingLeft: 40, paddingRight: 40 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Lancement produit avec 2 colonnes — style Apple Store / Sephora
 * Image hero + colonnes arguments + CTA fort
 */
const lancementProduit: GlobalTemplate = {
  id:       "global-lancement-produit",
  name:     "Lancement produit (2 colonnes)",
  category: "actualite",
  subject:  "Découvrez notre nouveauté en exclusivité",
  content_json: doc([
    // Badge "nouveau"
    section([
      spacer(8),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "NOUVEAUTÉ",
          marks: [{ type: "textStyle", attrs: { color: "#5865F2" } }],
        }],
      },
      spacer(4),
      heading("En avant-première\npour vous", 1),
      spacer(8),
      paragraphWithVar(["Disponible dès maintenant chez ", { var: "shopName" }, "."], { textAlign: "center" }),
      spacer(16),
    ], { bgColor: "#F8F8FF", paddingTop: 32, paddingBottom: 24, paddingLeft: 32, paddingRight: 32 }),
    // Image plein cadre
    section([
      imagePlaceholder("Photo du produit", 8),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    // Colonnes arguments
    columns2(
      [
        section([
          headingLeft("Pourquoi vous allez l'adorer", 3),
          spacer(8),
          paragraph("[ Argument 1 — qualité, bénéfice, sensation ]"),
          spacer(4),
          paragraph("[ Argument 2 — ce qui le rend unique ]"),
          spacer(4),
          paragraph("[ Argument 3 — l'expérience qu'il procure ]"),
        ], { paddingLeft: 16, paddingRight: 8 }),
        section([
          headingLeft("Ce que vous obtenez", 3),
          spacer(8),
          paragraph("[ Résultat 1 ]"),
          spacer(4),
          paragraph("[ Résultat 2 ]"),
          spacer(4),
          paragraph("[ Prix · Disponibilité ]"),
        ], { paddingLeft: 8, paddingRight: 16 }),
    ],
    [],
    24,
    ),
    // CTA
    section([
      spacer(24),
      paragraphWithVar(["Venez le découvrir en boutique. On vous attend chez ", { var: "shopName" }, " !"]),
      spacer(16),
      button("Je veux le voir", "#"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Invitation événement — style Starbucks / Nike
 * Détails structurés, date bien visible, RSVP
 */
const invitationEvenement: GlobalTemplate = {
  id:       "global-invitation-evenement",
  name:     "Invitation événement",
  category: "actualite",
  subject:  "Vous êtes invité(e) — places limitées",
  content_json: doc([
    // Header accent
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "VOUS ÊTES INVITÉ(E)",
          marks: [{ type: "textStyle", attrs: { color: "#FFFFFF" } }],
        }],
      },
      spacer(8),
      headingColored("[ Nom de l'événement ]", "#FFFFFF", 1),
      spacer(16),
    ], { bgColor: "#5865F2", paddingTop: 24, paddingBottom: 24, paddingLeft: 32, paddingRight: 32 }),
    // Détails événement
    section([
      spacer(16),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(12),
      paragraphWithVar([{ var: "shopName" }, " organise un événement et nous avons pensé à vous."]),
      spacer(20),
      // Détails structurés
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Date  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Jour, date et heure ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Lieu  ", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { id: "storeAddress", fallback: "[ Adresse ]", required: false } },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Places  ", marks: [{ type: "bold" }] },
          { type: "text", text: "Limitées — réservez vite" },
        ],
      },
      spacer(20),
      paragraph("[ Décrivez l'événement en quelques lignes — ambiance, programme, ce qui vous attend ]"),
      spacer(16),
    ], { paddingTop: 8, paddingBottom: 0 }),
    // CTA RSVP
    section([
      spacer(8),
      buttonStyled("Je confirme ma présence", "#", "#5865F2", "#FFFFFF"),
      spacer(16),
      paragraphCenter("Places limitées · Réservation obligatoire"),
      spacer(16),
    ], { bgColor: "#F8F8FF", paddingTop: 8, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Réengagement — style Airbnb / Spotify
 * Chaleureux, personnalisé, "vous nous manquez"
 */
const reengagement: GlobalTemplate = {
  id:       "global-reengagement",
  name:     "Réengagement (\"Vous nous manquez\")",
  category: "promo",
  subject:  "On pense à vous",
  content_json: doc([
    // Header chaleureux
    section([
      spacer(32),
      heading("Cela fait un moment\nqu'on ne vous a pas vu.", 1),
      spacer(8),
      paragraphWithVar(["Vous nous manquez, ", { var: "firstName" }, "."], { textAlign: "center" }),
      spacer(32),
    ], { bgColor: "#FFF9F0", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    // Message
    section([
      spacer(8),
      paragraphWithVar(["La boutique ", { var: "shopName" }, " a pensé à vous — et pour vous faire revenir, nous avons une petite surprise."]),
      spacer(8),
      paragraph("[ Décrivez votre avantage de réengagement : remise, cadeau, offre de bienvenue retour... ]"),
      spacer(8),
      paragraphColored("Offre valable pour votre prochain passage uniquement.", "#8E8E93"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    // CTA
    section([
      spacer(16),
      buttonStyled("Je reviens vous voir", "#", "#FF9500", "#FFFFFF"),
      spacer(24),
    ], { bgColor: "#FFFFFF", paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Fidélité / Récompense — style Sephora / Starbucks Rewards
 * Annonce d'une récompense débloquée, variables points/reward
 */
const recompenseFidelite: GlobalTemplate = {
  id:       "global-recompense-fidelite",
  name:     "Récompense fidélité",
  category: "promo",
  subject:  "Votre récompense est disponible",
  content_json: doc([
    // Badge récompense
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "PROGRAMME FIDÉLITÉ",
          marks: [{ type: "textStyle", attrs: { color: "#D97706" } }],
        }],
      },
      spacer(8),
      heading("Votre récompense\nest disponible !", 1),
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, ", vous avez atteint le seuil qui débloque une récompense."], { textAlign: "center" }),
      spacer(24),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Détail récompense
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{ type: "text", text: "Ce que vous avez gagné", marks: [{ type: "bold" }] }],
      },
      spacer(8),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 2 },
        content: [{
          type: "variable",
          attrs: { id: "reward", fallback: "[ Votre récompense ]", required: false },
        }],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "Cumulé : " },
          { type: "variable", attrs: { id: "visitCount", fallback: "?", required: false } },
          { type: "text", text: " passages · " },
          { type: "variable", attrs: { id: "points", fallback: "?", required: false } },
          { type: "text", text: " points" },
        ],
      },
      spacer(16),
    ], { bgColor: "#FEF3C7", paddingTop: 0, paddingBottom: 0 }),
    // CTA
    section([
      spacer(24),
      paragraphWithVar(["Venez récupérer votre récompense en boutique chez ", { var: "shopName" }, " !"]),
      spacer(16),
      buttonStyled("Je viens la récupérer", "#", "#D97706", "#FFFFFF"),
      spacer(8),
      paragraphCenter("Présentez cet email en caisse · Valable 30 jours"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Templates événementiels locaux ──────────────────────────────────────────

/**
 * Fin d'année scolaire — cadeaux pour la maîtresse / le maître
 * Chaud, familial, bouquet/coffret — début juin
 */
const finAnneeMaitresse: GlobalTemplate = {
  id:       "global-fin-annee-maitresse",
  name:     "Fin d'année de maîtresse",
  category: "saisonnier",
  subject:  "Idées cadeaux pour la fin d'année scolaire",
  content_json: doc([
    // Header pastel
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "FIN D'ANNÉE SCOLAIRE",
          marks: [{ type: "textStyle", attrs: { color: "#059669" } }],
        }],
      },
      spacer(8),
      heading("Un cadeau qui dit\nmerci du fond du cœur", 1),
      spacer(8),
      paragraphCenter("Pour la maîtresse, le maître, l'ATSEM… ils le méritent !"),
      spacer(24),
    ], { bgColor: "#F0FDF4", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Image
    section([
      imagePlaceholder("Idées cadeaux fin d'année", 12),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    // Corps
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["La fin d'année approche — et avec elle, l'occasion de remercier celles et ceux qui ont accompagné vos enfants toute l'année. Chez ", { var: "shopName" }, ", nous avons sélectionné des idées cadeaux qui feront sourire."]),
      spacer(12),
      paragraph("· Coffrets gourmands et bougies"),
      paragraph("· Articles de papeterie et carnets"),
      paragraph("· [ Votre sélection personnalisée ]"),
      spacer(8),
      paragraph("Besoin d'un emballage cadeau ? On s'en occupe pour vous en boutique."),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    // CTA
    section([
      spacer(8),
      buttonStyled("Voir nos idées cadeaux", "#", "#059669", "#FFFFFF"),
      spacer(8),
      paragraphCenter("En boutique jusqu'au [ date ] — dernières semaines scolaires"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Ouverture exceptionnelle le dimanche pour un événement local
 * Lié à un événement de la ville (braderie, fête, marché, etc.)
 */
const ouvertDimancheEvenement: GlobalTemplate = {
  id:       "global-ouvert-dimanche-evenement",
  name:     "Ouvert le dimanche — événement local",
  category: "actualite",
  subject:  "On ouvre le dimanche pour l'occasion !",
  content_json: doc([
    // Header couleur fête locale
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "DIMANCHE EXCEPTIONNEL",
          marks: [{ type: "textStyle", attrs: { color: "#EA580C" } }],
        }],
      },
      spacer(8),
      heading("On ouvre le dimanche\npour l'événement !", 1),
      spacer(8),
      paragraphCenter("[ Nom de l'événement — braderie, fête de quartier, marché… ]"),
      spacer(24),
    ], { bgColor: "#FFF7ED", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Détails
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(12),
      paragraphWithVar(["À l'occasion de [ nom de l'événement ], ", { var: "shopName" }, " ouvre exceptionnellement ses portes ce dimanche. C'est l'occasion de passer nous voir pendant votre journée !"]),
      spacer(20),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Quand  ", marks: [{ type: "bold" }] },
          { type: "text", text: "Dimanche [ date ] — [ heure d'ouverture ] à [ heure de fermeture ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Où  ", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { id: "storeAddress", fallback: "[ Adresse de la boutique ]", required: false } },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Ambiance  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Ce que vous préparez ce dimanche — offres, animations, surprises ]" },
        ],
      },
      spacer(20),
      paragraph("On vous attend en famille, entre amis — ce sera une belle journée !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    // CTA
    section([
      spacer(8),
      buttonStyled("Voir l'itinéraire", "#", "#EA580C", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Jour de pont — ouverture exceptionnelle entre un jour férié et le weekend
 * Information simple et rassurante : "on est ouvert"
 */
const jourDePont: GlobalTemplate = {
  id:       "global-jour-de-pont",
  name:     "Jour de pont — on est ouvert",
  category: "actualite",
  subject:  "Pont du [ fête ] : on est ouvert !",
  content_json: doc([
    // Header neutre, info
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "INFO HORAIRES",
          marks: [{ type: "textStyle", attrs: { color: "#2563EB" } }],
        }],
      },
      spacer(8),
      heading("Pendant le pont,\nnous restons ouverts !", 1),
      spacer(8),
      paragraphCenter("[ Jour férié ] · [ Vendredi / Lundi ] de pont"),
      spacer(24),
    ], { bgColor: "#EFF6FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Message
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Vous vous demandez si ", { var: "shopName" }, " est ouvert pendant le pont ? La réponse est oui — on vous accueille dans nos horaires habituels."]),
      spacer(20),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "[ Jour férié ]  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Fermé / Ouvert de X à Y ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "[ Jour de pont ]  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Ouvert de X à Y ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Samedi  ", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { id: "storeHours", fallback: "Horaires habituels", required: false } },
        ],
      },
      spacer(20),
      paragraph("Le pont, c'est aussi l'occasion parfaite pour flâner sans se presser. On vous réserve le meilleur accueil !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    // CTA
    section([
      spacer(8),
      buttonStyled("Nous rendre visite", "#", "#2563EB", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Annonce de fermeture pour les vacances
 * Clair, structuré, avec date de réouverture
 */
const fermetureVacances: GlobalTemplate = {
  id:       "global-fermeture-vacances",
  name:     "Fermeture vacances",
  category: "actualite",
  subject:  "Congés d'été — on ferme bientôt",
  content_json: doc([
    // Header
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "FERMETURE VACANCES",
          marks: [{ type: "textStyle", attrs: { color: "#7C3AED" } }],
        }],
      },
      spacer(8),
      heading("On part en vacances —\nà très bientôt !", 1),
      spacer(8),
      paragraphCenter("Toute l'équipe profite d'un repos bien mérité."),
      spacer(24),
    ], { bgColor: "#F5F3FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Dates
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{ type: "text", text: "Nos dates de fermeture", marks: [{ type: "bold" }] }],
      },
      spacer(12),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "Fermeture le  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ date de fermeture ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "Réouverture le  ", marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "#7C3AED" } }] },
          { type: "text", text: "[ date de réouverture ]", marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "#7C3AED" } }] },
        ],
      },
      spacer(16),
    ], { bgColor: "#EDE9FE", paddingTop: 0, paddingBottom: 0 }),
    // Corps
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["Toute l'équipe de ", { var: "shopName" }, " prend des vacances bien méritées. Nous fermons le [ date ] et serons de retour pour vous accueillir le [ date de réouverture ]."]),
      spacer(8),
      paragraph("Pendant notre absence, vous pouvez nous contacter par email — nous vous répondrons dès notre retour."),
      spacer(8),
      paragraph("Merci pour votre fidélité et votre confiance tout au long de l'année. On revient avec plein de nouveautés !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    // Pré-footer chaleureux
    section([
      spacer(8),
      paragraphWithVar(["Bonnes vacances de la part de toute l'équipe ", { var: "shopName" }, " !"], { textAlign: "center" }),
      spacer(16),
    ], { bgColor: "#F5F3FF", paddingTop: 8, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Rappel réouverture — envoyé 2-3 jours avant la reprise
 * Crée l'impatience, annonce les nouveautés
 */
const rappelReouverture: GlobalTemplate = {
  id:       "global-rappel-reouverture",
  name:     "Rappel réouverture (J-3)",
  category: "actualite",
  subject:  "On rouvre dans 3 jours — les nouveautés vous attendent",
  content_json: doc([
    // Header compte à rebours
    section([
      spacer(24),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{
          type: "text",
          text: "BIENTÔT DE RETOUR",
          marks: [{ type: "textStyle", attrs: { color: "#D97706" } }],
        }],
      },
      spacer(8),
      heading("Dans [ 3 jours ],\nvos portes rouvrent !", 1),
      spacer(8),
      paragraphCenter("On a hâte de vous retrouver."),
      spacer(24),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    // Image teaser
    section([
      imagePlaceholder("Aperçu des nouveautés", 8),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    // Message teaser
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar(["La boutique ", { var: "shopName" }, " rouvre ses portes [ dans X jours ] — le [ date d'ouverture ] ! Après ces vacances, on vous revient avec plein de bonnes choses."]),
      spacer(12),
      paragraph("Ce qui vous attend :"),
      spacer(4),
      paragraph("· [ Nouveauté 1 — nouvelle collection, produit phare... ]"),
      paragraph("· [ Nouveauté 2 — service, animation... ]"),
      paragraph("· [ Surprise à découvrir en boutique ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    // Date + CTA
    section([
      spacer(8),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "Réouverture : ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ date ] à [ heure ]", marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "#D97706" } }] },
        ],
      },
      spacer(4),
      paragraphWithVar([{ var: "storeAddress" }], { textAlign: "center" }),
      spacer(16),
      buttonStyled("Je marque la date !", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Export ───────────────────────────────────────────────────────────────────

export const GLOBAL_TEMPLATES: GlobalTemplate[] = [
  // Existants
  feteMeres,
  fetePeres,
  noel,
  nouveauProduit,
  ouvertureExceptionnelle,
  reouvertureVacances,
  promoFlash,
  // Nouveaux haute qualité
  minimaliste,
  editorial,
  offreCodePromo,
  vipExclusif,
  lancementProduit,
  invitationEvenement,
  reengagement,
  recompenseFidelite,
  // Événementiels locaux
  finAnneeMaitresse,
  ouvertDimancheEvenement,
  jourDePont,
  fermetureVacances,
  rappelReouverture,
];
