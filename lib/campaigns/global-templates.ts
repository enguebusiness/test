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

function heading(text: string, level: 1 | 2 | 3 = 2): JSONContent {
  return {
    type: "heading",
    attrs: { textAlign: "center", level },
    content: [{ type: "text", text }],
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
      { type: "text", text: "Vous recevez cet email car vous êtes inscrite au programme de fidélité de " },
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
  ratio?: "landscape" | "square" | "portrait";
  bgFit?: "cover" | "contain";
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
      ratio:        opts.ratio        ?? "landscape",
      bgFit:        opts.bgFit        ?? "cover",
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
      message:     opts.message,
      ownerName:   opts.ownerName   ?? "[ Votre prénom ]",
      ownerRole:   opts.ownerRole   ?? "Votre gérante",
      accentColor: opts.accentColor ?? "#5865F2",
      bgColor:     opts.bgColor     ?? "#F9F9FB",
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
      bgColor:     opts.bgColor     ?? "#FFF5F0",
      accentColor: opts.accentColor ?? "#E85D26",
      buttonText:  opts.buttonText  ?? "Je viens chercher mon cadeau",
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
      eventTitle:       opts.eventTitle,
      eventDescription: opts.eventDescription ?? "",
      eventDate:        opts.eventDate         ?? "[ Date ]",
      eventTime:        opts.eventTime         ?? "[ Heure ]",
      location:         opts.location          ?? "{storeAddress}",
      bgColor:          opts.bgColor           ?? "#FFFFFF",
      accentColor:      opts.accentColor       ?? "#5865F2",
      textColor:        opts.textColor         ?? "#1C1C1E",
      buttonUrl:        opts.buttonUrl         ?? "#",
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
  subject:   "{firstName}, j'ai pensé à vous pour la fête des Mères",
  preheader: "J'ai sélectionné quelques idées rien que pour vous",
  content_json: doc([
    imageOverlay({
      title:        "Pour toutes les mamans qui méritent ce qu'il y a de mieux.",
      overlayColor: "rgba(155,20,75,0.5)",
      textColor:    "#FFFFFF",
      align:        "center",
    }),
    ownerNote({
      message:    "Chaque année, la fête des Mères est un moment que j'adore. J'ai sélectionné des idées avec soin — venez me voir en boutique, on trouvera ensemble quelque chose qui va lui faire plaisir.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#BE185D",
      bgColor:    "#FFF0F5",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("La fête des Mères approche, et comme chaque année, on a pensé à vous pour vous aider à trouver l'attention parfaite."),
      spacer(12),
      paragraph("Quelques idées en boutique qui feront sourire :"),
      spacer(4),
      paragraph("✿  Coffrets soins et beauté"),
      spacer(2),
      paragraph("✿  Accessoires et bijoux"),
      spacer(2),
      paragraph("✿  [ Votre sélection personnalisée ]"),
      spacer(12),
      paragraph("On emballe avec amour sur place. Passez nous voir, on s'occupe de tout !"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je viens choisir son cadeau", "#", "#BE185D", "#FFFFFF"),
      spacer(8),
      paragraphColored("En boutique jusqu'au [ date ]", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFF8FB", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const fetePeres: GlobalTemplate = {
  id:        "global-fete-peres",
  name:      "Fête des Pères",
  category:  "saisonnier",
  subject:   "Un cadeau pour papa ? J'ai des idées pour vous",
  preheader: "La fête des Pères approche — on vous aide à trouver le cadeau parfait",
  content_json: doc([
    editorialHero({
      overline:  "FÊTE DES PÈRES",
      headline:  "Pour un papa\nqui mérite le meilleur.",
      bgColor:   "#1E3A5F",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    ownerNote({
      message:    "Je sais que trouver un cadeau pour un papa c'est parfois compliqué ! Passez me voir, j'ai quelques idées toutes simples qui font toujours leur effet.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#1D4ED8",
      bgColor:    "#F0F5FF",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraph("La fête des Pères, c'est le moment parfait pour lui montrer qu'on pense à lui avec un cadeau qui lui ressemble vraiment."),
      spacer(12),
      paragraph("Mes idées pour lui :"),
      spacer(4),
      paragraph("✦  [ Sélection 1 — votre produit phare ]"),
      spacer(2),
      paragraph("✦  [ Sélection 2 ]"),
      spacer(2),
      paragraph("✦  [ Votre coup de cœur du moment ]"),
      spacer(12),
      paragraph("Emballage cadeau disponible sur demande, c'est compris !"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je viens trouver son cadeau", "#", "#1D4ED8", "#FFFFFF"),
      spacer(8),
      paragraphColored("En boutique jusqu'au [ date ]", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F5F8FF", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const noel: GlobalTemplate = {
  id:        "global-noel",
  name:      "Noël / Fin d'année",
  category:  "saisonnier",
  subject:   "Joyeuses fêtes, {firstName} — on a pensé à vous",
  preheader: "Notre sélection de Noël est prête, venez découvrir",
  content_json: doc([
    bigTypography({
      text:      "Joyeuses\nfêtes.",
      bgColor:   "#1C0A3B",
      textColor: "#F9D65A",
      fontSize:  56,
    }),
    ownerNote({
      message:    "C'est ma période préférée de l'année ! J'ai sélectionné des idées cadeaux avec beaucoup de soin. Venez, on va trouver quelque chose qui va leur faire vraiment plaisir.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#7C3AED",
      bgColor:    "#F8F5FF",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Les fêtes approchent et toute l'équipe de ",
        { var: "shopName" },
        " a préparé une belle sélection pour vous aider à gâter vos proches.",
      ]),
      spacer(12),
      paragraph("Quelques idées qui font toujours leur effet :"),
      spacer(4),
      paragraph("✦  [ Idée cadeau 1 ]"),
      spacer(2),
      paragraph("✦  [ Idée cadeau 2 ]"),
      spacer(2),
      paragraph("✦  [ Idée cadeau 3 ]"),
      spacer(12),
      paragraph("Emballage cadeau offert sur demande. On s'occupe de tout avec plaisir !"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je viens faire mes cadeaux", "#", "#7C3AED", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F8F5FF", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const finAnneeMaitresse: GlobalTemplate = {
  id:        "global-fin-annee-maitresse",
  name:      "Fin d'année de maîtresse",
  category:  "saisonnier",
  subject:   "Un petit cadeau pour la maîtresse ? On a des idées",
  preheader: "Pour remercier celles qui s'occupent si bien de vos enfants",
  content_json: doc([
    editorialHero({
      overline:  "FIN D'ANNÉE SCOLAIRE",
      headline:  "Un merci qui vient\ndu cœur.",
      subline:   "Pour la maîtresse, le maître, l'ATSEM...",
      bgColor:   "#064E3B",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    ownerNote({
      message:    "Trouver un cadeau pour la maîtresse, c'est toujours une belle attention. Je vous ai préparé quelques idées originales — pas les fleurs ni le chocolat du coin !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#059669",
      bgColor:    "#F0FDF4",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La fin d'année approche — et avec elle l'occasion de dire merci à celles et ceux qui ont accompagné vos enfants avec tant de patience. Chez ",
        { var: "shopName" },
        ", j'ai quelques idées qui feront vraiment sourire.",
      ]),
      spacer(12),
      paragraph("Mes coups de cœur pour les remercier :"),
      spacer(4),
      paragraph("✿  Coffrets gourmands et bougies"),
      spacer(2),
      paragraph("✿  Articles de papeterie et carnets"),
      spacer(2),
      paragraph("✿  [ Votre sélection personnalisée ]"),
      spacer(12),
      paragraph("On emballe sur place avec plaisir. Passez nous voir avant la fin de l'année !"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je passe voir vos idées", "#", "#059669", "#FFFFFF"),
      spacer(8),
      paragraphColored("En boutique jusqu'au [ date ]", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F0FDF4", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Actualité boutique ───────────────────────────────────────────────────────

const nouveauProduit: GlobalTemplate = {
  id:        "global-nouveau-produit",
  name:      "Nouveau produit",
  category:  "actualite",
  subject:   "{firstName}, j'ai quelque chose à vous montrer",
  preheader: "Une nouveauté que j'ai sélectionnée avec soin, juste pour vous",
  content_json: doc([
    imageOverlay({
      title:        "[ Nom du produit ]",
      subtitle:     "[ Une phrase qui donne envie. ]",
      overlayColor: "rgba(88,28,135,0.5)",
      buttonText:   "Je veux le découvrir",
    }),
    ownerNote({
      message:    "J'ai reçu quelque chose qui m'a vraiment emballée — et je pense que ça va vous plaire aussi. Je voulais vous le montrer en avant-première.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#7C3AED",
      bgColor:    "#F5F3FF",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "On a une toute nouvelle arrivée chez ",
        { var: "shopName" },
        " que j'avais très envie de vous faire découvrir en avant-première.",
      ]),
      spacer(16),
      headingLeft("[ Nom du produit ]", 3),
      spacer(4),
      paragraph("[ Ce qui le rend spécial — une phrase sincère, comme vous le diriez à une amie. ]"),
      spacer(16),
      paragraph("Ce que j'adore dedans :"),
      spacer(4),
      paragraph("✦  [ Bénéfice 1 ]"),
      spacer(2),
      paragraph("✦  [ Bénéfice 2 ]"),
      spacer(2),
      paragraph("✦  [ Prix · Disponibilité ]"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je viens le voir en boutique", "#", "#7C3AED", "#FFFFFF"),
      spacer(8),
      paragraphColored("Quantités limitées — première arrivée, première servie !", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertureExceptionnelle: GlobalTemplate = {
  id:        "global-ouverture-exceptionnelle",
  name:      "Ouverture exceptionnelle",
  category:  "actualite",
  subject:   "On ouvre exceptionnellement, vous êtes les premières à le savoir",
  preheader: "[ Date ] · [ Horaires ] — venez, on vous attend",
  content_json: doc([
    eventBanner({
      line1:       "[ JOUR ET DATE ]",
      line2:       "ON OUVRE POUR VOUS",
      line3:       "[ OUVERTURE ] À [ FERMETURE ]",
      bgColor:     "#064E3B",
      accentColor: "#6EE7B7",
    }),
    ownerNote({
      message:    "On ouvre exceptionnellement et j'avais envie que vous le sachiez en premier. Ce sera l'occasion de découvrir nos dernières arrivées dans une atmosphère plus tranquille.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#059669",
      bgColor:    "#F0FDF4",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        { var: "shopName" },
        " ouvre ses portes exceptionnellement. On a pensé à vous en premier — passez nous voir, ce sera un plaisir de vous accueillir !",
      ]),
      spacer(8),
      paragraph("[ Ce que vous préparez pour cette ouverture : animations, offres, nouveautés… ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je passe vous voir", "#", "#059669", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F0FDF4", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const reouvertureVacances: GlobalTemplate = {
  id:        "global-reouverture-vacances",
  name:      "Réouverture après vacances",
  category:  "actualite",
  subject:   "On est de retour ! Et on a plein de choses à vous montrer",
  preheader: "Réouverture le [ date ] — vous allez adorer ce qu'on a ramené",
  content_json: doc([
    editorialHero({
      overline:  "ON EST DE RETOUR",
      headline:  "Les vacances c'est bien.\nVous retrouver, c'est mieux.",
      subline:   "Réouverture le [ date ]",
      bgColor:   "#78350F",
      textColor: "#FEF3C7",
      align:     "center",
    }),
    ownerNote({
      message:    "Je rentre ressourcée, la tête pleine d'idées et les bras chargés de nouveautés ! J'ai vraiment hâte de vous montrer tout ça. À très vite.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
      bgColor:    "#FFFBEB",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Toute l'équipe de ",
        { var: "shopName" },
        " est de retour, rechargée et impatiente de vous retrouver.",
      ]),
      spacer(12),
      paragraph("Ce qui vous attend :"),
      spacer(4),
      paragraph("✦  [ Nouveauté 1 : collection, produit, service ]"),
      spacer(2),
      paragraph("✦  [ Nouveauté 2 ]"),
      spacer(2),
      paragraph("✦  [ Petite surprise de retour pour nos fidèles ]"),
      spacer(12),
      paragraphWithVar(["Horaires : ", { var: "storeHours" }]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("On se retrouve bientôt ?", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFFBEB", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const ouvertDimancheEvenement: GlobalTemplate = {
  id:        "global-ouvert-dimanche-evenement",
  name:      "Ouvert le dimanche — événement local",
  category:  "actualite",
  subject:   "On ouvre le dimanche pour l'occasion — passez nous voir !",
  preheader: "[ Nom de l'événement ] · [ Date ] · On vous attend",
  content_json: doc([
    eventBanner({
      line1:       "DIMANCHE [ DATE ]",
      line2:       "[ NOM DE L'ÉVÉNEMENT ]",
      line3:       "[ OUVERTURE ] À [ FERMETURE ]",
      bgColor:     "#431407",
      accentColor: "#FED7AA",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "À l'occasion de [ nom de l'événement ], ",
        { var: "shopName" },
        " ouvre ses portes ce dimanche. C'est l'occasion de passer nous voir en famille ou entre amis !",
      ]),
      spacer(8),
      paragraph("On vous prépare [ une petite animation / une offre spéciale / une surprise ]. Ce sera une belle journée !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Passer nous voir", "#", "#EA580C", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFF7ED", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const jourDePont: GlobalTemplate = {
  id:        "global-jour-de-pont",
  name:      "Jour de pont — on est ouvert",
  category:  "actualite",
  subject:   "Pont du [ fête ] : on est là, venez nous voir !",
  preheader: "Profitez du pont pour passer nous dire bonjour",
  content_json: doc([
    bigTypography({
      text:      "ON EST\nOUVERT.",
      bgColor:   "#1E3A5F",
      textColor: "#BAE6FD",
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
    ], { bgColor: "#EFF6FF", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Vous vous demandez si ",
        { var: "shopName" },
        " est ouvert pendant le pont ? Oui, on est là ! Le pont, c'est le moment idéal pour flâner tranquillement.",
      ]),
      spacer(8),
      paragraph("On vous réserve le meilleur accueil — à très vite !"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Venir nous rendre visite", "#", "#2563EB", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F5F8FF", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const fermetureVacances: GlobalTemplate = {
  id:        "global-fermeture-vacances",
  name:      "Fermeture vacances",
  category:  "actualite",
  subject:   "On part se ressourcer — à très bientôt !",
  preheader: "Fermeture le [ date ] · Réouverture le [ date ] · On vous fait la bise",
  content_json: doc([
    editorialHero({
      overline:  "ON PART EN VACANCES",
      headline:  "On revient\ntrès vite avec plein de choses pour vous.",
      subline:   "Fermeture le [ date ] · Réouverture le [ date ]",
      bgColor:   "#312E81",
      textColor: "#E0E7FF",
      align:     "center",
    }),
    ownerNote({
      message:    "Merci du fond du cœur pour votre fidélité tout au long de l'année. Je pars me ressourcer et je reviens avec plein d'énergie et de nouveautés rien que pour vous.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#6366F1",
      bgColor:    "#EEF2FF",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Toute l'équipe de ",
        { var: "shopName" },
        " prend des vacances bien méritées. On ferme le [ date ] et on sera ravis de vous retrouver le [ date de réouverture ].",
      ]),
      spacer(8),
      paragraph("Pendant notre absence, vous pouvez nous écrire par email — on vous répond dès notre retour."),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#EEF2FF", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const rappelReouverture: GlobalTemplate = {
  id:        "global-rappel-reouverture",
  name:      "Rappel réouverture (J-3)",
  category:  "actualite",
  subject:   "Dans [ 3 jours ] on rouvre, et on a hâte de vous retrouver !",
  preheader: "[ Date ] · On vous prépare quelques surprises",
  content_json: doc([
    bigTypography({
      text:      "On rouvre\ndans [ 3 jours ] !",
      bgColor:   "#78350F",
      textColor: "#FEF3C7",
      fontSize:  42,
    }),
    milestoneTrail({
      steps: [
        { label: "Boutique fermée pour vacances", done: true },
        { label: "Préparation des nouveautés", done: true },
        { label: "Réouverture le [ date ]", done: false },
        { label: "On se retrouve !", done: false },
      ],
      accentColor: "#D97706",
      bgColor:     "#FFFBEB",
    }),
    ownerNote({
      message:    "Je rentre pleine d'énergie et j'ai préparé plein de choses pour vous. J'ai tellement hâte de vous retrouver et de vous montrer les nouveautés !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
      bgColor:    "#FFFBEB",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " rouvre ses portes le [ date ] ! On vous prépare quelques belles choses.",
      ]),
      spacer(12),
      paragraph("Ce qui vous attend :"),
      spacer(4),
      paragraph("✦  [ Nouveauté 1 ]"),
      spacer(2),
      paragraph("✦  [ Nouveauté 2 ]"),
      spacer(2),
      paragraph("✦  [ Petite surprise à découvrir ]"),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("Je marque la date !", "#", "#D97706", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFFBEB", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Promotion ────────────────────────────────────────────────────────────────

const promoFlash: GlobalTemplate = {
  id:        "global-promo-flash",
  name:      "Promotion / Offre spéciale",
  category:  "promo",
  subject:   "{firstName}, j'ai une offre pour vous — valable jusqu'au [ date ]",
  preheader: "Un petit coup de pouce réservé à mes fidèles",
  content_json: doc([
    editorialHero({
      overline:  "OFFRE EXCLUSIVE",
      headline:  "[ Votre offre ] —\njusqu'au [ date ].",
      bgColor:   "#1C1C1E",
      textColor: "#F5F0E8",
      align:     "left",
    }),
    ownerNote({
      message:    "Je voulais faire un petit geste pour vous remercier de votre fidélité. Cette offre, c'est ma façon de vous dire merci d'être là.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#C9A96E",
      bgColor:    "#FDFAF4",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "En remerciement de votre fidélité chez ",
        { var: "shopName" },
        ", j'ai une petite surprise pour vous, valable jusqu'au [ date ].",
      ]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    rewardUnlocked({
      icon:        "🎀",
      headline:    "[ Décrivez votre offre ici ]",
      subline:     "Valable jusqu'au [ date ] · En boutique uniquement · Présentez cet email",
      bgColor:     "#FDFAF4",
      accentColor: "#92400E",
      buttonText:  "J'en profite maintenant",
    }),
    section([
      spacer(8),
      paragraphColored(
        "Réservée à nos clientes fidèles · Dans la limite des stocks disponibles",
        "#AEAEB2",
        "center"
      ),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const offreCodePromo: GlobalTemplate = {
  id:        "global-offre-code-promo",
  name:      "Code promo",
  category:  "promo",
  subject:   "{firstName}, voici votre petit cadeau fidélité",
  preheader: "Une réduction rien que pour vous — méritée !",
  content_json: doc([
    editorialHero({
      overline:  "POUR VOUS, RIEN QUE POUR VOUS",
      headline:  "20 % sur votre\nprochaine visite.",
      subline:   "Valable jusqu'au [ date ]",
      bgColor:   "#1C1C1E",
      textColor: "#FFFFFF",
      align:     "center",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Vous venez si souvent nous voir chez ",
        { var: "shopName" },
        " que j'avais envie de vous faire un petit geste. Voici votre code — il est pour vous, personne d'autre !",
      ]),
      spacer(8),
    ], { paddingTop: 24, paddingBottom: 8 }),
    section([
      spacer(16),
      paragraphColored("VOTRE CODE", "#8E8E93", "center"),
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
      button("Je viens en profiter", "#"),
      spacer(16),
      paragraphCenter("Montrez cet email en boutique · Non cumulable"),
      spacer(8),
    ], { paddingTop: 0, paddingBottom: 16 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const invitationPrivee: GlobalTemplate = {
  id:        "global-invitation-privee",
  name:      "Soirée / Vente privée",
  category:  "promo",
  subject:   "{firstName}, je vous invite à notre soirée privée",
  preheader: "Un moment entre nous, réservé à mes clientes les plus chères",
  content_json: doc([
    exclusiveInvite({
      eventTitle:       "Soirée fidèles",
      eventDescription: "Un moment chaleureux entre nous, autour d'un verre et de belles découvertes.",
      eventDate:        "[ Date ]",
      eventTime:        "[ Heure ]",
      location:         "{storeAddress}",
      bgColor:          "#1C1C1E",
      accentColor:      "#C9A96E",
      textColor:        "#FFFFFF",
    }),
    ownerNote({
      message:    "J'organise une petite soirée pour vous remercier d'être là depuis si longtemps. Ce sera intime, chaleureux, avec un verre et quelques surprises. J'espère vraiment vous voir !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#C9A96E",
      bgColor:    "#FDFAF4",
    }),
    section([
      spacer(24),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(12),
      paragraph("Vous faites partie de celles que je suis vraiment heureuse d'accueillir en boutique. C'est pourquoi j'ai envie de passer une soirée avec vous — avant tout le monde, en petit comité."),
      spacer(16),
      paragraph("Au programme :"),
      spacer(4),
      paragraph("✦  Accès en avant-première à nos nouveautés"),
      paragraph("✦  Un verre offert"),
      paragraph("✦  [ Complétez avec votre surprise ]"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(16),
      buttonStyled("Je confirme ma venue", "#", "#C9A96E", "#1C1C1E"),
      spacer(12),
      paragraphCenter("Places limitées · Répondez avant le [ date ]"),
      spacer(32),
    ], { bgColor: "#FFFFFF", paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Cycle de vie fidélité ────────────────────────────────────────────────────

const bienvenueFidelite: GlobalTemplate = {
  id:        "global-bienvenue-fidelite",
  name:      "Bienvenue programme fidélité",
  category:  "fidelite",
  subject:   "Bienvenue {firstName}, on est ravies de vous avoir avec nous !",
  preheader: "Votre carte fidélité est activée — les avantages débutent maintenant",
  content_json: doc([
    editorialHero({
      overline:  "BIENVENUE CHEZ NOUS",
      headline:  "On est vraiment\ncontentes de vous avoir.",
      subline:   "Votre programme fidélité est actif dès aujourd'hui.",
      bgColor:   "#0A3D2B",
      textColor: "#D1FAE5",
      align:     "left",
    }),
    ownerNote({
      message:    "Bienvenue dans notre petite famille ! Chaque passage en boutique, vous cumulez des points et débloquez des surprises. J'espère vous revoir très vite.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#16A34A",
      bgColor:    "#F0FDF4",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "Bienvenue dans le programme fidélité de ",
        { var: "shopName" },
        " ! Chaque visite compte — vos points s'accumulent et vous ouvrent droit à des récompenses exclusives.",
      ]),
      spacer(20),
      paragraph("Comment ça marche, simplement :"),
      spacer(8),
      paragraph("1 ·  Vous venez en boutique — votre passage est enregistré"),
      spacer(4),
      paragraph("2 ·  Vos points s'accumulent visite après visite"),
      spacer(4),
      paragraph("3 ·  Vous débloquez des cadeaux et réductions exclusives"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(16),
      heading("[ Votre cadeau de bienvenue ]", 2),
      spacer(4),
      paragraphColored("À présenter lors de votre prochaine visite en boutique", "#6B7280", "center"),
      spacer(16),
    ], { bgColor: "#DCFCE7", paddingTop: 0, paddingBottom: 0 }),
    section([
      spacer(24),
      buttonStyled("Voir mes avantages", "#", "#16A34A", "#FFFFFF"),
      spacer(8),
      paragraphColored("Aucune carte physique nécessaire — votre téléphone suffit", "#8E8E93", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F0FDF4", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const anniversaireClient: GlobalTemplate = {
  id:        "global-anniversaire-client",
  name:      "Anniversaire client",
  category:  "fidelite",
  subject:   "{firstName}, votre cadeau d'anniversaire vous attend 🎂",
  preheader: "On a pensé à vous ce jour particulier",
  content_json: doc([
    bigTypography({
      text:      "Joyeux\nanniversaire\n{firstName}.",
      bgColor:   "#7C2D12",
      textColor: "#FDE68A",
      fontSize:  44,
    }),
    ownerNote({
      message:    "C'est votre jour ! Toute l'équipe vous souhaite un très bel anniversaire. On vous a préparé quelque chose — passez nous voir cette semaine, on sera ravies de fêter ça avec vous !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
      bgColor:    "#FFFBEB",
    }),
    rewardUnlocked({
      icon:        "🎁",
      headline:    "{birthdayReward}",
      subline:     "Valable 30 jours · Présentez cet email en boutique",
      bgColor:     "#FFFBEB",
      accentColor: "#D97706",
      buttonText:  "Je viens chercher mon cadeau",
    }),
    section([
      spacer(8),
      paragraphWithVar([
        "Montrez simplement cet email en caisse chez ",
        { var: "shopName" },
        " — votre cadeau est enregistré et vous attend. À très vite !",
      ]),
      spacer(16),
    ], { paddingTop: 20, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFFBEB", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const merciVisite: GlobalTemplate = {
  id:        "global-merci-visite",
  name:      "Merci de votre visite",
  category:  "transactionnel",
  subject:   "Merci pour votre passage, {firstName} — à très bientôt !",
  preheader: "On était ravies de vous voir aujourd'hui",
  content_json: doc([
    editorialHero({
      overline:  "MERCI DE VOTRE VISITE",
      headline:  "C'était\nsuper de vous voir.",
      subline:   "Votre fidélité est enregistrée.",
      bgColor:   "#052E16",
      textColor: "#D1FAE5",
      align:     "left",
    }),
    section([
      spacer(20),
      heading("Votre fidélité chez {shopName}", 3),
      spacer(8),
    ], { bgColor: "#F0FDF4", paddingTop: 0, paddingBottom: 0 }),
    columns2(
      [
        section([
          spacer(12),
          {
            type: "heading",
            attrs: { textAlign: "center", level: 2 },
            content: [{ type: "variable", attrs: { id: "visitCount", fallback: "?", required: false } }],
          },
          paragraphColored("visites", "#15803D", "center"),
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
          { type: "variable", attrs: { id: "reward", fallback: "bientôt disponible", required: false } },
        ],
      },
      spacer(16),
    ], { bgColor: "#F0FDF4", paddingTop: 0, paddingBottom: 0 }),
    ownerNote({
      message:    "Merci de votre passage — c'est toujours un plaisir de vous voir. On espère vous retrouver très bientôt !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#16A34A",
      bgColor:    "#F0FDF4",
    }),
    section([
      spacer(8),
      buttonStyled("Voir mes points fidélité", "#", "#16A34A", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F0FDF4", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const recompenseFidelite: GlobalTemplate = {
  id:        "global-recompense-fidelite",
  name:      "Récompense fidélité",
  category:  "fidelite",
  subject:   "{firstName}, votre récompense est prête — elle vous attend !",
  preheader: "Vous l'avez tellement mérité, venez la chercher",
  content_json: doc([
    rewardUnlocked({
      icon:        "🎁",
      headline:    "{reward}",
      subline:     "{visitCount} visites · {points} points · À présenter en caisse chez {shopName}",
      bgColor:     "#FFFBEB",
      accentColor: "#D97706",
      buttonText:  "Je viens la récupérer",
    }),
    ownerNote({
      message:    "Vous avez été tellement fidèle — ce cadeau, vous le méritez vraiment. Venez le chercher quand vous pouvez, j'ai hâte de vous voir !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#D97706",
      bgColor:    "#FFFBEB",
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Montrez cet email en caisse chez ",
        { var: "shopName" },
        " — votre récompense vous attend.",
      ]),
      spacer(8),
      paragraphCenter("Valable 30 jours · Présentez cet email en boutique"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFFBEB", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const reengagement: GlobalTemplate = {
  id:        "global-reengagement",
  name:      "Réengagement (\"Vous nous manquez\")",
  category:  "promo",
  subject:   "{firstName}, on pense à vous",
  preheader: "Cela fait un moment — on a une petite surprise pour votre retour",
  content_json: doc([
    bigTypography({
      text:      "Vous nous\nmanquez.",
      bgColor:   "#1C1C1E",
      textColor: "#FDE68A",
      fontSize:  52,
    }),
    ownerNote({
      message:    "Cela fait un moment qu'on ne vous a pas vue et vous manquez vraiment à la boutique. J'ai préparé quelque chose pour marquer votre retour — venez, ça me ferait vraiment plaisir.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#F97316",
      bgColor:    "#FFF7ED",
    }),
    section([
      spacer(8),
      paragraphWithVar([
        "La boutique ",
        { var: "shopName" },
        " a pensé à vous — et pour célébrer votre retour, voici une petite surprise.",
      ]),
      spacer(8),
      paragraph("[ Décrivez votre avantage de retour : remise, cadeau, offre spéciale… ]"),
      spacer(8),
      paragraphColored("Valable pour votre prochain passage.", "#8E8E93"),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(16),
      buttonStyled("Je reviens vous dire bonjour", "#", "#F97316", "#FFFFFF"),
      spacer(24),
    ], { bgColor: "#FFFFFF", paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFF7ED", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Automations ──────────────────────────────────────────────────────────────

const offreExpireBientot: GlobalTemplate = {
  id:        "global-offre-expire",
  name:      "Offre expire bientôt",
  category:  "fidelite",
  subject:   "{firstName}, votre cadeau expire dans {days} jours",
  preheader: "Il serait dommage de le laisser passer",
  content_json: doc([
    editorialHero({
      overline:  "VOTRE CADEAU VOUS ATTEND",
      headline:  "Plus que {days} jours\npour en profiter.",
      bgColor:   "#450A0A",
      textColor: "#FEE2E2",
      align:     "center",
    }),
    rewardUnlocked({
      icon:        "⏳",
      headline:    "{reward}",
      subline:     "Réservé rien que pour vous · Présentez cet email en caisse",
      bgColor:     "#FEF2F2",
      accentColor: "#DC2626",
      buttonText:  "Je viens en profiter",
    }),
    ownerNote({
      message:    "Je ne voudrais pas que vous passiez à côté de votre cadeau ! Il vous attend en boutique — passez quand vous pouvez avant qu'il expire.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#DC2626",
      bgColor:    "#FEF9F9",
    }),
    section([
      spacer(8),
      paragraphColored("Aucun code à saisir · Présentez simplement cet email en boutique", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FEF9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const pointsBientotExpires: GlobalTemplate = {
  id:        "global-points-expire",
  name:      "Points bientôt expirés",
  category:  "fidelite",
  subject:   "{firstName}, vos {points} points expirent bientôt",
  preheader: "Ne laissez pas votre fidélité s'évaporer sans en profiter",
  content_json: doc([
    editorialHero({
      overline:  "VOS POINTS FIDÉLITÉ",
      headline:  "{points} points\nà utiliser avant qu'ils disparaissent.",
      bgColor:   "#2E1065",
      textColor: "#EDE9FE",
      align:     "left",
    }),
    ownerNote({
      message:    "Vos points ont été gagnés visite après visite — il serait dommage qu'ils s'envolent. Passez me voir, on voit ensemble ce qu'on peut en faire.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#7C3AED",
      bgColor:    "#F5F3FF",
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Vous avez cumulé ces points visite après visite chez ",
        { var: "shopName" },
        ". Passez en boutique avant qu'ils n'expirent — notre équipe vous dira ce que vous pouvez obtenir avec votre solde.",
      ]),
      spacer(20),
      buttonStyled("Je viens utiliser mes points", "#", "#7C3AED", "#FFFFFF"),
      spacer(8),
      paragraphColored("En boutique uniquement · Présentez cet email en caisse", "#AEAEB2", "center"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F5F3FF", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const palierPresqueAtteint: GlobalTemplate = {
  id:        "global-palier-presque",
  name:      "Récompense presque atteinte",
  category:  "fidelite",
  subject:   "{firstName}, vous êtes si proche de votre prochaine récompense",
  preheader: "Plus que quelques visites et c'est gagné !",
  content_json: doc([
    editorialHero({
      overline:  "ENCORE UN PETIT EFFORT",
      headline:  "Votre récompense\nest toute proche.",
      subline:   "Encore quelques visites et elle est à vous.",
      bgColor:   "#052E16",
      textColor: "#D1FAE5",
      align:     "left",
    }),
    milestoneTrail({
      steps: [
        { label: "Programme rejoint", done: true },
        { label: "{points} points cumulés", done: true },
        { label: "Prochain cadeau : {reward}", done: false },
        { label: "Et après ? Encore mieux !", done: false },
      ],
      accentColor: "#16A34A",
      bgColor:     "#F0FDF4",
    }),
    ownerNote({
      message:    "Vous y êtes presque ! Encore un ou deux passages et votre récompense est là. J'ai hâte de vous la remettre en main propre.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#16A34A",
      bgColor:    "#F0FDF4",
    }),
    section([
      spacer(24),
      paragraphWithVar([
        "Chaque visite vous rapproche de votre prochaine récompense chez ",
        { var: "shopName" },
        ". On vous attend !",
      ]),
      spacer(20),
      buttonStyled("Je viens accumuler des points", "#", "#059669", "#FFFFFF"),
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F0FDF4", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

// ─── Premium / Branding ───────────────────────────────────────────────────────

const minimaliste: GlobalTemplate = {
  id:        "global-minimaliste",
  name:      "Minimaliste (style Apple)",
  category:  "actualite",
  subject:   "[ Votre message ]",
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
      paragraphCenter("La phrase qui donne envie. Courte, directe, mémorable."),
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
      {
        type: "button",
        attrs: {
          text: "Voir la collection", url: "#",
          alignment: "center", variant: "outline", borderRadius: "smooth",
          buttonColor: "#1C1C1E", textColor: "#1C1C1E",
          paddingTop: 12, paddingRight: 32, paddingBottom: 12, paddingLeft: 32,
        },
      },
      spacer(48),
    ], { bgColor: "#FFFFFF", paddingLeft: 40, paddingRight: 40, paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const lancementProduit: GlobalTemplate = {
  id:        "global-lancement-produit",
  name:      "Lancement produit (2 colonnes)",
  category:  "actualite",
  subject:   "En avant-première pour vous, {firstName}",
  preheader: "Une nouveauté qu'on avait hâte de vous montrer",
  content_json: doc([
    imageOverlay({
      title:        "[ Nom du produit ]",
      subtitle:     "[ Une phrase qui le rend inoubliable. ]",
      overlayColor: "rgba(88,101,242,0.5)",
      buttonText:   "Je veux le voir",
    }),
    ownerNote({
      message:    "J'ai reçu cette nouveauté et j'avais vraiment envie de vous la montrer en avant-première. Je pense que ça va vous plaire autant qu'à moi !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#5865F2",
      bgColor:    "#F8F8FF",
    }),
    columns2(
      [section([headingLeft("Pourquoi vous allez l'adorer", 3)], { paddingLeft: 16, paddingRight: 8, paddingBottom: 4 })],
      [section([headingLeft("Ce que vous obtenez", 3)],           { paddingLeft: 8,  paddingRight: 16, paddingBottom: 4 })],
      24
    ),
    columns2(
      [
        section([
          paragraph("✦  [ Argument 1 ]"),
          spacer(4),
          paragraph("✦  [ Argument 2 ]"),
          spacer(4),
          paragraph("✦  [ Argument 3 ]"),
        ], { paddingLeft: 16, paddingRight: 8, paddingTop: 4 }),
      ],
      [
        section([
          paragraph("✦  [ Résultat 1 ]"),
          spacer(4),
          paragraph("✦  [ Résultat 2 ]"),
          spacer(4),
          paragraph("✦  [ Prix · Disponibilité ]"),
        ], { paddingLeft: 8, paddingRight: 16, paddingTop: 4 }),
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
  subject:   "{firstName}, vous êtes invitée — places limitées",
  preheader: "[ Nom de l'événement ] · [ Date ] · On espère vous voir !",
  content_json: doc([
    exclusiveInvite({
      eventTitle:       "[ Nom de l'événement ]",
      eventDescription: "[ Décrivez l'événement en quelques mots chaleureux. ]",
      eventDate:        "[ Date ]",
      eventTime:        "[ Heure ]",
      location:         "{storeAddress}",
      bgColor:          "#FFFFFF",
      accentColor:      "#5865F2",
      textColor:        "#1C1C1E",
    }),
    ownerNote({
      message:    "On organise un petit événement et j'espère vraiment vous y croiser ! Ce sera l'occasion de passer un bon moment ensemble, dans une ambiance détendue.",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#5865F2",
      bgColor:    "#F8F8FF",
    }),
    section([
      spacer(8),
      buttonStyled("Je confirme ma présence", "#", "#5865F2", "#FFFFFF"),
      spacer(16),
      paragraphCenter("Places limitées · Répondez avant le [ date ]"),
      spacer(16),
    ], { bgColor: "#F8F8FF", paddingTop: 8, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#F9F9F9", paddingTop: 16, paddingBottom: 24 }),
  ]),
};

const evenementAvecPhoto: GlobalTemplate = {
  id:        "global-evenement-avec-photo",
  name:      "Événement avec photo",
  category:  "actualite",
  subject:   "{firstName}, on vous invite — [ nom de l'événement ] 🎉",
  preheader: "[ Date ] · [ Horaires ] · On vous attend en boutique !",
  content_json: doc([
    imageOverlay({
      imageSrc:     "",
      title:        "[ Nom de l'événement ]",
      subtitle:     "[ Jour · Date ] · De [ heure ] à [ heure ]",
      overlayColor: "rgba(0,0,0,0.35)",
      textColor:    "#FFFFFF",
      align:        "center",
      buttonText:   "",
      buttonUrl:    "#",
      ratio:        "square",
      bgFit:        "cover",
    }),
    section([
      spacer(4),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "[ Jour · Date ]", marks: [{ type: "bold" }, { type: "textStyle", attrs: { color: "#1C1C1E" } }] },
          { type: "text", text: "  ·  ", marks: [{ type: "textStyle", attrs: { color: "#8E8E93" } }] },
          { type: "text", text: "[ Heure début ] à [ Heure fin ]", marks: [{ type: "textStyle", attrs: { color: "#8E8E93" } }] },
        ],
      },
      spacer(4),
    ], { bgColor: "#FAFAFA", paddingTop: 12, paddingBottom: 12, align: "center" }),
    ownerNote({
      message:    "On prépare quelque chose de spécial et j'avais vraiment envie que vous en fassiez partie. Ce sera une belle journée — avec des surprises, de la bonne humeur et plein de choses à découvrir. J'espère vraiment vous voir !",
      ownerName:  "[ Votre prénom ]",
      ownerRole:  "Votre gérante",
      accentColor: "#E879A0",
      bgColor:    "#FFF0F6",
    }),
    section([
      spacer(8),
      paragraphWithVar([{ var: "firstName" }, " bonjour,"]),
      spacer(8),
      paragraphWithVar([
        "On vous invite à un événement spécial chez ",
        { var: "shopName" },
        " — et on est vraiment heureuses que vous puissiez en faire partie.",
      ]),
      spacer(16),
      paragraph("Au programme :"),
      spacer(6),
      paragraph("✦  [ Surprise / animation 1 ]"),
      spacer(3),
      paragraph("✦  [ Surprise / animation 2 ]"),
      spacer(3),
      paragraph("✦  [ Ce que vous préparez d'autre ]"),
      spacer(16),
      paragraphWithVar([
        "Rendez-vous chez ",
        { var: "shopName" },
        " — on vous attend tout au long de la journée !",
      ]),
      spacer(16),
    ], { paddingTop: 24, paddingBottom: 0 }),
    section([
      spacer(8),
      buttonStyled("J'y serai !", "{welcomeUrl}", "#E879A0", "#FFFFFF"),
      spacer(8),
      {
        type: "paragraph",
        attrs: { textAlign: "center" },
        content: [
          { type: "text", text: "[ Jour · Date ] · De [ heure ] à [ heure ] · ", marks: [{ type: "textStyle", attrs: { color: "#AEAEB2" } }] },
          { type: "variable", attrs: { id: "storeAddress", fallback: "[ Adresse boutique ]", required: false } },
        ],
      },
      spacer(24),
    ], { paddingTop: 0, paddingBottom: 0 }),
    section([divider(), spacer(8), footer()], { bgColor: "#FFF5F9", paddingTop: 16, paddingBottom: 24 }),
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
  invitationPrivee,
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
  evenementAvecPhoto,
];
