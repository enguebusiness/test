import type { JSONContent } from "@tiptap/core";

export interface GlobalTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  preheader?: string;
  content_json: JSONContent;
}

// ─── Helpers — blocs natifs Maily ────────────────────────────────────────────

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

function badge(text: string, color: string): JSONContent {
  return {
    type: "paragraph",
    attrs: { textAlign: "center" },
    content: [{ type: "text", text, marks: [{ type: "textStyle", attrs: { color } }] }],
  };
}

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

// ─── Helpers — blocs premium ──────────────────────────────────────────────────

function editorialHero(opts: {
  overline?: string;
  headline: string;
  subline?: string;
  bgColor?: string;
  textColor?: string;
  align?: "left" | "center";
}): JSONContent {
  return {
    type: "editorialHero",
    attrs: {
      overline:  opts.overline  ?? "",
      headline:  opts.headline,
      subline:   opts.subline   ?? "",
      bgColor:   opts.bgColor   ?? "#0A0A0A",
      textColor: opts.textColor ?? "#FFFFFF",
      align:     opts.align     ?? "left",
    },
  };
}

function bigTypography(opts: {
  text: string;
  bgColor?: string;
  textColor?: string;
  fontSize?: number;
}): JSONContent {
  return {
    type: "bigTypography",
    attrs: {
      text:      opts.text,
      bgColor:   opts.bgColor   ?? "#1C1C1E",
      textColor: opts.textColor ?? "#FFFFFF",
      fontSize:  opts.fontSize  ?? 48,
    },
  };
}

function eventBanner(opts: {
  line1: string;
  line2: string;
  line3?: string;
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
}): JSONContent {
  return {
    type: "eventBanner",
    attrs: {
      line1:       opts.line1,
      line2:       opts.line2,
      line3:       opts.line3       ?? "",
      bgColor:     opts.bgColor     ?? "#1C1C1E",
      textColor:   opts.textColor   ?? "#FFFFFF",
      accentColor: opts.accentColor ?? "#FBBF24",
    },
  };
}

function imageOverlay(opts: {
  imageSrc?: string;
  title: string;
  subtitle?: string;
  overlayColor?: string;
  textColor?: string;
  align?: "left" | "center";
  buttonText?: string;
  buttonUrl?: string;
}): JSONContent {
  return {
    type: "imageOverlay",
    attrs: {
      imageSrc:     opts.imageSrc     ?? "",
      title:        opts.title,
      subtitle:     opts.subtitle     ?? "",
      overlayColor: opts.overlayColor ?? "rgba(0,0,0,0.45)",
      textColor:    opts.textColor    ?? "#FFFFFF",
      align:        opts.align        ?? "center",
      buttonText:   opts.buttonText   ?? "",
      buttonUrl:    opts.buttonUrl    ?? "#",
    },
  };
}

function loyaltyCard(opts: {
  tierName?: string;
  tierColor?: string;
  accentColor?: string;
  showProgress?: boolean;
  pointsNext?: number;
}): JSONContent {
  return {
    type: "loyaltyCard",
    attrs: {
      tierName:     opts.tierName     ?? "Membre",
      tierColor:    opts.tierColor    ?? "#1C1C1E",
      accentColor:  opts.accentColor  ?? "#5865F2",
      showProgress: opts.showProgress ?? true,
      pointsNext:   opts.pointsNext   ?? 50,
    },
  };
}

function ownerNote(opts: {
  message: string;
  ownerName?: string;
  ownerRole?: string;
  accentColor?: string;
  bgColor?: string;
}): JSONContent {
  return {
    type: "ownerNote",
    attrs: {
      message:    opts.message,
      ownerName:  opts.ownerName  ?? "[ Votre prénom ]",
      ownerRole:  opts.ownerRole  ?? "Votre gérante",
      accentColor: opts.accentColor ?? "#5865F2",
      bgColor:    opts.bgColor    ?? "#F9F9FB",
    },
  };
}

