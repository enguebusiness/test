import type { Block, ProductCard } from "@/app/(admin)/modeles/BlockEmailEditor";

function id(s: string) { return `tpl-${s}`; }

// ══════════════════════════════════════════════════════════════════════════════
// NEWSLETTER — Éditorial : titre fort + image + Q&A + grille produits
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_NEWSLETTER: Block[] = [
  { type: "title",        id: id("n-t1"),  level: "h2", text: "NEWSLETTER · {shopName}", align: "center", color: "#8E8E93" },
  { type: "title",        id: id("n-t2"),  level: "h1", text: "Quoi de neuf ?", align: "center", color: "#1C1C1E" },
  { type: "image",        id: id("n-i1"),  url: "", alt: "Image principale", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "cta",          id: id("n-c1"),  label: "LIRE LA SUITE", url: "#", color: "#1C1C1E", radius: 50, align: "center" },
  { type: "separator",    id: id("n-s1"),  color: "#E5E5EA", thickness: 1, margin: 24, lineStyle: "solid" },
  { type: "text",         id: id("n-tx1"), content: "Q : [Votre première question]\n\nA : [Votre réponse. Mettez vos produits en valeur avec des mots-clés importants.]\n\n---\n\nQ : [Votre deuxième question]\n\nA : [Votre deuxième réponse avec vos recommandations.]" },
  { type: "separator",    id: id("n-s2"),  color: "#E5E5EA", thickness: 1, margin: 24, lineStyle: "solid" },
  { type: "title",        id: id("n-t3"),  level: "h2", text: "Notre sélection du moment", align: "center", color: "#1C1C1E" },
  { type: "product_grid", id: id("n-pg1"), cards: [{ imageUrl: "", title: "[Produit 1]", price: "[Prix]", ctaLabel: "Découvrir", ctaUrl: "#" }, { imageUrl: "", title: "[Produit 2]", price: "[Prix]", ctaLabel: "Découvrir", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1C1C1E", ctaTextColor: "#1C1C1E", bgColor: "#FAFAFA" } as Block,
  { type: "separator",    id: id("n-s3"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("n-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 32 },
];

// ══════════════════════════════════════════════════════════════════════════════
// ANNIVERSAIRE — Hero couleur pur → cadeau immédiat
// Signature : bloc terracotta plein, code en haut, pas d'image obligatoire
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_ANNIVERSAIRE: Block[] = [
  { type: "hero", id: id("a-h1"), imageUrl: "", eyebrow: "", title: "JOYEUX\nANNIVERSAIRE,\n{firstName} ! 🎂", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(194,101,42,0.97)", minHeight: 260 } as Block,
  { type: "spacer",        id: id("a-sp1"), height: 16 },
  { type: "discount_code", id: id("a-dc1"), title: "Votre cadeau d'anniversaire", code: "ANNIV10", description: "Valable jusqu'à la fin du mois · {shopName}", bgColor: "#FDF6F0", borderColor: "#D4956A", codeColor: "#8B3A0F", textColor: "#5C2D0E" } as Block,
  { type: "spacer",        id: id("a-sp2"), height: 12 },
  { type: "text",          id: id("a-tx1"), content: "Toute l'équipe de {shopName} vous souhaite une très belle journée. Ce cadeau vous attend en boutique, profitez-en avant la fin du mois." },
  { type: "cta",           id: id("a-c1"),  label: "Profiter de mon cadeau", url: "#", color: "#C2652A", radius: 50, align: "center" },
  { type: "store_info",    id: id("a-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#FDF6F0", textColor: "#5C2D0E" } as Block,
  { type: "separator",     id: id("a-s1"),  color: "#E8DFD4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns",       id: id("a-col1"), left: { kind: "image", url: "", alt: "Produit mis en avant" }, right: { kind: "text", content: "Une envie ?\n\nDécouvrez notre sélection de soins et produits exclusifs, pensés pour vous chouchouter.", color: "#1C1C1E" }, bgColorLeft: "#F5EFE6", bgColorRight: "#F5EFE6" } as Block,
  { type: "social_links",  id: id("a-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 30 },
];

// ══════════════════════════════════════════════════════════════════════════════
// PROMO DE SAISON — Hero image + grille + 2 colonnes promo
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_PROMO_SAISON: Block[] = [
  { type: "hero", id: id("ps-h1"), imageUrl: "", eyebrow: "NOUVEAUTÉS EN AVANT-PREMIÈRE", title: "−25 %\nCE WEEK-END.", ctaLabel: "JE FONCE EN BOUTIQUE", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "rgba(230,216,216,0.5)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("ps-sp1"), height: 16 },
  { type: "product_grid", id: id("ps-pg1"), cards: [{ imageUrl: "", title: "[Produit 1]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }, { imageUrl: "", title: "[Produit 2]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#D4A0A0", ctaTextColor: "#1C1C1E", bgColor: "#FFFFFF" } as Block,
  { type: "spacer",       id: id("ps-sp2"), height: 8 },
  { type: "columns",      id: id("ps-col1"), left: { kind: "image", url: "", alt: "Ambiance boutique" }, right: { kind: "text", content: "JUSQU'À\n\n30 %\n\nsur toute la collection de saison\n\n→ En boutique uniquement", color: "#1C1C1E" }, bgColorLeft: "#F0E8E8", bgColorRight: "#F7DADA" } as Block,
  { type: "separator",    id: id("ps-s1"),  color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("ps-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// VENTE FLASH — Arc de tension : setup → urgence → révélation du code
// Signature : hero noir quasi-opaque + badge urgence + code doré en dernier
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_OFFRE_PROMO: Block[] = [
  { type: "hero", id: id("op-h1"), imageUrl: "", eyebrow: "OFFRE EXCLUSIVE · RÉSERVÉE AUX FIDÈLES", title: "VENTE\nFLASH.", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(10,10,20,0.93)", minHeight: 260 } as Block,
  { type: "spacer",        id: id("op-sp1"), height: 16 },
  { type: "text",          id: id("op-tx1"), content: "Bonjour {firstName},\n\nPour ce week-end uniquement, 20 % de réduction sur l'ensemble de nos produits. Une occasion rare, profitez-en avant dimanche soir." },
  { type: "reward_badge",  id: id("op-rb1"), text: "⏳ OFFRE VALABLE 48H SEULEMENT · Jusqu'à dimanche soir", bgColor: "#FBF7EC", textColor: "#8B6914" },
  { type: "spacer",        id: id("op-sp2"), height: 8 },
  { type: "discount_code", id: id("op-dc1"), title: "Votre code à présenter en boutique", code: "FLASH20", description: "Non cumulable · {shopName}", bgColor: "#0A0A14", borderColor: "#C9A84C", codeColor: "#C9A84C", textColor: "#C9A84C" } as Block,
  { type: "separator",     id: id("op-s1"),  color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links",  id: id("op-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// RÉENGAGEMENT — Ultra personnel, sans image, sans hero
// Signature : typographie seule, message direct, pas de social footer
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_REENGAGEMENT: Block[] = [
  { type: "title",         id: id("re-t1"),  level: "h1", text: "On pense à vous,\n{firstName}.", align: "center", color: "#3D2B1F" },
  { type: "title",         id: id("re-t2"),  level: "h2", text: "Cela fait {daysSince} jours sans se voir…", align: "center", color: "#8E8E93" },
  { type: "spacer",        id: id("re-sp1"), height: 16 },
  { type: "text",          id: id("re-tx1"), content: "On a de nouvelles choses à vous montrer chez {shopName} et on pense à vous pour les découvrir.\n\nVoici une offre exclusive, rien que pour vous :" },
  { type: "discount_code", id: id("re-dc1"), title: "Offre de retour · Rien que pour vous", code: "RETOUR15", description: "Valable 14 jours · {shopName}", bgColor: "#FDF6F0", borderColor: "#D4956A", codeColor: "#8B3A0F", textColor: "#5C2D0E" } as Block,
  { type: "spacer",        id: id("re-sp2"), height: 8 },
  { type: "cta",           id: id("re-c1"),  label: "Je reviens chez {shopName}", url: "#", color: "#8B3A0F", radius: 50, align: "center" },
  { type: "separator",     id: id("re-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",    id: id("re-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F8F9FA", textColor: "#3D2B1F" } as Block,
];

// ══════════════════════════════════════════════════════════════════════════════
// RÉCOMPENSE DÉBLOQUÉE — Célébration maximale
// Signature : hero vert plein (sans image), badge immédiat, CTA vert franc
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_RECOMPENSE: Block[] = [
  { type: "hero", id: id("rw-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ · {shopName}", title: "🎁\nVOTRE\nRÉCOMPENSE\nVOUS ATTEND.", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(21,128,61,0.97)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("rw-sp1"), height: 16 },
  { type: "reward_badge", id: id("rw-b1"),  text: "✅ {reward} DISPONIBLE · À utiliser dès maintenant", bgColor: "#F0FDF4", textColor: "#15803D" },
  { type: "spacer",       id: id("rw-sp2"), height: 12 },
  { type: "text",         id: id("rw-tx1"), content: "Félicitations {firstName} !\n\nVotre fidélité porte ses fruits. Présentez simplement ce message en boutique chez {shopName} pour récupérer votre récompense." },
  { type: "cta",          id: id("rw-c1"),  label: "RÉCUPÉRER MA RÉCOMPENSE", url: "#", color: "#15803D", radius: 8, align: "center" },
  { type: "store_info",   id: id("rw-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F0FDF4", textColor: "#15803D" } as Block,
  { type: "separator",    id: id("rw-s1"),  color: "#D1FAE5", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("rw-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// BIENVENUE DANS LE PROGRAMME — Marque en plein écran
// Signature : hero indigo plein + 2 boutons wallet empilés (Google + Apple)
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_BIENVENUE: Block[] = [
  { type: "hero", id: id("bv-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ", title: "BIENVENUE\nCHEZ\n{shopName}.", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(88,101,242,0.97)", minHeight: 280 } as Block,
  { type: "spacer",     id: id("bv-sp1"), height: 16 },
  { type: "text",       id: id("bv-tx1"), content: "Bonjour {firstName} 👋\n\nVotre carte de fidélité est activée. Chaque visite vous rapproche d'une récompense exclusive. Ajoutez votre carte à votre wallet pour l'avoir toujours avec vous." },
  { type: "spacer",     id: id("bv-sp2"), height: 8 },
  { type: "smart_cta",  id: id("bv-sc1"), action: "google_wallet", label: "Ajouter à Google Wallet", icon: "🤖", color: "#4285F4", radius: 8, align: "center" },
  { type: "smart_cta",  id: id("bv-sc2"), action: "apple_wallet",  label: "Ajouter à Apple Wallet",  icon: "🍎", color: "#1C1C1E", radius: 8, align: "center" },
  { type: "separator",  id: id("bv-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info", id: id("bv-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F8F9FA", textColor: "#1C1C1E" } as Block,
  { type: "social_links", id: id("bv-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// NOUVEAU PALIER ATTEINT — Milestone dramatique
// Signature : hero or plein + badge gold + CTA doré
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_PALIER: Block[] = [
  { type: "hero", id: id("pl-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ · {shopName}", title: "🏆\nNIVEAU\nSUPÉRIEUR\nDÉBLOQUÉ.", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "rgba(201,168,76,0.97)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("pl-sp1"), height: 16 },
  { type: "reward_badge", id: id("pl-b1"),  text: "🥇 STATUT PREMIUM · {points} POINTS CUMULÉS", bgColor: "#FBF7EC", textColor: "#8B6914" },
  { type: "spacer",       id: id("pl-sp2"), height: 12 },
  { type: "text",         id: id("pl-tx1"), content: "Bravo, {firstName} !\n\nVotre fidélité vous a propulsé(e) au niveau supérieur chez {shopName}. Vous bénéficiez maintenant d'avantages exclusifs et d'un accès prioritaire à nos nouveautés." },
  { type: "cta",          id: id("pl-c1"),  label: "DÉCOUVRIR MES NOUVEAUX AVANTAGES", url: "#", color: "#C9A84C", radius: 8, align: "center" },
  { type: "separator",    id: id("pl-s1"),  color: "#EDE5CE", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("pl-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// VENTE PRIVÉE — Élégance noire absolue + or
// Signature : hero quasi-noir + code VIP fond sombre + CTA or
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_VENTE_PRIVEE: Block[] = [
  { type: "hero", id: id("vp-h1"), imageUrl: "", eyebrow: "ACCÈS RÉSERVÉ À NOS CLIENTES FIDÈLES", title: "VENTE\nPRIVÉE.", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(5,5,5,0.93)", minHeight: 300 } as Block,
  { type: "spacer",        id: id("vp-sp1"), height: 16 },
  { type: "text",          id: id("vp-tx1"), content: "Chère {firstName},\n\nEn tant que cliente privilégiée de {shopName}, vous êtes invitée en avant-première à notre vente privée. Réductions jusqu'à 40 %, surprises et ambiance exclusive au programme." },
  { type: "discount_code", id: id("vp-dc1"), title: "Code d'accès VIP", code: "VIP40", description: "À présenter à l'entrée · {shopName}", bgColor: "#0D0D0D", borderColor: "#C9A84C", codeColor: "#C9A84C", textColor: "#C9A84C" } as Block,
  { type: "spacer",        id: id("vp-sp2"), height: 8 },
  { type: "cta",           id: id("vp-c1"),  label: "JE CONFIRME MA PRÉSENCE", url: "#", color: "#C9A84C", radius: 4, align: "center" },
  { type: "separator",     id: id("vp-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links",  id: id("vp-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// GRANDE OUVERTURE — Annonce festive
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_OUVERTURE: Block[] = [
  { type: "hero", id: id("ou-h1"), imageUrl: "", eyebrow: "GRANDE OUVERTURE · {shopName}", title: "NOUS\nOUVRONS\nNOS PORTES !", ctaLabel: "DÉCOUVRIR", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(15,15,30,0.7)", minHeight: 300 } as Block,
  { type: "spacer",        id: id("ou-sp1"), height: 16 },
  { type: "text",          id: id("ou-tx1"), content: "Chère {firstName},\n\nNous sommes ravis de vous annoncer l'ouverture de {shopName}. Venez nous rendre visite et découvrir notre sélection complète !" },
  { type: "image",         id: id("ou-i1"),  url: "", alt: "Intérieur boutique", ratio: "16/9", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "store_info",   id: id("ou-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F5F0E8", textColor: "#1C1C1E" } as Block,
  { type: "spacer",        id: id("ou-sp2"), height: 8 },
  { type: "discount_code", id: id("ou-dc1"), title: "Offre d'inauguration", code: "OUVERTURE10", description: "Valable le jour de l'ouverture uniquement", bgColor: "#FBF7EC", borderColor: "#C9A84C", codeColor: "#8B6914", textColor: "#5C4A1E" } as Block,
  { type: "separator",     id: id("ou-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links",  id: id("ou-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// NOËL — Guide cadeaux éditorial
// Signature : hero vert forêt profond + produits + code festif
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_NOEL: Block[] = [
  { type: "hero", id: id("no-h1"), imageUrl: "", eyebrow: "IDÉES CADEAUX · {shopName}", title: "OFFREZ\nL'ESSENTIEL. 🎄", ctaLabel: "VOIR LA SÉLECTION", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(15,40,20,0.88)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("no-sp1"), height: 16 },
  { type: "text",         id: id("no-tx1"), content: "Chère {firstName},\n\nNous avons sélectionné pour vous les plus beaux cadeaux à offrir (ou à vous offrir 🎁). Des produits qui feront plaisir à coup sûr." },
  { type: "product_grid", id: id("no-pg1"), cards: [{ imageUrl: "", title: "[Coffret cadeau 1]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }, { imageUrl: "", title: "[Coffret cadeau 2]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1D3D1F", ctaTextColor: "#1D3D1F", bgColor: "#FFFFFF" } as Block,
  { type: "spacer",       id: id("no-sp2"), height: 8 },
  { type: "discount_code", id: id("no-dc1"), title: "Votre offre de Noël", code: "NOEL25", description: "Valable jusqu'au 24 décembre · À présenter en boutique", bgColor: "#F0F7F0", borderColor: "#4A7C4E", codeColor: "#1D3D1F", textColor: "#2D5A31" } as Block,
  { type: "separator",    id: id("no-s1"),  color: "#D4E8D4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("no-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// SAINT-VALENTIN — Sensoriel et direct
// Signature : hero rose profond plein + code immédiat + 2 colonnes finale
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_SAINT_VALENTIN: Block[] = [
  { type: "hero", id: id("sv-h1"), imageUrl: "", eyebrow: "SAINT-VALENTIN · {shopName}", title: "POUR VOUS\nFAIRE\nPLAISIR. 🌹", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(139,26,74,0.97)", minHeight: 280 } as Block,
  { type: "spacer",        id: id("sv-sp1"), height: 16 },
  { type: "text",          id: id("sv-tx1"), content: "Parce que vous le valez bien. Profitez de notre sélection Saint-Valentin et bénéficiez d'une réduction exclusive en boutique chez {shopName}." },
  { type: "discount_code", id: id("sv-dc1"), title: "Votre cadeau Saint-Valentin", code: "AMOUR14", description: "Valable jusqu'au 14 février", bgColor: "#FDF0F5", borderColor: "#F0ABCF", codeColor: "#8B1A4A", textColor: "#5C1232" } as Block,
  { type: "cta",           id: id("sv-c1"),  label: "DÉCOUVRIR LA SÉLECTION ❤️", url: "#", color: "#C13A6A", radius: 50, align: "center" },
  { type: "separator",     id: id("sv-s1"),  color: "#F7D4E4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns",       id: id("sv-col1"), left: { kind: "image", url: "", alt: "Produit Saint-Valentin" }, right: { kind: "text", content: "Un moment rien que pour vous\n\nDécouvrez nos soins et coffrets pensés pour vous sentir unique chaque jour.", color: "#FFFFFF" }, bgColorLeft: "#FBDDE8", bgColorRight: "#8B1A4A" } as Block,
  { type: "social_links",  id: id("sv-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// FÊTE DES MÈRES — Chaleureux et floral
// Signature : hero vert sage clair + 2 colonnes bicolores finale
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_FETE_MERES: Block[] = [
  { type: "hero", id: id("fm-h1"), imageUrl: "", eyebrow: "FÊTE DES MÈRES · {shopName}", title: "CHOUCHOUTEZ\nVOTRE\nMAMAN. 🌸", ctaLabel: "VOIR LES IDÉES CADEAUX", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#4A6741", textColor: "#1C1C1E", overlayColor: "rgba(215,230,205,0.65)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("fm-sp1"), height: 16 },
  { type: "text",         id: id("fm-tx1"), content: "Chère {firstName},\n\nFaites-lui plaisir avec une réduction de 40 % sur tous nos soins jusqu'à dimanche. Parce que les mamans méritent ce qu'il y a de mieux." },
  { type: "cta",          id: id("fm-c1"),  label: "Choisir le cadeau parfait", url: "#", color: "#4A6741", radius: 50, align: "center" },
  { type: "separator",    id: id("fm-s1"),  color: "#E8DFD4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns",      id: id("fm-col1"), left: { kind: "text", content: "Pas encore d'idée ?\n\nDécouvrez nos coffrets cadeaux pensés pour chouchouter votre maman au quotidien.", color: "#1C1C1E" }, right: { kind: "image", url: "", alt: "Cadeau maman" }, bgColorLeft: "#F5EFE6", bgColorRight: "#F5EFE6" } as Block,
  { type: "columns",      id: id("fm-col2"), left: { kind: "image", url: "", alt: "Produit soin" }, right: { kind: "text", content: "Suivez-nous 💚\n\npour ne rien manquer de nos offres et nouveautés.", color: "#FFFFFF" }, bgColorLeft: "#C5D5B8", bgColorRight: "#4A6741" } as Block,
  { type: "social_links", id: id("fm-sl1"), links: [{ platform: "facebook", url: "" }, { platform: "instagram", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// SOLDES D'ÉTÉ — Énergie et chaleur
// Signature : hero corail + grille + colonne orange vif
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_SOLDES_ETE: Block[] = [
  { type: "hero", id: id("se-h1"), imageUrl: "", eyebrow: "SOLDES D'ÉTÉ · JUSQU'À −40 %", title: "ÇA BRILLE\nCET ÉTÉ.", ctaLabel: "JE FONCE EN BOUTIQUE", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#FF6B35", textColor: "#FFFFFF", overlayColor: "rgba(255,107,53,0.12)", minHeight: 300 } as Block,
  { type: "spacer",       id: id("se-sp1"), height: 16 },
  { type: "product_grid", id: id("se-pg1"), cards: [{ imageUrl: "", title: "[Article 1]", price: "[Prix soldé]", ctaLabel: "Voir", ctaUrl: "#" }, { imageUrl: "", title: "[Article 2]", price: "[Prix soldé]", ctaLabel: "Voir", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#FF6B35", ctaTextColor: "#FF6B35", bgColor: "#FFFFFF" } as Block,
  { type: "spacer",       id: id("se-sp2"), height: 8 },
  { type: "columns",      id: id("se-col1"), left: { kind: "image", url: "", alt: "Ambiance été" }, right: { kind: "text", content: "JUSQU'À\n\n40 %\n\nsur toute la collection été\n\n→ Stocks limités · En boutique", color: "#FFFFFF" }, bgColorLeft: "#FFECD4", bgColorRight: "#FF6B35" } as Block,
  { type: "separator",    id: id("se-s1"),  color: "#FFD4B8", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("se-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// SOLDES D'HIVER — Élégance froide
// Signature : hero bleu nuit quasi-opaque + grille + colonne marine
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_SOLDES_HIVER: Block[] = [
  { type: "hero", id: id("sh-h1"), imageUrl: "", eyebrow: "SOLDES D'HIVER · OFFRES EXCLUSIVES", title: "−30 % SUR\nTOUT EN\nBOUTIQUE.", ctaLabel: "PROFITER DES SOLDES", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#B8D4E8", textColor: "#FFFFFF", overlayColor: "rgba(15,30,55,0.90)", minHeight: 320 } as Block,
  { type: "spacer",       id: id("sh-sp1"), height: 16 },
  { type: "product_grid", id: id("sh-pg1"), cards: [{ imageUrl: "", title: "[Article hiver 1]", price: "[Prix soldé]", ctaLabel: "Découvrir", ctaUrl: "#" }, { imageUrl: "", title: "[Article hiver 2]", price: "[Prix soldé]", ctaLabel: "Découvrir", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1B3A4B", ctaTextColor: "#1B3A4B", bgColor: "#FFFFFF" } as Block,
  { type: "spacer",       id: id("sh-sp2"), height: 8 },
  { type: "columns",      id: id("sh-col1"), left: { kind: "image", url: "", alt: "Ambiance hiver" }, right: { kind: "text", content: "JUSQU'À\n\n−30 %\n\nsur toute la collection hivernale\n\n→ Durée limitée · En boutique", color: "#FFFFFF" }, bgColorLeft: "#D4E4EE", bgColorRight: "#1B3A4B" } as Block,
  { type: "separator",    id: id("sh-s1"),  color: "#B8D4E8", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("sh-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// NOUVEAU PRODUIT / COLLECTION — Révélation produit
// Signature : IMAGE EN PREMIER (pas de hero), titre dessous — cover fashion
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_NOUVEAU_PRODUIT: Block[] = [
  { type: "image",        id: id("np-i1"),  url: "", alt: "Nouveau produit", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer",       id: id("np-sp1"), height: 12 },
  { type: "title",        id: id("np-t1"),  level: "h2", text: "NOUVELLE COLLECTION · {shopName}", align: "center", color: "#8E8E93" },
  { type: "title",        id: id("np-t2"),  level: "h1", text: "Découvrez\nla nouveauté.", align: "center", color: "#1C1C1E" },
  { type: "spacer",       id: id("np-sp2"), height: 8 },
  { type: "text",         id: id("np-tx1"), content: "Chère {firstName},\n\nNous sommes ravies de vous présenter notre dernière nouveauté, disponible dès maintenant en boutique chez {shopName}." },
  { type: "product_grid", id: id("np-pg1"), cards: [{ imageUrl: "", title: "[Nouveau produit 1]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }, { imageUrl: "", title: "[Nouveau produit 2]", price: "[Prix]", ctaLabel: "Disponible en boutique", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1C1C1E", ctaTextColor: "#1C1C1E", bgColor: "#FAFAFA" } as Block,
  { type: "cta",          id: id("np-c1"),  label: "VOIR TOUTE LA COLLECTION", url: "#", color: "#1C1C1E", radius: 50, align: "center" },
  { type: "separator",    id: id("np-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("np-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// RETOUR EN STOCK — Urgence typographique
// Signature : titre rouge AVANT l'image, badge ambre d'alerte, CTA rouge
// ══════════════════════════════════════════════════════════════════════════════
export const PRESET_RETOUR_STOCK: Block[] = [
  { type: "title",        id: id("rs-t1"),  level: "h1", text: "🚨 C'est de retour,\n{firstName} !", align: "center", color: "#1C1C1E" },
  { type: "title",        id: id("rs-t2"),  level: "h2", text: "Stocks très limités · dépêchez-vous", align: "center", color: "#DC2626" },
  { type: "image",        id: id("rs-i1"),  url: "", alt: "Produit de retour", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer",       id: id("rs-sp1"), height: 8 },
  { type: "reward_badge", id: id("rs-b1"),  text: "⚡ DISPONIBLE MAINTENANT · Stocks limités · En boutique uniquement", bgColor: "#FEF3C7", textColor: "#92400E" },
  { type: "spacer",       id: id("rs-sp2"), height: 8 },
  { type: "text",         id: id("rs-tx1"), content: "Le produit que vous adorez est de retour chez {shopName}.\n\nAttention : les stocks sont très limités. Ne tardez pas pour ne pas le manquer à nouveau !" },
  { type: "cta",          id: id("rs-c1"),  label: "VENIR EN BOUTIQUE MAINTENANT", url: "#", color: "#DC2626", radius: 8, align: "center" },
  { type: "separator",    id: id("rs-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("rs-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// AUTOMATIONS — Emails déclenchés, optimisés par intention
// Structure scientifiquement calibrée : timing + levier psychologique + CTA physique
// ══════════════════════════════════════════════════════════════════════════════

// ── 👋 Bienvenue — Réciprocité ───────────────────────────────────────────────
// Levier : donner en premier → obligation de retour
// CTA principal : Wallet (matérialise la carte, facilite la caisse)
export const AUTO_BIENVENUE: Block[] = [
  { type: "hero", id: id("ab-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ · {shopName}", title: "BIENVENUE\n{firstName} ! 👋", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(88,101,242,0.97)", minHeight: 240 } as Block,
  { type: "spacer",     id: id("ab-sp1"), height: 16 },
  { type: "text",       id: id("ab-tx1"), content: "Votre carte de fidélité est activée chez {shopName}.\n\nChaque visite vous rapproche d'une récompense. Ajoutez votre carte à votre Wallet pour l'avoir toujours avec vous, et la présenter en caisse en un instant." },
  { type: "spacer",     id: id("ab-sp2"), height: 8 },
  { type: "smart_cta",  id: id("ab-sc1"), action: "google_wallet", label: "Ajouter à Google Wallet", icon: "🤖", color: "#4285F4", radius: 8, align: "center" },
  { type: "smart_cta",  id: id("ab-sc2"), action: "apple_wallet",  label: "Ajouter à Apple Wallet",  icon: "🍎", color: "#1C1C1E", radius: 8, align: "center" },
  { type: "separator",  id: id("ab-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info", id: id("ab-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F8F9FA", textColor: "#1C1C1E" } as Block,
  { type: "social_links", id: id("ab-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ── 🎂 Anniversaire — Reconnaissance individuelle ────────────────────────────
// Levier : traiter le client comme une personne, pas un numéro
// Structure : chaleur + cadeau physique + expiration fin de mois + store_info
// Pas de grille produits — l'expérience prime sur le catalogue
export const AUTO_ANNIVERSAIRE: Block[] = [
  { type: "hero", id: id("aa-h1"), imageUrl: "", eyebrow: "", title: "JOYEUX\nANNIVERSAIRE,\n{firstName} ! 🎂", ctaLabel: "", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(194,101,42,0.97)", minHeight: 260 } as Block,
  { type: "spacer",        id: id("aa-sp1"), height: 16 },
  { type: "text",          id: id("aa-tx1"), content: "Toute l'équipe de {shopName} vous souhaite un très bel anniversaire !\n\nUn cadeau vous attend en boutique, valable jusqu'à la fin du mois. Passez nous voir !" },
  { type: "discount_code", id: id("aa-dc1"), title: "Votre cadeau d'anniversaire", code: "ANNIV", description: "Valable jusqu'à la fin du mois · À retirer en boutique", bgColor: "#FDF6F0", borderColor: "#D4956A", codeColor: "#8B3A0F", textColor: "#5C2D0E" } as Block,
  { type: "spacer",        id: id("aa-sp2"), height: 8 },
  { type: "cta",           id: id("aa-c1"),  label: "Venir retirer mon cadeau", url: "#", color: "#C2652A", radius: 50, align: "center" },
  { type: "separator",     id: id("aa-s1"),  color: "#E8DFD4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",    id: id("aa-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#FDF6F0", textColor: "#5C2D0E" } as Block,
  { type: "social_links",  id: id("aa-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ── 📩 Réengagement — Aversion à la perte ────────────────────────────────────
// Levier : ce que le client risque d'abandonner > promesse de gain
// Structure : ton empathique → points en € → offre de retour → store_info
// Jamais "achetez maintenant" — jamais de remise en %
export const AUTO_REENGAGEMENT: Block[] = [
  { type: "title",         id: id("ar-t1"),  level: "h1", text: "On pense à vous,\n{firstName}.", align: "center", color: "#3D2B1F" },
  { type: "title",         id: id("ar-t2"),  level: "h2", text: "{daysSince} jours sans se voir…", align: "center", color: "#8E8E93" },
  { type: "spacer",        id: id("ar-sp1"), height: 16 },
  { type: "text",          id: id("ar-tx1"), content: "Vos {points} points fidélité chez {shopName} vous attendent toujours.\n\nPour fêter votre retour, voici une offre exclusive, rien que pour vous :" },
  { type: "discount_code", id: id("ar-dc1"), title: "Offre de retour · Valable 14 jours", code: "RETOUR", description: "À présenter en boutique · {shopName}", bgColor: "#FDF6F0", borderColor: "#D4956A", codeColor: "#8B3A0F", textColor: "#5C2D0E" } as Block,
  { type: "spacer",        id: id("ar-sp2"), height: 8 },
  { type: "cta",           id: id("ar-c1"),  label: "Je reviens chez {shopName}", url: "#", color: "#8B3A0F", radius: 50, align: "center" },
  { type: "separator",     id: id("ar-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",    id: id("ar-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F8F9FA", textColor: "#3D2B1F" } as Block,
];

// ── 🎁 Récompense disponible — Accomplissement + ownership ───────────────────
// Levier : le client a "gagné" quelque chose qui lui appartient
// Valeur en € (pas en points) · Date d'expiration dès le début · Wallet CTA
export const AUTO_RECOMPENSE: Block[] = [
  { type: "hero", id: id("arw-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ · {shopName}", title: "🎁\nVOTRE\nRÉCOMPENSE\nVOUS ATTEND.", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(21,128,61,0.97)", minHeight: 280 } as Block,
  { type: "spacer",       id: id("arw-sp1"), height: 16 },
  { type: "reward_badge", id: id("arw-b1"),  text: "✅ {reward} · à utiliser dans les 30 jours", bgColor: "#F0FDF4", textColor: "#15803D" },
  { type: "spacer",       id: id("arw-sp2"), height: 12 },
  { type: "text",         id: id("arw-tx1"), content: "Félicitations {firstName} !\n\nVotre fidélité porte ses fruits. Présentez simplement ce message ou votre pass Wallet en boutique chez {shopName} pour récupérer votre récompense. Elle vous attend 30 jours." },
  { type: "smart_cta",   id: id("arw-sc1"), action: "google_wallet", label: "Mettre à jour mon pass Wallet", icon: "🃏", color: "#15803D", radius: 8, align: "center" },
  { type: "spacer",       id: id("arw-sp3"), height: 4 },
  { type: "cta",          id: id("arw-c1"),  label: "Utiliser ma récompense en boutique", url: "#", color: "#15803D", radius: 50, align: "center" },
  { type: "separator",    id: id("arw-s1"),  color: "#D1FAE5", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",   id: id("arw-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#F0FDF4", textColor: "#15803D" } as Block,
  { type: "social_links", id: id("arw-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ── ⏰ Offre expire bientôt — Urgence temporelle ──────────────────────────────
// Levier : FOMO — la contrainte de temps transforme l'intention en visite
// Nombre de jours en grand dès le début · Instructions ultra-simples · store_info
// Note : les variables {days} et {expiryDate} sont injectées par le cron
export const AUTO_OFFRE_EXPIRANTE: Block[] = [
  { type: "hero", id: id("aoe-h1"), imageUrl: "", eyebrow: "OFFRE EXCLUSIVE MEMBRES · {shopName}", title: "⏰ PLUS QUE\nQUELQUES JOURS.", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#FFFFFF", textColor: "#FFFFFF", overlayColor: "rgba(194,51,51,0.95)", minHeight: 220 } as Block,
  { type: "spacer",       id: id("aoe-sp1"), height: 16 },
  { type: "reward_badge", id: id("aoe-rb1"), text: "🗓️ Votre offre expire bientôt · réservée aux membres, non disponible en ligne", bgColor: "#FEF3C7", textColor: "#92400E" },
  { type: "spacer",       id: id("aoe-sp2"), height: 12 },
  { type: "text",         id: id("aoe-tx1"), content: "Bonjour {firstName},\n\nVotre offre exclusive chez {shopName} arrive à expiration. Présentez simplement cet email ou votre pass Wallet en caisse pour en profiter." },
  { type: "separator",    id: id("aoe-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",   id: id("aoe-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#FFF7ED", textColor: "#7C2D12" } as Block,
];

// ── ⚠️ Points bientôt expirés — Aversion à la perte (fort) ───────────────────
// Levier le plus puissant : perdre des points acquis = 2× plus douloureux que gagner
// Framing "vous allez perdre" · Points en € · Pas d'offre supplémentaire nécessaire
// Note : {points} et {days} sont injectés par le cron
export const AUTO_POINTS_EXPIRANTS: Block[] = [
  { type: "title",        id: id("ape-t1"),  level: "h1", text: "⚠️ Vos {points} points\nexpirent bientôt.", align: "center", color: "#1C1C1E" },
  { type: "title",        id: id("ape-t2"),  level: "h2", text: "Ne laissez pas disparaître ce que vous avez gagné", align: "center", color: "#DC2626" },
  { type: "spacer",       id: id("ape-sp1"), height: 16 },
  { type: "reward_badge", id: id("ape-rb1"), text: "⚠️ {points} POINTS · À utiliser avant expiration · Venez en boutique", bgColor: "#FEF2F2", textColor: "#DC2626" },
  { type: "spacer",       id: id("ape-sp2"), height: 12 },
  { type: "text",         id: id("ape-tx1"), content: "Bonjour {firstName},\n\nVos {points} points de fidélité chez {shopName} ont été accumulés visite après visite.\n\nPassé la date d'expiration, ils seront définitivement perdus. Venez les utiliser en boutique !" },
  { type: "cta",          id: id("ape-c1"),  label: "Venir utiliser mes points en boutique", url: "#", color: "#DC2626", radius: 8, align: "center" },
  { type: "separator",    id: id("ape-s1"),  color: "#FEE2E2", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",   id: id("ape-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#FEF2F2", textColor: "#7F1D1D" } as Block,
];

// ── 🏆 Palier presque atteint — Goal Gradient Effect ─────────────────────────
// Levier : plus on est proche du but, plus l'effort augmente
// Barre de progression · Preview récompense · Jamais de remise (dévalorise le programme)
// Note : {remaining} est injecté par le cron
export const AUTO_PALIER_PROCHE: Block[] = [
  { type: "hero", id: id("app-h1"), imageUrl: "", eyebrow: "PROGRAMME FIDÉLITÉ · {shopName}", title: "🏆 VOUS ÊTES\nSI PROCHE !", ctaLabel: "", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "rgba(201,168,76,0.97)", minHeight: 220 } as Block,
  { type: "spacer",       id: id("app-sp1"), height: 16 },
  { type: "reward_badge", id: id("app-rb1"), text: "🎯 {points} points cumulés · encore quelques visites pour débloquer la récompense suivante", bgColor: "#FBF7EC", textColor: "#8B6914" },
  { type: "spacer",       id: id("app-sp2"), height: 12 },
  { type: "text",         id: id("app-tx1"), content: "Bonjour {firstName},\n\nVous êtes à deux doigts de votre prochaine récompense chez {shopName} !\n\nChaque visite compte, revenez cette semaine et vous serez tout proche du palier suivant." },
  { type: "cta",          id: id("app-c1"),  label: "Revenir en boutique cette semaine", url: "#", color: "#C9A84C", radius: 8, align: "center" },
  { type: "separator",    id: id("app-s1"),  color: "#EDE5CE", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "store_info",   id: id("app-si1"), address: "📍 {storeAddress}", phone: "📞 {storePhone}", hours: "🕐 {storeHours}", mapUrl: "{storeMapUrl}", bgColor: "#FBF7EC", textColor: "#5C4A1E" } as Block,
  { type: "social_links", id: id("app-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ══════════════════════════════════════════════════════════════════════════════
// CATALOGUE & TYPES
// ══════════════════════════════════════════════════════════════════════════════

export interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  category: "newsletter" | "promo" | "fidelite" | "evenement" | "saison" | "produit" | "automation";
  emoji: string;
  accentColor: string;
  blocks: Block[];
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  // ── Newsletter ──────────────────────────────────────────────────────────────
  { id: "newsletter",      name: "Newsletter",           description: "Éditorial Q&A + grille produits + réseaux",            category: "newsletter", emoji: "📰", accentColor: "#1C1C1E",  blocks: PRESET_NEWSLETTER },

  // ── Promo ───────────────────────────────────────────────────────────────────
  { id: "promo-saison",    name: "Promo de saison",      description: "Hero image + grille produits + bloc promo 2 col",      category: "promo",      emoji: "🏷️", accentColor: "#D4A0A0",  blocks: PRESET_PROMO_SAISON },
  { id: "offre-promo",     name: "Vente flash",          description: "Hero noir + urgence + code doré · tension maximale",   category: "promo",      emoji: "⚡", accentColor: "#C9A84C",  blocks: PRESET_OFFRE_PROMO },
  { id: "soldes-ete",      name: "Soldes d'été",         description: "Hero corail + grille + colonne orange vif",            category: "promo",      emoji: "☀️", accentColor: "#FF6B35",  blocks: PRESET_SOLDES_ETE },
  { id: "soldes-hiver",    name: "Soldes d'hiver",       description: "Hero bleu nuit + grille + colonne marine",             category: "promo",      emoji: "❄️", accentColor: "#1B3A4B",  blocks: PRESET_SOLDES_HIVER },

  // ── Fidélité ────────────────────────────────────────────────────────────────
  { id: "anniversaire",    name: "Anniversaire",         description: "Bloc terracotta plein + cadeau immédiat + 2 col",      category: "fidelite",   emoji: "🎂", accentColor: "#C2652A",  blocks: PRESET_ANNIVERSAIRE },
  { id: "recompense",      name: "Récompense débloquée", description: "Bloc vert plein + badge + célébration + CTA fort",    category: "fidelite",   emoji: "🎁", accentColor: "#15803D",  blocks: PRESET_RECOMPENSE },
  { id: "bienvenue",       name: "Bienvenue programme",  description: "Bloc indigo plein + wallets Google & Apple + social", category: "fidelite",   emoji: "🌟", accentColor: "#5865F2",  blocks: PRESET_BIENVENUE },
  { id: "palier",          name: "Nouveau palier",       description: "Bloc or plein + badge statut + avantages débloqués",  category: "fidelite",   emoji: "🏆", accentColor: "#C9A84C",  blocks: PRESET_PALIER },
  { id: "reengagement",    name: "Réengagement",         description: "Ultra-personnel · typographie seule · sans image",    category: "fidelite",   emoji: "💫", accentColor: "#8B3A0F",  blocks: PRESET_REENGAGEMENT },

  // ── Événements ──────────────────────────────────────────────────────────────
  { id: "vente-privee",    name: "Vente privée",         description: "Hero noir absolu + code VIP doré + invitation",       category: "evenement",  emoji: "🥂", accentColor: "#C9A84C",  blocks: PRESET_VENTE_PRIVEE },
  { id: "ouverture",       name: "Grande ouverture",     description: "Hero festif + adresse + code inaugural + social",    category: "evenement",  emoji: "🎊", accentColor: "#C9A84C",  blocks: PRESET_OUVERTURE },

  // ── Saisons ─────────────────────────────────────────────────────────────────
  { id: "noel",            name: "Noël",                 description: "Hero vert forêt + guide cadeaux + code festif",       category: "saison",     emoji: "🎄", accentColor: "#1D3D1F",  blocks: PRESET_NOEL },
  { id: "saint-valentin",  name: "Saint-Valentin",       description: "Bloc rose profond plein + code + 2 col finale",      category: "saison",     emoji: "🌹", accentColor: "#C13A6A",  blocks: PRESET_SAINT_VALENTIN },
  { id: "fete-meres",      name: "Fête des mères",       description: "Hero vert clair + promo soins + 2 col bicolores",    category: "saison",     emoji: "🌸", accentColor: "#4A6741",  blocks: PRESET_FETE_MERES },

  // ── Produit ─────────────────────────────────────────────────────────────────
  { id: "nouveau-produit", name: "Nouvelle collection",  description: "Image en cover · titre dessous · grille produits",   category: "produit",    emoji: "✨", accentColor: "#1C1C1E",  blocks: PRESET_NOUVEAU_PRODUIT },
  { id: "retour-stock",    name: "Retour en stock",      description: "Titre rouge AVANT l'image · badge urgence ambre",    category: "produit",    emoji: "🚨", accentColor: "#DC2626",  blocks: PRESET_RETOUR_STOCK },

  // ── Automations ─────────────────────────────────────────────────────────────
  // Structure calibrée sur les meilleures pratiques : timing + levier psychologique + CTA boutique physique
  { id: "auto-bienvenue",        name: "👋 Bienvenue",             description: "Réciprocité · Wallet CTA · store_info · open rate 45–52 %",     category: "automation", emoji: "👋", accentColor: "#5865F2",  blocks: AUTO_BIENVENUE },
  { id: "auto-anniversaire",     name: "🎂 Anniversaire",          description: "Reconnaissance · Cadeau physique · Expiry fin de mois",          category: "automation", emoji: "🎂", accentColor: "#C2652A",  blocks: AUTO_ANNIVERSAIRE },
  { id: "auto-reengagement",     name: "📩 Réengagement",          description: "Aversion à la perte · Points en € · Offre de retour",           category: "automation", emoji: "📩", accentColor: "#8B3A0F",  blocks: AUTO_REENGAGEMENT },
  { id: "auto-recompense",       name: "🎁 Récompense disponible", description: "Accomplissement · Récompense en € · Wallet + store_info",        category: "automation", emoji: "🎁", accentColor: "#15803D",  blocks: AUTO_RECOMPENSE },
  { id: "auto-offre-expirante",  name: "⏰ Offre expire bientôt",  description: "FOMO · Urgence temporelle · Instructions ultra-simples",         category: "automation", emoji: "⏰", accentColor: "#C23333",  blocks: AUTO_OFFRE_EXPIRANTE },
  { id: "auto-points-expirants", name: "⚠️ Points expirent",       description: "Perte imminente · Points en € · Levier le plus puissant",        category: "automation", emoji: "⚠️", accentColor: "#DC2626",  blocks: AUTO_POINTS_EXPIRANTS },
  { id: "auto-palier-proche",    name: "🏆 Palier presque atteint", description: "Goal Gradient · Barre progression · Jamais de remise",          category: "automation", emoji: "🏆", accentColor: "#C9A84C",  blocks: AUTO_PALIER_PROCHE },
];

export const TEMPLATE_CATEGORIES: { id: TemplatePreset["category"]; label: string }[] = [
  { id: "automation", label: "⚡ Automations" },
  { id: "newsletter", label: "Newsletter" },
  { id: "promo",      label: "Promotions" },
  { id: "fidelite",   label: "Fidélité" },
  { id: "evenement",  label: "Événements" },
  { id: "saison",     label: "Saisons" },
  { id: "produit",    label: "Produit" },
];
