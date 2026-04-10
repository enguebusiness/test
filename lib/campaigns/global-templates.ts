import type { JSONContent } from "@tiptap/core";

export interface GlobalTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  preheader?: string;
  content_json: JSONContent;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function section(
  content: JSONContent["content"],
  opts?: {
    bgColor?: string;
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    align?: string;
  }
): JSONContent {
  return {
    type: "section",
    attrs: {
      backgroundColor:  opts?.bgColor      ?? "#ffffff",
      align:            opts?.align         ?? "left",
      borderRadius:     0,
      borderWidth:      0,
      borderColor:      "transparent",
      paddingTop:       opts?.paddingTop    ?? 16,
      paddingRight:     opts?.paddingRight  ?? 24,
      paddingBottom:    opts?.paddingBottom ?? 16,
      paddingLeft:      opts?.paddingLeft   ?? 24,
      marginTop:        0,
      marginRight:      "auto",
      marginBottom:     0,
      marginLeft:       "auto",
      showIfKey:        null,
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

function paragraphWithVar(
  parts: (string | { var: string })[],
  attrs?: Record<string, unknown>
): JSONContent {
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

function paragraphColored(
  text: string,
  color: string,
  align: "left" | "center" = "left"
): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: align },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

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

function headingColored(text: string, color: string, level: 1 | 2 | 3 = 1): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

function headingLeft(text: string, level: 1 | 2 | 3 = 2): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "left", level },
    content: [{ type: "text", text }],
  };
}

/**
 * Titre centré avec saut de ligne réel entre deux parties.
 * Remplace l'usage de "\n" dans les strings, qui n'est pas rendu par Maily.
 */
function headingBreak(line1: string, line2: string, level: 1 | 2 | 3 = 1): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [
      { type: "text", text: line1 },
      { type: "hardBreak" },
      { type: "text", text: line2 },
    ],
  };
}

/** Titre coloré avec saut de ligne réel */
function headingColoredBreak(
  line1: string,
  line2: string,
  color: string,
  level: 1 | 2 | 3 = 1
): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [
      { type: "text", text: line1, marks: [{ type: "textStyle", attrs: { color } }] },
      { type: "hardBreak" },
      { type: "text", text: line2, marks: [{ type: "textStyle", attrs: { color } }] },
    ],
  };
}

/** Étiquette courte en couleur centrée — ex: "FÊTE DES MÈRES", "NOUVEAUTÉ" */
function badge(text: string, color: string): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: "center" },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

/** Ligne en gras (utilisée pour les labels de section) */
function boldLine(text: string, align: "left" | "center" = "left"): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: align },
    content: [{ type: "text", text, marks: [{ type: "bold" }] }],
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

function buttonStyled(
  text: string,
  url = "#",
  bgColor = "#1C1C1E",
  textColor = "#ffffff"
): JSONContent {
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
        marks: [{ type: "link", attrs: { href: "{unsubscribeUrl}", target: "_blank" } }],
        text: "Se désabonner",
      },
    ],
  };
}

function doc(content: JSONContent[]): JSONContent {
  return { type: "doc", content };
}

// ─── Saisonnier ───────────────────────────────────────────────────────────────