function rewardUnlocked(opts: {
  icon?: string;
  headline: string;
  subline?: string;
  bgColor?: string;
  accentColor?: string;
  buttonText?: string;
  buttonUrl?: string;
}): JSONContent {
  return {
    type: "rewardUnlocked",
    attrs: {
      icon:        opts.icon        ?? "🎁",
      headline:    opts.headline,
      subline:     opts.subline     ?? "À présenter en caisse chez {shopName}",
      bgColor:     opts.bgColor     ?? "#FFFBEB",
      accentColor: opts.accentColor ?? "#D97706",
      buttonText:  opts.buttonText  ?? "Je viens chercher ma récompense",
      buttonUrl:   opts.buttonUrl   ?? "#",
    },
  };
}

function exclusiveInvite(opts: {
  eventTitle: string;
  eventDescription?: string;
  eventDate?: string;
  eventTime?: string;
  location?: string;
  bgColor?: string;
  accentColor?: string;
  textColor?: string;
  buttonUrl?: string;
}): JSONContent {
  return {
    type: "exclusiveInvite",
    attrs: {
      eventTitle:        opts.eventTitle,
      eventDescription:  opts.eventDescription ?? "",
      eventDate:         opts.eventDate         ?? "[ Date ]",
      eventTime:         opts.eventTime         ?? "[ Heure ]",
      location:          opts.location          ?? "{storeAddress}",
      bgColor:           opts.bgColor           ?? "#FFFFFF",
      accentColor:       opts.accentColor       ?? "#5865F2",
      textColor:         opts.textColor         ?? "#1C1C1E",
      buttonUrl:         opts.buttonUrl         ?? "#",
    },
  };
}

function milestoneTrail(opts: {
  steps: { label: string; done: boolean }[];
  accentColor?: string;
  bgColor?: string;
}): JSONContent {
  return {
    type: "milestoneTrail",
    attrs: {
      steps:       JSON.stringify(opts.steps),
      accentColor: opts.accentColor ?? "#5865F2",
      bgColor:     opts.bgColor     ?? "#FFFFFF",
    },
  };
}

// ─── Saisonnier ───────────────────────────────────────────────────────────────

const feteMeres: GlobalTemplate = {
  id:        "global-fete-meres",
  name:      "Fête des Mères",
  category:  "saisonnier",
  subject:   "C'est bientôt la fête des Mères, on a des idées pour vous",
  preheader: "Des cadeaux pensés pour elle, disponibles en boutique dès maintenant",
  content_json: doc([
    editorialHero({
      overline:  "FÊTE DES MÈRES",
      headline:  "Un cadeau qui dit\nje t'aime.",
      subline:   "Pour toutes les mamans qui méritent ce qu'il y a de mieux.",
      bgColor:   "#BE185D",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    imageOverlay({
      title:        "Idées cadeaux en boutique",
      subtitle:     "Coffrets, bijoux, accessoires... on vous aide à choisir.",
      overlayColor: "rgba(190,24,93,0.55)",
      buttonText:   "Trouver le cadeau parfait",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("Les mamans méritent ce qu'il y a de mieux, et on est là pour vous aider à trouver l'attention parfaite."),
      spacer(12),
      boldLine("Nos idées en boutique :"),
      spacer(4),
      paragraph("· Coffrets soins et beauté"),
      spacer(2),
      paragraph("· Accessoires et bijoux"),
      spacer(2),
      paragraph("· [ Votre sélection personnalisée ]"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    ownerNote({
      message:    "Pour la fête des Mères, je prends le temps de vous conseiller personnellement. Passez à la boutique, on trouvera ensemble.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#BE185D",
    }),
    section([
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
  preheader: "Des cadeaux qu'il ne s'attendait pas à recevoir, disponibles en boutique",
  content_json: doc([
    editorialHero({
      overline:  "FÊTE DES PÈRES",
      headline:  "Un cadeau à la hauteur\nde son rôle.",
      subline:   "Pour tous les papas qui méritent d'être gâtés.",
      bgColor:   "#1D4ED8",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    imageOverlay({
      title:        "[ Votre sélection pour lui ]",
      subtitle:     "Choisie avec soin, disponible en boutique.",
      overlayColor: "rgba(29,78,216,0.5)",
      buttonText:   "Voir nos idées cadeaux",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("La fête des Pères approche. L'occasion de montrer à papa combien on y tient, avec un cadeau qui lui ressemble vraiment."),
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
  subject:   "Joyeuses fêtes, notre sélection cadeaux est prête pour vous",
  preheader: "Découvrez nos idées en boutique avant les fêtes",
  content_json: doc([
    bigTypography({
      text:      "Joyeuses\nfêtes.",
      bgColor:   "#0A0A0A",
      textColor: "#FFFFFF",
      fontSize:  56,
    }),
    imageOverlay({
      title:        "Notre sélection de Noël",
      subtitle:     "Disponible maintenant en boutique.",
      overlayColor: "rgba(185,28,28,0.5)",
      buttonText:   "Voir notre sélection",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Les fêtes de fin d'année sont là, et avec elles l'envie de faire plaisir à ceux qu'on aime. Chez ",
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
    ownerNote({
      message:    "Toute l'équipe se réjouit de vous accueillir en boutique pour les fêtes. Venez, on vous réserve le meilleur accueil.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#B91C1C",
    }),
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
    editorialHero({
      overline:  "FIN D'ANNÉE SCOLAIRE",
      headline:  "Un cadeau qui dit\nmerci du fond du cœur.",
      subline:   "Pour la maîtresse, le maître, l'ATSEM… ils le méritent !",
      bgColor:   "#064E3B",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La fin d'année approche, et avec elle l'occasion de remercier celles et ceux qui ont accompagné vos enfants toute l'année. Chez ",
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
    ], { paddingTop: 24, paddingBottom: 0 }),
    ownerNote({
      message:    "Chaque cadeau est emballé avec soin. Passez me voir en boutique, on trouvera quelque chose qui fera vraiment plaisir.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#059669",
    }),
    section([
      spacer(8),
      paragraphColored("En boutique jusqu'au [ date ] · Dernières semaines scolaires", "#8E8E93", "center"),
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
  preheader: "Découvrez-la avant tout le monde, disponible dès maintenant en boutique",
  content_json: doc([
    bigTypography({
      text:      "NOUVEAUTÉ.",
      bgColor:   "#7C3AED",
      textColor: "#FFFFFF",
      fontSize:  52,
    }),
    imageOverlay({
      title:        "[ Nom du produit ]",
      subtitle:     "[ Une phrase qui capture l'essence du produit. ]",
      overlayColor: "rgba(124,58,237,0.45)",
      buttonText:   "Je veux le voir en boutique",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Chez ",
        { var: "shopName" },
        ", nous avons le plaisir de vous présenter notre toute dernière nouveauté, disponible dès maintenant.",
      ]),
      spacer(16),
      headingLeft("[ Nom du produit ]", 3),
      spacer(4),
      paragraph("[ Une phrase qui capture l'essence du produit. Ce qui le rend unique et pourquoi vous allez l'aimer. ]"),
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
      paragraphColored("Disponible chez [ votre boutique ] · Quantités limitées", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertureExceptionnelle: GlobalTemplate = {
  id:        "global-ouverture-exceptionnelle",
  name:      "Ouverture exceptionnelle",
  category:  "actualite",
  subject:   "On ouvre exceptionnellement, on vous attend !",
  preheader: "[ Date ] · [ Horaires ] · C'est l'occasion parfaite de passer nous voir",
  content_json: doc([
    eventBanner({
      line1:       "[ JOUR ET DATE ]",
      line2:       "OUVERTURE EXCEPTIONNELLE",
      line3:       "[ OUVERTURE ] À [ FERMETURE ]",
      bgColor:     "#064E3B",
      accentColor: "#6EE7B7",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        { var: "shopName" },
        " ouvre exceptionnellement ses portes. C'est l'occasion parfaite pour venir découvrir nos nouveautés et profiter d'un accueil personnalisé.",
      ]),
      spacer(8),
      paragraph("[ Ce que vous préparez pour cette ouverture : animations, offres, nouveautés… ]"),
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
  subject:   "On est de retour, et on a des nouveautés pour vous",
  preheader: "Réouverture le [ date ] · Venez découvrir ce qui vous attend",
  content_json: doc([
    editorialHero({
      overline:  "ON EST DE RETOUR",
      headline:  "Les vacances sont terminées.\nLes nouveautés arrivent.",
      subline:   "Réouverture le [ date ]",
      bgColor:   "#92400E",
      textColor: "#FFFFFF",
      align:     "left",
    }),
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
      paragraph("· [ Nouveauté 1 : collection, produit, service ]"),
      spacer(2),
      paragraph("· [ Nouveauté 2 ]"),
      spacer(2),
      paragraph("· [ Offre de réouverture pour nos clients fidèles ]"),
      spacer(12),
      paragraphWithVar(["Horaires : ", { var: "storeHours" }]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    ownerNote({
      message:    "Je reviens avec plein d'envies et de nouveautés pour vous. Au plaisir de vous retrouver très vite !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
    }),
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
    eventBanner({
      line1:       "DIMANCHE [ DATE ]",
      line2:       "[ NOM DE L'ÉVÉNEMENT ]",
      line3:       "[ OUVERTURE ] À [ FERMETURE ]",
      bgColor:     "#7C2D12",
      accentColor: "#FED7AA",
    }),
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
      paragraph("On vous attend en famille, entre amis. Ce sera une belle journée !"),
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
  preheader: "On vous accueille dans nos horaires habituels, profitez du pont",
  content_json: doc([
    bigTypography({
      text:      "ON EST\nOUVERT.",
      bgColor:   "#1E3A5F",
      textColor: "#FFFFFF",
      fontSize:  52,
    }),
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
        " est ouvert pendant le pont ? La réponse est oui, on vous accueille dans nos horaires habituels.",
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
  subject:   "Congés d'été, on ferme bientôt",
  preheader: "Fermeture le [ date ] · Réouverture le [ date ] · On pense à vous",
  content_json: doc([
    editorialHero({
      overline:  "CONGÉS D'ÉTÉ",
      headline:  "On part en vacances.\nÀ très bientôt !",
      subline:   "Fermeture le [ date ] · Réouverture le [ date ]",
      bgColor:   "#4C1D95",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    ownerNote({
      message:    "On part se ressourcer et on reviendra avec plein de nouveautés pour vous. Merci pour votre fidélité tout au long de l'année.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#7C3AED",
    }),
    section([
      spacer(8),
      paragraphWithVar([
        "Toute l'équipe de ",
        { var: "shopName" },
        " prend des vacances bien méritées. Nous fermons le [ date ] et serons de retour pour vous accueillir le [ date de réouverture ].",
      ]),
      spacer(8),
      paragraph("Pendant notre absence, vous pouvez nous contacter par email. Nous vous répondrons dès notre retour."),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const rappelReouverture: GlobalTemplate = {
  id:        "global-rappel-reouverture",
  name:      "Rappel réouverture (J-3)",
  category:  "actualite",
  subject:   "On rouvre dans 3 jours, les nouveautés vous attendent",
  preheader: "[ Date ] · On a hâte de vous retrouver, voici ce qui vous attend",
  content_json: doc([
    bigTypography({
      text:      "DANS [ 3 JOURS ]\non rouvre.",
      bgColor:   "#92400E",
      textColor: "#FDE68A",
      fontSize:  44,
    }),
    milestoneTrail({
      steps: [
        { label: "Fermeture pour vacances", done: true },
        { label: "Préparation des nouveautés", done: true },
        { label: "Réouverture le [ date ]", done: false },
        { label: "Vous accueillir !", done: false },
      ],
      accentColor: "#D97706",
      bgColor:     "#FFFBEB",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " rouvre ses portes le [ date d'ouverture ] ! Après ces vacances, on vous revient avec plein de bonnes choses.",
      ]),
      spacer(12),
      boldLine("Ce qui vous attend :"),
      spacer(4),
      paragraph("· [ Nouveauté 1 : nouvelle collection, produit phare… ]"),
      spacer(2),
      paragraph("· [ Nouveauté 2 : service, animation… ]"),
      spacer(2),
      paragraph("· [ Surprise à découvrir en boutique ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je marque la date !", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Promotion ────────────────────────────────────────────────────────────────

const promoFlash: GlobalTemplate = {
  id:        "global-promo-flash",
  name:      "Promotion / Offre spéciale",
  category:  "promo",
  subject:   "[ Votre offre ] · Valable jusqu'au [ date ] uniquement",
  preheader: "Votre avantage exclusif clients fidèles, à saisir avant qu'il expire",
  content_json: doc([
    bigTypography({
      text:      "[ VOTRE OFFRE ]\nJUSQU'AU [ DATE ].",
      bgColor:   "#1C1C1E",
      textColor: "#C9A96E",
      fontSize:  40,
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "En tant que client(e) fidèle de ",
        { var: "shopName" },
        ", vous bénéficiez d'une offre exclusive, réservée à un nombre limité de clients et valable pour une durée limitée.",
      ]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    rewardUnlocked({
      icon:        "🎁",
      headline:    "[ Décrivez votre offre ici ]",
      subline:     "Valable jusqu'au [ date ] · En boutique uniquement · Présentez cet email",
      bgColor:     "#FEF3C7",
      accentColor: "#92400E",
      buttonText:  "J'en profite avant [ date ]",
    }),
    section([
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

const offreCodePromo: GlobalTemplate = {
  id:        "global-offre-code-promo",
  name:      "Code promo (style Fnac)",
  category:  "promo",
  subject:   "Votre réduction exclusive vous attend",
  preheader: "20 % sur votre prochaine visite · Code réservé à votre fidélité",
  content_json: doc([
    editorialHero({
      overline:  "OFFRE EXCLUSIVE · CLIENTS FIDÈLES",
      headline:  "20 % sur votre\nprochaine visite.",
      subline:   "Offre valable jusqu'au [ date ]",
      bgColor:   "#1C1C1E",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "En remerciement de votre fidélité chez ",
        { var: "shopName" },
        ", nous avons une réduction exclusive pour vous, valable sur votre prochain passage.",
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

const vipExclusif: GlobalTemplate = {
  id:        "global-vip-exclusif",
  name:      "VIP Exclusif (style Luxe)",
  category:  "promo",
  subject:   "Votre invitation privée",
  preheader: "Un accès exclusif réservé à vous, avant tout le monde",
  content_json: doc([
    exclusiveInvite({
      eventTitle:       "Vente privée VIP",
      eventDescription: "Un accès exclusif réservé à nos clients les plus fidèles, avant l'ouverture au grand public.",
      eventDate:        "[ Date ]",
      eventTime:        "[ Heure ]",
      location:         "{storeAddress}",
      bgColor:          "#111111",
      accentColor:      "#C9A96E",
      textColor:        "#FFFFFF",
    }),
    section([
      spacer(24),
      paragraphColoredParts([{ var: "firstName" }, ","], "#FFFFFF"),
      spacer(12),
      paragraphColored(
        "Vous faites partie de nos clients les plus précieux. C'est pourquoi nous vous adressons en avant-première cette invitation, avant tout le monde.",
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

const bienvenueFidelite: GlobalTemplate = {
  id:        "global-bienvenue-fidelite",
  name:      "Bienvenue programme fidélité",
  category:  "fidelite",
  subject:   "Bienvenue, votre programme fidélité est activé",
  preheader: "Vos avantages débutent dès maintenant · Cumulez, gagnez, profitez",
  content_json: doc([
    editorialHero({
      overline:  "PROGRAMME FIDÉLITÉ",
      headline:  "Bienvenue.\nVous faites partie du club.",
      subline:   "Chaque visite compte. Chaque point vous rapproche.",
      bgColor:   "#0A3D2B",
      textColor: "#FFFFFF",
      align:     "left",
    }),
    milestoneTrail({
      steps: [
        { label: "Inscription au programme", done: true },
        { label: "1ère récompense débloquée", done: false },
        { label: "Statut fidèle atteint", done: false },
        { label: "Avantages VIP", done: false },
      ],
      accentColor: "#16A34A",
      bgColor:     "#F0FDF4",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Bienvenue dans le programme fidélité de ",
        { var: "shopName" },
        " ! À chaque passage en boutique, vous cumulez des points et débloquez des récompenses exclusives, réservées à nos clients les plus fidèles.",
      ]),
      spacer(20),
      boldLine("Comment ça marche :"),
      spacer(8),
      paragraph("1 ·  Visitez la boutique, chaque visite est enregistrée automatiquement"),
      spacer(4),
      paragraph("2 ·  Cumulez, vos points s'accumulent visite après visite"),
      spacer(4),
      paragraph("3 ·  Gagnez, débloquez des récompenses exclusives à chaque palier"),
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

const anniversaireClient: GlobalTemplate = {
  id:        "global-anniversaire-client",
  name:      "Anniversaire client",
  category:  "fidelite",
  subject:   "Joyeux anniversaire, votre cadeau vous attend en boutique",
  preheader: "Un cadeau rien que pour vous · Valable ce mois-ci en boutique",
  content_json: doc([
    bigTypography({
      text:      "Joyeux\nanniversaire.",
      bgColor:   "#92400E",
      textColor: "#FDE68A",
      fontSize:  48,
    }),
    rewardUnlocked({
      icon:        "🎂",
      headline:    "{reward}",
      subline:     "À réclamer ce mois-ci · Sur présentation de cet email en boutique",
      bgColor:     "#FFFBEB",
      accentColor: "#D97706",
      buttonText:  "Je viens chercher mon cadeau",
    }),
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
    ownerNote({
      message:    "En ce jour particulier, toute l'équipe vous souhaite une très belle journée. Votre cadeau vous attend, venez en profiter !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
    }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const merciVisite: GlobalTemplate = {
  id:        "global-merci-visite",
  name:      "Merci de votre visite",
  category:  "transactionnel",
  subject:   "Merci pour votre passage, votre fidélité est enregistrée",
  preheader: "Vos points sont à jour · Continuez, la prochaine récompense approche",
  content_json: doc([
    bigTypography({
      text:      "Merci\npour votre visite.",
      bgColor:   "#064E3B",
      textColor: "#6EE7B7",
      fontSize:  44,
    }),
    loyaltyCard({
      tierName:    "Membre fidèle",
      tierColor:   "#064E3B",
      accentColor: "#16A34A",
      showProgress: true,
      pointsNext:  50,
    }),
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

const recompenseFidelite: GlobalTemplate = {
  id:        "global-recompense-fidelite",
  name:      "Récompense fidélité",
  category:  "fidelite",
  subject:   "Votre récompense est disponible",
  preheader: "Vous l'avez mérité, venez la récupérer en boutique",
  content_json: doc([
    rewardUnlocked({
      icon:        "🏆",
      headline:    "{reward}",
      subline:     "{visitCount} passages · {points} points cumulés · À présenter en caisse chez {shopName}",
      bgColor:     "#FFFBEB",
      accentColor: "#D97706",
      buttonText:  "Je viens la récupérer",
    }),
    loyaltyCard({
      tierName:    "Membre fidèle",
      tierColor:   "#78350F",
      accentColor: "#FCD34D",
      showProgress: true,
      pointsNext:  100,
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Venez récupérer votre récompense en boutique chez ",
        { var: "shopName" },
        " !",
      ]),
      spacer(8),
      paragraphCenter("Présentez cet email en caisse · Valable 30 jours"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const reengagement: GlobalTemplate = {
  id:        "global-reengagement",
  name:      "Réengagement (\"Vous nous manquez\")",
  category:  "promo",
  subject:   "On pense à vous",
  preheader: "Votre surprise vous attend, une offre réservée à votre retour",
  content_json: doc([
    bigTypography({
      text:      "Vous nous\nmanquez.",
      bgColor:   "#1C1C1E",
      textColor: "#FFFFFF",
      fontSize:  52,
    }),
    ownerNote({
      message:    "Cela fait un moment qu'on ne vous a pas vu(e). Je pense à vous et j'ai quelque chose de spécial pour marquer votre retour.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#FF9500",
    }),
    section([
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " a pensé à vous, et pour vous faire revenir, nous avons une petite surprise.",
      ]),
      spacer(8),
      paragraph("[ Décrivez votre avantage de réengagement : remise, cadeau, offre de bienvenue retour… ]"),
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

// ─── Automations ──────────────────────────────────────────────────────────────

const offreExpireBientot: GlobalTemplate = {
  id:        "global-offre-expire",
  name:      "Offre expire bientôt",
  category:  "fidelite",
  subject:   "Plus que {days} jours pour profiter de votre offre",
  preheader: "Ne laissez pas votre avantage fidélité expirer inutilisé",
  content_json: doc([
    bigTypography({
      text:      "VOTRE OFFRE\nEXPIRE BIENTÔT.",
      bgColor:   "#7F1D1D",
      textColor: "#FCA5A5",
      fontSize:  40,
    }),
    rewardUnlocked({
      icon:        "⏳",
      headline:    "{reward}",
      subline:     "Disponible uniquement pour vous · Présentez cet email en caisse",
      bgColor:     "#FEE2E2",
      accentColor: "#DC2626",
      buttonText:  "J'en profite avant qu'il soit trop tard",
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Passez vite chez ",
        { var: "shopName" },
        " avant que votre offre ne disparaisse définitivement.",
      ]),
      spacer(8),
      paragraph("Nos équipes seront ravies de vous retrouver et de vous faire profiter de cet avantage."),
      spacer(8),
      paragraphColored("Aucun code à saisir · Il suffit de vous présenter en boutique", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const pointsBientotExpires: GlobalTemplate = {
  id:        "global-points-expire",
  name:      "Points bientôt expirés",
  category:  "fidelite",
  subject:   "{firstName}, vos {points} points expirent dans {days} jours",
  preheader: "Ne perdez pas vos points fidélité, une récompense vous attend",
  content_json: doc([
    bigTypography({
      text:      "{points} pts\nà utiliser vite.",
      bgColor:   "#2E1065",
      textColor: "#C4B5FD",
      fontSize:  44,
    }),
    loyaltyCard({
      tierName:    "Votre solde actuel",
      tierColor:   "#4C1D95",
      accentColor: "#7C3AED",
      showProgress: true,
      pointsNext:  100,
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Vous avez travaillé dur pour accumuler ces points chez ",
        { var: "shopName" },
        ". Échangez-les contre une récompense avant qu'ils n'expirent.",
      ]),
      spacer(8),
      paragraph("Présentez cet email à notre équipe en boutique, elle vous indiquera ce que vous pouvez obtenir avec votre solde."),
      spacer(20),
      buttonStyled("Je viens utiliser mes points", "#", "#7C3AED", "#FFFFFF"),
      spacer(8),
      paragraphColored("Valable en boutique uniquement · Présentez cet email en caisse", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const palierPresqueAtteint: GlobalTemplate = {
  id:        "global-palier-presque",
  name:      "Palier presque atteint",
  category:  "fidelite",
  subject:   "{firstName}, il vous manque {remaining} points pour votre prochaine récompense",
  preheader: "Vous y êtes presque, encore un petit effort",
  content_json: doc([
    editorialHero({
      overline:  "PROGRAMME FIDÉLITÉ",
      headline:  "Vous êtes si proche\nde votre récompense.",
      subline:   "Encore quelques visites et c'est dans votre poche.",
      bgColor:   "#052E16",
      textColor: "#FFFFFF",
      align:     "left",
    }),
    milestoneTrail({
      steps: [
        { label: "Programme rejoint", done: true },
        { label: "Points en cours ({points} pts)", done: true },
        { label: "Prochain palier : {reward}", done: false },
        { label: "Récompense débloquée !", done: false },
      ],
      accentColor: "#16A34A",
      bgColor:     "#F0FDF4",
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Il ne vous manque plus grand-chose pour débloquer votre récompense chez ",
        { var: "shopName" },
        ".",
      ]),
      spacer(8),
      paragraph("Chaque visite vous rapproche du palier. Passez nous voir, votre récompense vous attend au bout !"),
      spacer(20),
      buttonStyled("Je viens valider mon palier", "#", "#059669", "#FFFFFF"),
      spacer(8),
      paragraphColored("Les points sont crédités à chaque passage en boutique", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Premium / Branding ───────────────────────────────────────────────────────

const minimaliste: GlobalTemplate = {
  id:        "global-minimaliste",
  name:      "Minimaliste (style Apple)",
  category:  "actualite",
  subject:   "[ Votre sujet ]",
  preheader: "[ Une phrase. Directe. Qui donne envie. ]",
  content_json: doc([
    imageOverlay({
      title:        "[ Une phrase forte. ]",
      subtitle:     "[ La phrase qui donne envie. Courte et directe. ]",
      overlayColor: "rgba(0,0,0,0.4)",
      buttonText:   "Découvrir",
    }),
    section([
      spacer(40),
      headingBreak("Un message fort.", "Une seule idée."),
      spacer(16),
      paragraphCenter("La phrase qui donne envie, courte, directe, mémorable."),
      spacer(32),
      button("Découvrir", "#"),
      spacer(40),
    ], { bgColor: "#FFFFFF", paddingLeft: 48, paddingRight: 48, paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F5F5F7", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const editorial: GlobalTemplate = {
  id:        "global-editorial",
  name:      "Éditorial (style Zara)",
  category:  "saisonnier",
  subject:   "[ La nouvelle collection ]",
  preheader: "Disponible maintenant en boutique, avant tout le monde",
  content_json: doc([
    imageOverlay({
      title:        "LA NOUVELLE\nCOLLECTION",
      subtitle:     "Disponible maintenant en boutique.",
      overlayColor: "rgba(28,28,30,0.6)",
      align:        "center",
      buttonText:   "Voir la collection",
    }),
    editorialHero({
      overline:  "NOUVELLE SAISON",
      headline:  "Découvrez\nla nouvelle collection.",
      subline:   "Disponible en boutique maintenant.",
      bgColor:   "#1C1C1E",
      textColor: "#FFFFFF",
      align:     "left",
    }),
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
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const lancementProduit: GlobalTemplate = {
  id:        "global-lancement-produit",
  name:      "Lancement produit (2 colonnes)",
  category:  "actualite",
  subject:   "Découvrez notre nouveauté en exclusivité",
  preheader: "En avant-première pour vous, disponible dès maintenant",
  content_json: doc([
    imageOverlay({
      title:        "[ Nom du produit ]",
      subtitle:     "[ Une phrase qui le rend inoubliable. ]",
      overlayColor: "rgba(88,101,242,0.5)",
      buttonText:   "Je veux le voir",
    }),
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
    columns2(
      [
        section([
          headingLeft("Pourquoi vous allez l'adorer", 3),
          spacer(8),
          paragraph("· [ Argument 1 : qualité, bénéfice, sensation ]"),
          spacer(4),
          paragraph("· [ Argument 2 : ce qui le rend unique ]"),
          spacer(4),
          paragraph("· [ Argument 3 : l'expérience qu'il procure ]"),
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

const invitationEvenement: GlobalTemplate = {
  id:        "global-invitation-evenement",
  name:      "Invitation événement",
  category:  "actualite",
  subject:   "Vous êtes invité(e), places limitées",
  preheader: "[ Nom de l'événement ] · [ Date ] · Réservation obligatoire",
  content_json: doc([
    exclusiveInvite({
      eventTitle:       "[ Nom de l'événement ]",
      eventDescription: "[ Décrivez l'événement en quelques lignes : ambiance, programme, ce qui vous attend. ]",
      eventDate:        "[ Date ]",
      eventTime:        "[ Heure ]",
      location:         "{storeAddress}",
      bgColor:          "#FFFFFF",
      accentColor:      "#5865F2",
      textColor:        "#1C1C1E",
    }),
    section([
      spacer(16),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(12),
      paragraphWithVar([{ var: "shopName" }, " organise un événement et nous avons pensé à vous."]),
      spacer(20),
      paragraph("[ Décrivez l'événement en quelques lignes : ambiance, programme, ce qui vous attend. ]"),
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
  // Automations
  offreExpireBientot,
  pointsBientotExpires,
  palierPresqueAtteint,
  // Premium / Branding
  minimaliste,
  editorial,
  lancementProduit,
  invitationEvenement,
];