const feteMeres: GlobalTemplate = {
  id:        "global-fete-meres",
  name:      "Fête des Mères",
  category:  "saisonnier",
  subject:   "C'est bientôt la fête des Mères — on a des idées pour vous",
  preheader: "Des cadeaux pensés pour elle, disponibles en boutique dès maintenant",
  content_json: doc([
    section([
      spacer(24),
      badge("FÊTE DES MÈRES", "#BE185D"),
      spacer(8),
      headingBreak("Un cadeau qui dit", "je t'aime."),
      spacer(8),
      paragraphCenter("Pour toutes les mamans qui méritent ce qu'il y a de mieux."),
      spacer(24),
    ], { bgColor: "#FFF0F5", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Idées cadeaux fête des Mères", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("Les mamans méritent ce qu'il y a de mieux — et on est là pour vous aider à trouver l'attention parfaite."),
      spacer(12),
      boldLine("Nos idées en boutique :"),
      spacer(4),
      paragraph("· Coffrets soins et beauté"),
      spacer(2),
      paragraph("· Accessoires et bijoux"),
      spacer(2),
      paragraph("· [ Votre sélection personnalisée ]"),
      spacer(12),
      paragraph("Besoin d'un conseil ? Nos équipes vous accompagnent en boutique pour trouver le cadeau idéal."),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Trouver le cadeau parfait", "#", "#BE185D", "#FFFFFF"),
      spacer(8),
      paragraphColored("Disponible en boutique jusqu'au [ date ]", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const fetePeres: GlobalTemplate = {
  id:        "global-fete-peres",
  name:      "Fête des Pères",
  category:  "saisonnier",
  subject:   "Fête des Pères : des idées pour gâter papa",
  preheader: "Des cadeaux qu'il ne s'attendait pas à recevoir — disponibles en boutique",
  content_json: doc([
    section([
      spacer(24),
      badge("FÊTE DES PÈRES", "#1D4ED8"),
      spacer(8),
      headingBreak("Un cadeau à la hauteur", "de son rôle."),
      spacer(8),
      paragraphCenter("Pour tous les papas qui méritent d'être gâtés."),
      spacer(24),
    ], { bgColor: "#EFF6FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Idées cadeaux fête des Pères", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("La fête des Pères approche — l'occasion de montrer à papa combien on y tient, avec un cadeau qui lui ressemble vraiment."),
      spacer(12),
      boldLine("Nos idées pour lui :"),
      spacer(4),
      paragraph("· [ Sélection 1 — décrivez votre produit phare ]"),
      spacer(2),
      paragraph("· [ Sélection 2 ]"),
      spacer(2),
      paragraph("· [ Votre sélection personnalisée ]"),
      spacer(12),
      paragraph("Emballage cadeau disponible sur demande. On s'en occupe pour vous !"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Voir nos idées cadeaux", "#", "#1D4ED8", "#FFFFFF"),
      spacer(8),
      paragraphColored("Disponible en boutique jusqu'au [ date ]", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const noel: GlobalTemplate = {
  id:        "global-noel",
  name:      "Noël / Fin d'année",
  category:  "saisonnier",
  subject:   "Joyeuses fêtes — notre sélection cadeaux est prête pour vous",
  preheader: "Découvrez nos idées en boutique avant les fêtes",
  content_json: doc([
    section([
      spacer(24),
      badge("JOYEUSES FÊTES", "#B91C1C"),
      spacer(8),
      headingBreak("Que cette nouvelle année", "vous apporte le meilleur."),
      spacer(24),
    ], { bgColor: "#FFF5F5", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Ambiance de Noël", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Les fêtes de fin d'année sont là — et avec elles, l'envie de faire plaisir à ceux qu'on aime. Chez ",
        { var: "shopName" },
        ", on a sélectionné les meilleures idées pour vous :",
      ]),
      spacer(12),
      paragraph("· [ Idée cadeau 1 ]"),
      spacer(2),
      paragraph("· [ Idée cadeau 2 ]"),
      spacer(2),
      paragraph("· [ Idée cadeau 3 ]"),
      spacer(16),
      boldLine("Horaires des fêtes :"),
      spacer(4),
      paragraph("[ Complétez avec vos horaires spéciaux ]"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Voir notre sélection de Noël", "#", "#B91C1C", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const finAnneeMaitresse: GlobalTemplate = {
  id:        "global-fin-annee-maitresse",
  name:      "Fin d'année de maîtresse",
  category:  "saisonnier",
  subject:   "Idées cadeaux pour la fin d'année scolaire",
  preheader: "Pour la maîtresse, le maître, l'ATSEM — des idées disponibles en boutique",
  content_json: doc([
    section([
      spacer(24),
      badge("FIN D'ANNÉE SCOLAIRE", "#059669"),
      spacer(8),
      headingBreak("Un cadeau qui dit", "merci du fond du cœur."),
      spacer(8),
      paragraphCenter("Pour la maîtresse, le maître, l'ATSEM… ils le méritent !"),
      spacer(24),
    ], { bgColor: "#F0FDF4", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Idées cadeaux fin d'année", 12),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La fin d'année approche — et avec elle, l'occasion de remercier celles et ceux qui ont accompagné vos enfants toute l'année. Chez ",
        { var: "shopName" },
        ", nous avons sélectionné des idées cadeaux qui feront sourire.",
      ]),
      spacer(12),
      boldLine("Nos idées en boutique :"),
      spacer(4),
      paragraph("· Coffrets gourmands et bougies"),
      spacer(2),
      paragraph("· Articles de papeterie et carnets"),
      spacer(2),
      paragraph("· [ Votre sélection personnalisée ]"),
      spacer(12),
      paragraph("Besoin d'un emballage cadeau ? On s'en occupe pour vous en boutique."),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Voir nos idées cadeaux", "#", "#059669", "#FFFFFF"),
      spacer(8),
      paragraphColored("En boutique jusqu'au [ date ] — dernières semaines scolaires", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Actualité boutique ───────────────────────────────────────────────────────

const nouveauProduit: GlobalTemplate = {
  id:        "global-nouveau-produit",
  name:      "Nouveau produit",
  category:  "actualite",
  subject:   "En avant-première : notre toute dernière nouveauté",
  preheader: "Découvrez-la avant tout le monde — disponible dès maintenant en boutique",
  content_json: doc([
    section([
      spacer(24),
      badge("NOUVEAUTÉ", "#7C3AED"),
      spacer(8),
      headingBreak("Quelque chose de nouveau", "vous attend en boutique."),
      spacer(24),
    ], { bgColor: "#F5F3FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Photo du produit", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Chez ",
        { var: "shopName" },
        ", nous avons le plaisir de vous présenter notre toute dernière nouveauté — disponible dès maintenant.",
      ]),
      spacer(16),
      headingLeft("[ Nom du produit ]", 3),
      spacer(4),
      paragraph("[ Une phrase qui capture l'essence du produit — ce qui le rend unique et pourquoi vous allez l'aimer. ]"),
      spacer(16),
      boldLine("Ce que vous allez apprécier :"),
      spacer(4),
      paragraph("· [ Bénéfice 1 ]"),
      spacer(2),
      paragraph("· [ Bénéfice 2 ]"),
      spacer(2),
      paragraph("· [ Prix · Disponibilité ]"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je veux le voir en boutique", "#", "#7C3AED", "#FFFFFF"),
      spacer(8),
      paragraphColored("Disponible chez " + "[ votre boutique ] · Quantités limitées", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertureExceptionnelle: GlobalTemplate = {
  id:        "global-ouverture-exceptionnelle",
  name:      "Ouverture exceptionnelle",
  category:  "actualite",
  subject:   "On ouvre exceptionnellement — on vous attend !",
  preheader: "[ Date ] · [ Horaires ] · C'est l'occasion parfaite de passer nous voir",
  content_json: doc([
    section([
      spacer(24),
      badge("OUVERTURE EXCEPTIONNELLE", "#059669"),
      spacer(8),
      headingBreak("On ouvre pour vous —", "ne manquez pas ça !"),
      spacer(24),
    ], { bgColor: "#ECFDF5", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Quand  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Jour et date ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Horaires  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Ouverture ] à [ Fermeture ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Où  ", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { id: "storeAddress", fallback: "[ Adresse ]", required: false } },
        ],
      },
      spacer(16),
    ], { bgColor: "#D1FAE5", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        { var: "shopName" },
        " ouvre exceptionnellement ses portes. C'est l'occasion parfaite pour venir découvrir nos nouveautés et profiter d'un accueil personnalisé.",
      ]),
      spacer(8),
      paragraph("[ Ce que vous préparez pour cette ouverture — animations, offres, nouveautés... ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Voir l'itinéraire", "#", "#059669", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const reouvertureVacances: GlobalTemplate = {
  id:        "global-reouverture-vacances",
  name:      "Réouverture après vacances",
  category:  "actualite",
  subject:   "On est de retour — et on a des nouveautés pour vous",
  preheader: "Réouverture le [ date ] · Venez découvrir ce qui vous attend",
  content_json: doc([
    section([
      spacer(24),
      badge("ON EST DE RETOUR", "#D97706"),
      spacer(8),
      headingBreak("Les vacances sont terminées —", "les nouveautés arrivent."),
      spacer(8),
      paragraphCenter("Réouverture le [ date ]"),
      spacer(24),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Aperçu des nouveautés", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Après quelques semaines de repos, toute l'équipe de ",
        { var: "shopName" },
        " est de retour, rechargée et impatiente de vous accueillir.",
      ]),
      spacer(12),
      boldLine("Ce qui vous attend :"),
      spacer(4),
      paragraph("· [ Nouveauté 1 — collection, produit, service ]"),
      spacer(2),
      paragraph("· [ Nouveauté 2 ]"),
      spacer(2),
      paragraph("· [ Offre de réouverture pour nos clients fidèles ]"),
      spacer(12),
      paragraphWithVar(["Horaires : ", { var: "storeHours" }]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("On se retrouve bientôt ?", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertDimancheEvenement: GlobalTemplate = {
  id:        "global-ouvert-dimanche-evenement",
  name:      "Ouvert le dimanche — événement local",
  category:  "actualite",
  subject:   "On ouvre le dimanche pour l'occasion !",
  preheader: "[ Nom de l'événement ] · [ Date ] · On vous attend en famille ou entre amis",
  content_json: doc([
    section([
      spacer(24),
      badge("DIMANCHE EXCEPTIONNEL", "#EA580C"),
      spacer(8),
      headingBreak("On ouvre le dimanche", "pour l'événement !"),
      spacer(8),
      paragraphCenter("[ Nom de l'événement — braderie, fête de quartier, marché… ]"),
      spacer(24),
    ], { bgColor: "#FFF7ED", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Quand  ", marks: [{ type: "bold" }] },
          { type: "text", text: "Dimanche [ date ] — [ ouverture ] à [ fermeture ]" },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Où  ", marks: [{ type: "bold" }] },
          { type: "variable", attrs: { id: "storeAddress", fallback: "[ Adresse ]", required: false } },
        ],
      },
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "left" },
        content: [
          { type: "text", text: "Ambiance  ", marks: [{ type: "bold" }] },
          { type: "text", text: "[ Ce que vous préparez — offres, animations, surprises ]" },
        ],
      },
      spacer(16),
    ], { bgColor: "#FFEDD5", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "À l'occasion de [ nom de l'événement ], ",
        { var: "shopName" },
        " ouvre exceptionnellement ses portes ce dimanche. C'est l'occasion de passer nous voir pendant votre journée !",
      ]),
      spacer(8),
      paragraph("On vous attend en famille, entre amis — ce sera une belle journée !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Passer nous voir", "#", "#EA580C", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const jourDePont: GlobalTemplate = {
  id:        "global-jour-de-pont",
  name:      "Jour de pont — on est ouvert",
  category:  "actualite",
  subject:   "Pont du [ fête ] : on est ouvert !",
  preheader: "On vous accueille dans nos horaires habituels — profitez du pont",
  content_json: doc([
    section([
      spacer(24),
      badge("INFO HORAIRES", "#2563EB"),
      spacer(8),
      headingBreak("Pendant le pont,", "nous restons ouverts !"),
      spacer(8),
      paragraphCenter("[ Jour férié ] · [ Vendredi / Lundi ] de pont"),
      spacer(24),
    ], { bgColor: "#EFF6FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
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
      spacer(16),
    ], { bgColor: "#DBEAFE", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Vous vous demandez si ",
        { var: "shopName" },
        " est ouvert pendant le pont ? La réponse est oui — on vous accueille dans nos horaires habituels.",
      ]),
      spacer(8),
      paragraph("Le pont, c'est aussi l'occasion parfaite pour flâner sans se presser. On vous réserve le meilleur accueil !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Nous rendre visite", "#", "#2563EB", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const fermetureVacances: GlobalTemplate = {
  id:        "global-fermeture-vacances",
  name:      "Fermeture vacances",
  category:  "actualite",
  subject:   "Congés d'été — on ferme bientôt",
  preheader: "Fermeture le [ date ] · Réouverture le [ date ] · On pense à vous",
  content_json: doc([
    section([
      spacer(24),
      badge("FERMETURE VACANCES", "#7C3AED"),
      spacer(8),
      headingBreak("On part en vacances —", "à très bientôt !"),
      spacer(8),
      paragraphCenter("Toute l'équipe profite d'un repos bien mérité."),
      spacer(24),
    ], { bgColor: "#F5F3FF", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      boldLine("Nos dates de fermeture", "center"),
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
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Toute l'équipe de ",
        { var: "shopName" },
        " prend des vacances bien méritées. Nous fermons le [ date ] et serons de retour pour vous accueillir le [ date de réouverture ].",
      ]),
      spacer(8),
      paragraph("Pendant notre absence, vous pouvez nous contacter par email — nous vous répondrons dès notre retour."),
      spacer(8),
      paragraph("Merci pour votre fidélité et votre confiance tout au long de l'année. On revient avec plein de nouveautés !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar(
        ["Bonnes vacances de la part de toute l'équipe ", { var: "shopName" }, " !"],
        { textAlign: "center" }
      ),
      spacer(16),
    ], { bgColor: "#F5F3FF", paddingTop: 8, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const rappelReouverture: GlobalTemplate = {
  id:        "global-rappel-reouverture",
  name:      "Rappel réouverture (J-3)",
  category:  "actualite",
  subject:   "On rouvre dans 3 jours — les nouveautés vous attendent",
  preheader: "[ Date ] · On a hâte de vous retrouver — voici ce qui vous attend",
  content_json: doc([
    section([
      spacer(24),
      badge("BIENTÔT DE RETOUR", "#D97706"),
      spacer(8),
      headingBreak("Dans [ 3 jours ],", "vos portes rouvrent !"),
      spacer(8),
      paragraphCenter("On a hâte de vous retrouver."),
      spacer(24),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Aperçu des nouveautés", 8),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " rouvre ses portes [ dans X jours ] — le [ date d'ouverture ] ! Après ces vacances, on vous revient avec plein de bonnes choses.",
      ]),
      spacer(12),
      boldLine("Ce qui vous attend :"),
      spacer(4),
      paragraph("· [ Nouveauté 1 — nouvelle collection, produit phare... ]"),
      spacer(2),
      paragraph("· [ Nouveauté 2 — service, animation... ]"),
      spacer(2),
      paragraph("· [ Surprise à découvrir en boutique ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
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

// ─── Promotion ────────────────────────────────────────────────────────────────

/**
 * Offre spéciale refactorisée — urgence, offre bien visible, date limite structurée
 */
const promoFlash: GlobalTemplate = {
  id:        "global-promo-flash",
  name:      "Promotion / Offre spéciale",
  category:  "promo",
  subject:   "[ −X% ou offre ] · Valable jusqu'au [ date ] uniquement",
  preheader: "Votre avantage exclusif clients fidèles — à saisir avant qu'il expire",
  content_json: doc([
    section([
      spacer(16),
      badge("OFFRE EXCLUSIVE · DURÉE LIMITÉE", "#C9A96E"),
      spacer(8),
      headingColoredBreak("[ Votre offre ]", "valable jusqu'au [ date ].", "#FFFFFF"),
      spacer(16),
    ], { bgColor: "#1C1C1E", paddingTop: 24, paddingBottom: 24, paddingLeft: 32, paddingRight: 32 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "En tant que client(e) fidèle de ",
        { var: "shopName" },
        ", vous bénéficiez d'une offre exclusive — réservée à un nombre limité de clients et valable pour une durée limitée.",
      ]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(16),
      boldLine("L'offre du moment", "center"),
      spacer(8),
      heading("[ Décrivez votre offre ici ]", 2),
      spacer(8),
      paragraphColored(
        "Valable jusqu'au [ date ] · En boutique uniquement · Présentation de cet email obligatoire",
        "#92400E",
        "center"
      ),
      spacer(16),
    ], { bgColor: "#FEF3C7", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(24),
      buttonStyled("J'en profite avant [ date ]", "#", "#1C1C1E", "#FFFFFF"),
      spacer(8),
      paragraphColored(
        "Offre réservée aux clients fidèles · Dans la limite des stocks disponibles · Non cumulable",
        "#8E8E93",
        "center"
      ),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Style Fnac — code promo en vedette, urgence, hiérarchie sombre/clair
 */
const offreCodePromo: GlobalTemplate = {
  id:        "global-offre-code-promo",
  name:      "Code promo (style Fnac)",
  category:  "promo",
  subject:   "Votre réduction exclusive vous attend",
  preheader: "−20% sur votre prochaine visite · Code réservé à votre fidélité",
  content_json: doc([
    section([
      spacer(8),
      badge("OFFRE EXCLUSIVE · CLIENTS FIDÈLES", "#C9A96E"),
      spacer(8),
      headingColored("−20% sur votre prochaine visite", "#FFFFFF", 1),
      spacer(4),
      paragraphColored("Offre valable jusqu'au [ date ]", "#A1A1AA", "center"),
      spacer(16),
    ], { bgColor: "#1C1C1E", paddingTop: 32, paddingBottom: 32, paddingLeft: 32, paddingRight: 32 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "En remerciement de votre fidélité chez ",
        { var: "shopName" },
        ", nous avons une réduction exclusive pour vous — valable sur votre prochain passage.",
      ]),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 8 }),
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [{ type: "text", text: "VOTRE CODE", marks: [{ type: "textStyle", attrs: { color: "#8E8E93" } }] }],
      },
      spacer(8),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 2 },
        content: [{
          type: "text",
          text: "FIDELITE20",
          marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "#1C1C1E" } }],
        }],
      },
      spacer(16),
    ], { bgColor: "#F5F0E8", paddingTop: 0, paddingBottom: 0 }),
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
 * VIP Exclusif — style luxe, fond sombre, accents dorés
 */
const vipExclusif: GlobalTemplate = {
  id:        "global-vip-exclusif",
  name:      "VIP Exclusif (style Luxe)",
  category:  "promo",
  subject:   "Votre invitation privée",
  preheader: "Un accès exclusif réservé à vous — avant tout le monde",
  content_json: doc([
    section([
      spacer(32),
      badge("— RÉSERVÉ À NOS CLIENTS VIP —", "#C9A96E"),
      spacer(12),
      headingColoredBreak("Votre invitation", "privée.", "#FFFFFF"),
      spacer(8),
      paragraphColored("Un accès exclusif que nous vous réservons à vous.", "#A1A1AA", "center"),
      spacer(32),
    ], { bgColor: "#111111", paddingTop: 0, paddingBottom: 0, paddingLeft: 40, paddingRight: 40 }),
    section([{ type: "horizontalRule" }], { bgColor: "#1C1C1E", paddingTop: 0, paddingBottom: 0 }),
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

// ─── Cycle de vie fidélité ────────────────────────────────────────────────────

/**
 * Premier email du programme fidélité — fort taux d'ouverture, définit la relation
 * Variables : firstName, shopName
 */
const bienvenueFidelite: GlobalTemplate = {
  id:        "global-bienvenue-fidelite",
  name:      "Bienvenue programme fidélité",
  category:  "fidelite",
  subject:   "Bienvenue — votre programme fidélité est activé",
  preheader: "Vos avantages débutent dès maintenant · Cumulez, gagnez, profitez",
  content_json: doc([
    section([
      spacer(24),
      badge("PROGRAMME FIDÉLITÉ", "#16A34A"),
      spacer(8),
      headingBreak("Bienvenue —", "vous faites partie du club."),
      spacer(24),
    ], { bgColor: "#F0FDF4", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      imagePlaceholder("Ambiance boutique", 0),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Bienvenue dans le programme fidélité de ",
        { var: "shopName" },
        " ! À chaque passage en boutique, vous cumulez des points et débloquez des récompenses exclusives — réservées à nos clients les plus fidèles.",
      ]),
      spacer(20),
      boldLine("Comment ça marche :"),
      spacer(8),
      paragraph("1 ·  Visitez la boutique — chaque visite est enregistrée automatiquement"),
      spacer(4),
      paragraph("2 ·  Cumulez — vos points s'accumulent visite après visite"),
      spacer(4),
      paragraph("3 ·  Gagnez — débloquez des récompenses exclusives à chaque palier"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(16),
      boldLine("Votre avantage de bienvenue", "center"),
      spacer(8),
      heading("[ Complétez avec votre offre de bienvenue ]", 2),
      spacer(4),
      paragraphColored("À présenter lors de votre prochaine visite en boutique", "#6B7280", "center"),
      spacer(16),
    ], { bgColor: "#DCFCE7", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(24),
      buttonStyled("Découvrir mes avantages", "#", "#16A34A", "#FFFFFF"),
      spacer(8),
      paragraphColored("Votre programme est actif · Aucune carte physique nécessaire", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Anniversaire client — email à le plus fort taux de conversion du CRM loyalty
 * Variables : firstName, shopName, reward
 */
const anniversaireClient: GlobalTemplate = {
  id:        "global-anniversaire-client",
  name:      "Anniversaire client",
  category:  "fidelite",
  subject:   "Joyeux anniversaire — votre cadeau vous attend en boutique",
  preheader: "Un cadeau rien que pour vous · Valable ce mois-ci en boutique",
  content_json: doc([
    section([
      spacer(32),
      badge("JOYEUX ANNIVERSAIRE", "#D97706"),
      spacer(8),
      headingBreak("C'est votre fête —", "on a pensé à vous."),
      spacer(8),
      paragraphWithVar(
        [{ var: "firstName" }, ", toute l'équipe vous souhaite une très belle journée !"],
        { textAlign: "center" }
      ),
      spacer(32),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      boldLine("Votre cadeau anniversaire", "center"),
      spacer(8),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 2 },
        content: [{
          type: "variable",
          attrs: { id: "reward", fallback: "[ Votre récompense anniversaire ]", required: false },
        }],
      },
      spacer(4),
      paragraphColored(
        "À réclamer ce mois-ci · Sur présentation de cet email en boutique",
        "#92400E",
        "center"
      ),
      spacer(16),
    ], { bgColor: "#FEF3C7", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([
        "Ce cadeau est notre façon de vous remercier pour votre fidélité chez ",
        { var: "shopName" },
        ". Il vous suffit de présenter cet email en caisse lors de votre prochaine visite.",
      ]),
      spacer(8),
      paragraphColored(
        "Conditions : valable jusqu'à la fin du mois · Non cumulable · Un seul usage par personne",
        "#8E8E93"
      ),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je viens chercher mon cadeau", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Email post-visite — envoyé après chaque passage en boutique
 * Récap fidélité, points cumulés, prochaine récompense
 * Variables : firstName, shopName, visitCount, points, reward
 */
const merciVisite: GlobalTemplate = {
  id:        "global-merci-visite",
  name:      "Merci de votre visite",
  category:  "transactionnel",
  subject:   "Merci pour votre passage — votre fidélité est enregistrée",
  preheader: "Vos points sont à jour · Continuez, la prochaine récompense approche",
  content_json: doc([
    section([
      spacer(24),
      badge("VISITE ENREGISTRÉE ✓", "#16A34A"),
      spacer(8),
      headingBreak("Merci pour votre passage —", "à très bientôt !"),
      spacer(8),
      paragraphWithVar(
        ["Votre fidélité chez ", { var: "shopName" }, " est bien enregistrée, ", { var: "firstName" }, "."],
        { textAlign: "center" }
      ),
      spacer(24),
    ], { bgColor: "#F0FDF4", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    columns2(
      [
        section([
          spacer(12),
          {
            type: "heading",
            attrs: { textAlign: "center", level: 2 },
            content: [{ type: "variable", attrs: { id: "visitCount", fallback: "?", required: false } }],
          },
          paragraphColored("visites enregistrées", "#15803D", "center"),
          spacer(12),
        ], { bgColor: "#DCFCE7", paddingTop: 0, paddingBottom: 0 }),
      ],
      [
        section([
          spacer(12),
          {
            type: "heading",
            attrs: { textAlign: "center", level: 2 },
            content: [{ type: "variable", attrs: { id: "points", fallback: "?", required: false } }],
          },
          paragraphColored("points cumulés", "#15803D", "center"),
          spacer(12),
        ], { bgColor: "#BBF7D0", paddingTop: 0, paddingBottom: 0 }),
      ],
      8
    ),
    section([
      spacer(16),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "Prochaine récompense : " },
          { type: "variable", attrs: { id: "reward", fallback: "[ Bientôt disponible ]", required: false } },
        ],
      },
      spacer(16),
    ], { bgColor: "#F0FDF4", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([
        "Chaque passage chez ",
        { var: "shopName" },
        " rapproche d'une nouvelle récompense. On sera ravis de vous revoir très prochainement !",
      ]),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Voir mes avantages fidélité", "#", "#16A34A", "#FFFFFF"),
      spacer(8),
      paragraphColored("Votre programme fidélité est à jour", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Récompense fidélité — Sephora / Starbucks Rewards
 * Variables : firstName, shopName, reward, visitCount, points
 */
const recompenseFidelite: GlobalTemplate = {
  id:        "global-recompense-fidelite",
  name:      "Récompense fidélité",
  category:  "fidelite",
  subject:   "Votre récompense est disponible",
  preheader: "Vous l'avez mérité — venez la récupérer en boutique",
  content_json: doc([
    section([
      spacer(24),
      badge("PROGRAMME FIDÉLITÉ", "#D97706"),
      spacer(8),
      headingBreak("Votre récompense", "est disponible !"),
      spacer(8),
      paragraphWithVar(
        [{ var: "firstName" }, ", vous avez atteint le seuil qui débloque une récompense."],
        { textAlign: "center" }
      ),
      spacer(24),
    ], { bgColor: "#FFFBEB", paddingLeft: 32, paddingRight: 32, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      boldLine("Ce que vous avez gagné", "center"),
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
    section([
      spacer(24),
      paragraphWithVar([
        "Venez récupérer votre récompense en boutique chez ",
        { var: "shopName" },
        " !",
      ]),
      spacer(16),
      buttonStyled("Je viens la récupérer", "#", "#D97706", "#FFFFFF"),
      spacer(8),
      paragraphCenter("Présentez cet email en caisse · Valable 30 jours"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Réengagement — Airbnb / Spotify
 * Variables : firstName, shopName
 */
const reengagement: GlobalTemplate = {
  id:        "global-reengagement",
  name:      "Réengagement (\"Vous nous manquez\")",
  category:  "promo",
  subject:   "On pense à vous",
  preheader: "Votre surprise vous attend — une offre réservée à votre retour",
  content_json: doc([
    section([
      spacer(32),
      headingBreak("Cela fait un moment", "qu'on ne vous a pas vu."),
      spacer(8),
      paragraphWithVar(
        ["Vous nous manquez, ", { var: "firstName" }, "."],
        { textAlign: "center" }
      ),
      spacer(32),
    ], { bgColor: "#FFF9F0", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " a pensé à vous — et pour vous faire revenir, nous avons une petite surprise.",
      ]),
      spacer(8),
      paragraph("[ Décrivez votre avantage de réengagement : remise, cadeau, offre de bienvenue retour... ]"),
      spacer(8),
      paragraphColored("Offre valable pour votre prochain passage uniquement.", "#8E8E93"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(16),
      buttonStyled("Je reviens vous voir", "#", "#FF9500", "#FFFFFF"),
      spacer(24),
    ], { bgColor: "#FFFFFF", paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Premium / Branding ───────────────────────────────────────────────────────

/**
 * Style Apple — minimaliste, épuré, un seul message fort
 */
const minimaliste: GlobalTemplate = {
  id:        "global-minimaliste",
  name:      "Minimaliste (style Apple)",
  category:  "actualite",
  subject:   "[ Votre sujet ]",
  preheader: "[ Une phrase. Directe. Qui donne envie. ]",
  content_json: doc([
    section([
      imagePlaceholder("Image principale", 0),
    ], { bgColor: "#F5F5F7", paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 }),
    section([
      spacer(40),
      headingBreak("Un message fort.", "Une seule idée."),
      spacer(16),
      paragraphCenter("La phrase qui donne envie — courte, directe, mémorable."),
      spacer(32),
      button("Découvrir", "#"),
      spacer(40),
    ], { bgColor: "#FFFFFF", paddingLeft: 48, paddingRight: 48, paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F5F5F7", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Style éditorial — Zara / Sézane
 */
const editorial: GlobalTemplate = {
  id:        "global-editorial",
  name:      "Éditorial (style Zara)",
  category:  "saisonnier",
  subject:   "[ La nouvelle collection ]",
  preheader: "Disponible maintenant en boutique — avant tout le monde",
  content_json: doc([
    section([
      imagePlaceholder("Visuel éditorial", 0),
    ], { bgColor: "#1C1C1E", paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 }),
    section([
      spacer(8),
      paragraphColored("— NOUVELLE SAISON —", "#1C1C1E", "center"),
      spacer(8),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    section([
      spacer(48),
      {
        type: "heading",
        attrs: { textAlign: "center", level: 1 },
        content: [
          { type: "text", text: "LA NOUVELLE", marks: [{ type: "textStyle", attrs: { color: "#1C1C1E" } }] },
          { type: "hardBreak" },
          { type: "text", text: "COLLECTION", marks: [{ type: "textStyle", attrs: { color: "#1C1C1E" } }] },
        ],
      },
      spacer(20),
      paragraphCenter("Disponible maintenant en boutique."),
      spacer(32),
      buttonOutline("Voir la collection", "#"),
      spacer(48),
    ], { bgColor: "#FFFFFF", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(4),
      paragraphColored("© Tous droits réservés", "#FFFFFF", "center"),
      spacer(4),
    ], { bgColor: "#1C1C1E", paddingTop: 12, paddingBottom: 12 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

/**
 * Lancement produit avec 2 colonnes — style Apple Store / Sephora
 * Bug corrigé : columns2(left, right) avec les contenus correctement séparés
 */
const lancementProduit: GlobalTemplate = {
  id:        "global-lancement-produit",
  name:      "Lancement produit (2 colonnes)",
  category:  "actualite",
  subject:   "Découvrez notre nouveauté en exclusivité",
  preheader: "En avant-première pour vous — disponible dès maintenant",
  content_json: doc([
    section([
      spacer(8),
      badge("NOUVEAUTÉ", "#5865F2"),
      spacer(4),
      headingBreak("En avant-première", "pour vous."),
      spacer(8),
      paragraphWithVar(
        ["Disponible dès maintenant chez ", { var: "shopName" }, "."],
        { textAlign: "center" }
      ),
      spacer(16),
    ], { bgColor: "#F8F8FF", paddingTop: 32, paddingBottom: 24, paddingLeft: 32, paddingRight: 32 }),
    section([
      imagePlaceholder("Photo du produit", 8),
    ], { bgColor: "#FFFFFF", paddingTop: 16, paddingBottom: 0 }),
    columns2(
      [
        section([
          headingLeft("Pourquoi vous allez l'adorer", 3),
          spacer(8),
          paragraph("· [ Argument 1 — qualité, bénéfice, sensation ]"),
          spacer(4),
          paragraph("· [ Argument 2 — ce qui le rend unique ]"),
          spacer(4),
          paragraph("· [ Argument 3 — l'expérience qu'il procure ]"),
        ], { paddingLeft: 16, paddingRight: 8 }),
      ],
      [
        section([
          headingLeft("Ce que vous obtenez", 3),
          spacer(8),
          paragraph("· [ Résultat 1 ]"),
          spacer(4),
          paragraph("· [ Résultat 2 ]"),
          spacer(4),
          paragraph("· [ Prix · Disponibilité ]"),
        ], { paddingLeft: 8, paddingRight: 16 }),
      ],
      24
    ),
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
 * Invitation événement — Starbucks / Nike
 */
const invitationEvenement: GlobalTemplate = {
  id:        "global-invitation-evenement",
  name:      "Invitation événement",
  category:  "actualite",
  subject:   "Vous êtes invité(e) — places limitées",
  preheader: "[ Nom de l'événement ] · [ Date ] · Réservation obligatoire",
  content_json: doc([
    section([
      spacer(16),
      badge("VOUS ÊTES INVITÉ(E)", "#FFFFFF"),
      spacer(8),
      headingColored("[ Nom de l'événement ]", "#FFFFFF", 1),
      spacer(16),
    ], { bgColor: "#5865F2", paddingTop: 24, paddingBottom: 24, paddingLeft: 32, paddingRight: 32 }),
    section([
      spacer(16),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(12),
      paragraphWithVar([{ var: "shopName" }, " organise un événement et nous avons pensé à vous."]),
      spacer(20),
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

// ─── Export ───────────────────────────────────────────────────────────────────

export const GLOBAL_TEMPLATES: GlobalTemplate[] = [
  // Saisonnier
  feteMeres,
  fetePeres,
  noel,
  finAnneeMaitresse,
  // Actualité boutique
  nouveauProduit,
  ouvertureExceptionnelle,
  reouvertureVacances,
  ouvertDimancheEvenement,
  jourDePont,
  fermetureVacances,
  rappelReouverture,
  // Promotion
  promoFlash,
  offreCodePromo,
  vipExclusif,
  // Cycle de vie fidélité
  bienvenueFidelite,
  anniversaireClient,
  merciVisite,
  recompenseFidelite,
  reengagement,
  // Premium / Branding
  minimaliste,
  editorial,
  lancementProduit,
  invitationEvenement,
];
