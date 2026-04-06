import type { Block, ProductCard } from "@/app/(admin)/modeles/BlockEmailEditor";

function id(s: string) { return `tpl-${s}`; }

// ═══════════════════════════════════════════════════════════════════════════════
// NEWSLETTER
// Pattern : titre centré + hero 4/3 + CTA pill + Q&A séparés + section produits + social
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_NEWSLETTER: Block[] = [
  { type: "title",        id: id("n-t1"),  level: "h1", text: "Quoi de neuf chez {shopName} ?", align: "center", color: "#1C1C1E" },
  { type: "title",        id: id("n-t2"),  level: "h2", text: "Newsletter mensuelle",             align: "center", color: "#8E8E93" },
  { type: "image",        id: id("n-i1"),  url: "", alt: "Image principale", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "cta",          id: id("n-c1"),  label: "EN SAVOIR PLUS", url: "#", color: "#1C1C1E", radius: 50, align: "center" },
  { type: "separator",    id: id("n-s1"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "text",         id: id("n-tx1"), content: "Q : [Votre première question]\n\nA : [Votre réponse. Mettez vos produits en valeur avec des mots-clés importants.]" },
  { type: "separator",    id: id("n-s2"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "text",         id: id("n-tx2"), content: "Q : [Votre deuxième question]\n\nA : [Votre deuxième réponse avec vos recommandations.]" },
  { type: "separator",    id: id("n-s3"),  color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "title",        id: id("n-t3"),  level: "h2", text: "Adoré par nos clientes", align: "center", color: "#1C1C1E" },
  { type: "cta",          id: id("n-c2"),  label: "DÉCOUVRIR", url: "#", color: "#1C1C1E", radius: 50, align: "center" },
  { type: "image",        id: id("n-i2"),  url: "", alt: "Produit vedette", ratio: "16/9", caption: "Notre sélection du moment", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "separator",    id: id("n-s4"),  color: "#E5E5EA", thickness: 1, margin: 24, lineStyle: "solid" },
  { type: "social_links", id: id("n-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 32 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// ANNIVERSAIRE
// Pattern screenshot 2 : image ronde + texte chaud + 2 col + footer bicolore
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_ANNIVERSAIRE: Block[] = [
  { type: "image",   id: id("a-i1"),  url: "", alt: "Photo anniversaire", ratio: "1/1", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer",  id: id("a-sp1"), height: 8 },
  { type: "text",    id: id("a-tx1"), content: "🎂 Joyeux anniversaire, {firstName} !\n\nToute l'équipe de {shopName} vous souhaite une belle journée. Pour l'occasion, nous avons une surprise spéciale rien que pour vous, valable jusqu'à la fin du mois." },
  { type: "cta",     id: id("a-c1"),  label: "Découvrir mon cadeau", url: "#", color: "#C2652A", radius: 50, align: "center" },
  { type: "separator", id: id("a-s1"), color: "#E8DFD4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns", id: id("a-col1"), left: { kind: "text", content: "Vous cherchez quelque chose d'original ?\n\nDécouvrez notre sélection de soins et produits exclusifs, pensés pour vous chouchouter au quotidien.", color: "#1C1C1E" }, right: { kind: "image", url: "", alt: "Produit mis en avant" }, bgColorLeft: "#F5EFE6", bgColorRight: "#F5EFE6" } as Block,
  { type: "separator", id: id("a-s2"), color: "#E8DFD4", thickness: 1, margin: 0, lineStyle: "solid" },
  { type: "columns", id: id("a-col2"), left: { kind: "image", url: "", alt: "Image décorative" }, right: { kind: "text", content: "Suivez-nous\n\npour ne rien manquer de nos nouveautés et offres exclusives.", color: "#FFFFFF" }, bgColorLeft: "#D4C5B2", bgColorRight: "#2D4A1E" } as Block,
  { type: "social_links", id: id("a-sl1"), links: [{ platform: "facebook", url: "" }, { platform: "instagram", url: "" }, { platform: "twitter", url: "" }], align: "center", size: 30 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// PROMO DE SAISON
// Pattern screenshot 3 : hero full + grille produits + 2 col promo + social
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_PROMO_SAISON: Block[] = [
  { type: "hero", id: id("ps-h1"), imageUrl: "", eyebrow: "LES NOUVEAUTÉS DE SAISON EN AVANT-PREMIÈRE", title: "25 % DE RÉDUCTION", ctaLabel: "S'INSCRIRE", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#1C1C1E", textColor: "#1C1C1E", overlayColor: "rgba(255,255,255,0.2)", minHeight: 300 } as Block,
  { type: "spacer", id: id("ps-sp1"), height: 16 },
  { type: "product_grid", id: id("ps-pg1"), cards: [{ imageUrl: "", title: "[Produit 1]", price: "[Prix]", ctaLabel: "Voir les détails", ctaUrl: "#" }, { imageUrl: "", title: "[Produit 2]", price: "[Prix]", ctaLabel: "Voir les détails", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#D4A0A0", ctaTextColor: "#1C1C1E", bgColor: "#FFFFFF" } as Block,
  { type: "spacer", id: id("ps-sp2"), height: 8 },
  { type: "columns", id: id("ps-col1"), left: { kind: "image", url: "", alt: "Ambiance boutique" }, right: { kind: "text", content: "JUSQU'À\n\n30 % DE RÉDUCTION\n\nsur toute la collection de saison.\n\n→ En boutique uniquement", color: "#1C1C1E" }, bgColorLeft: "#F0E8E8", bgColorRight: "#F7DADA" } as Block,
  { type: "separator", id: id("ps-s1"), color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("ps-sl1"), links: [{ platform: "twitter", url: "" }, { platform: "facebook", url: "" }, { platform: "instagram", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// OFFRE PROMOTIONNELLE — Vente flash
// Style : sombre + doré — hero nuit + code promo centré + urgence
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_OFFRE_PROMO: Block[] = [
  { type: "hero", id: id("op-h1"), imageUrl: "", eyebrow: "OFFRE EXCLUSIVE · 48H SEULEMENT", title: "VENTE FLASH\n−20 %", ctaLabel: "J'EN PROFITE MAINTENANT", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(10,10,20,0.55)", minHeight: 320 } as Block,
  { type: "spacer", id: id("op-sp1"), height: 12 },
  { type: "discount_code", id: id("op-dc1"), title: "Votre code à présenter en boutique", code: "FLASH20", description: "Valable 48h · Non cumulable · {shopName}", bgColor: "#FBF7EC", borderColor: "#C9A84C", codeColor: "#8B6914", textColor: "#5C4A1E" } as Block,
  { type: "spacer", id: id("op-sp2"), height: 8 },
  { type: "text", id: id("op-tx1"), content: "Bonjour {firstName},\n\nPour ce week-end uniquement, profitez de 20 % de réduction sur l'ensemble de nos produits. Une occasion rare de vous faire plaisir." },
  { type: "separator", id: id("op-s1"), color: "#E5E5EA", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("op-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// RÉENGAGEMENT — Client inactif
// Style : chaleureux, nostalgique — image + texte personnel + offre de retour
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_REENGAGEMENT: Block[] = [
  { type: "title", id: id("re-t1"), level: "h1", text: "Vous nous manquez, {firstName} 🌿", align: "center", color: "#3D2B1F" },
  { type: "title", id: id("re-t2"), level: "h2", text: "Cela fait un moment…", align: "center", color: "#8E8E93" },
  { type: "image", id: id("re-i1"), url: "", alt: "Ambiance boutique", ratio: "16/9", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer", id: id("re-sp1"), height: 8 },
  { type: "text", id: id("re-tx1"), content: "On a de nouvelles choses à vous montrer chez {shopName} et on pense à vous.\n\nVoici une offre spéciale pour vous accueillir à nouveau comme il se doit :" },
  { type: "discount_code", id: id("re-dc1"), title: "Offre de retour — réservée à vous", code: "RETOUR15", description: "Valable 14 jours en boutique", bgColor: "#FDF6F0", borderColor: "#D4956A", codeColor: "#8B3A0F", textColor: "#5C2D0E" } as Block,
  { type: "spacer", id: id("re-sp2"), height: 8 },
  { type: "cta", id: id("re-c1"), label: "Je reviens chez {shopName}", url: "#", color: "#8B3A0F", radius: 50, align: "center" },
  { type: "separator", id: id("re-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("re-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// RÉCOMPENSE DÉBLOQUÉE — Points fidélité
// Style : vert émeraude + or — badge + célébration + CTA urgent
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_RECOMPENSE: Block[] = [
  { type: "title", id: id("rw-t1"), level: "h1", text: "🎁 Votre récompense est disponible !", align: "center", color: "#1C1C1E" },
  { type: "title", id: id("rw-t2"), level: "h2", text: "{points} points · {shopName}", align: "center", color: "#8E8E93" },
  { type: "spacer", id: id("rw-sp1"), height: 8 },
  { type: "reward_badge", id: id("rw-b1"), text: "✅ {reward} DISPONIBLE — À utiliser dès maintenant", bgColor: "#F0FDF4", textColor: "#15803D" },
  { type: "spacer", id: id("rw-sp2"), height: 8 },
  { type: "image", id: id("rw-i1"), url: "", alt: "Récompense", ratio: "16/9", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "text", id: id("rw-tx1"), content: "Félicitations {firstName} !\n\nVotre fidélité porte ses fruits. Votre récompense \"{reward}\" vous attend chez {shopName} — il ne vous reste plus qu'à venir la récupérer !" },
  { type: "cta", id: id("rw-c1"), label: "RÉCUPÉRER MA RÉCOMPENSE", url: "#", color: "#15803D", radius: 50, align: "center" },
  { type: "separator", id: id("rw-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("rw-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// BIENVENUE DANS LE PROGRAMME
// Style : indigo/violet élégant — image + explication programme + 3 avantages + CTA wallet
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_BIENVENUE: Block[] = [
  { type: "image", id: id("bv-i1"), url: "", alt: "Bienvenue", ratio: "16/9", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "title", id: id("bv-t1"), level: "h1", text: "Bienvenue, {firstName} ! 🌟", align: "center", color: "#1C1C1E" },
  { type: "title", id: id("bv-t2"), level: "h2", text: "Vous faites maintenant partie du programme fidélité {shopName}", align: "center", color: "#8E8E93" },
  { type: "spacer", id: id("bv-sp1"), height: 4 },
  { type: "separator", id: id("bv-s1"), color: "#E5E5EA", thickness: 1, margin: 12, lineStyle: "solid" },
  { type: "text", id: id("bv-tx1"), content: "Ce que vous gagnez :\n\n⭐ Des points à chaque visite en boutique\n🎁 Des récompenses exclusives à débloquer\n🎂 Un cadeau le jour de votre anniversaire\n💳 Une carte fidélité dans votre wallet" },
  { type: "separator", id: id("bv-s2"), color: "#E5E5EA", thickness: 1, margin: 12, lineStyle: "solid" },
  { type: "spacer", id: id("bv-sp2"), height: 4 },
  { type: "smart_cta", id: id("bv-sc1"), action: "apple_wallet", label: "Ajouter ma carte fidélité", color: "#1C1C1E", radius: 8, align: "center" },
  { type: "cta", id: id("bv-c1"), label: "Découvrir mes avantages", url: "#", color: "#5865F2", radius: 50, align: "center" },
  { type: "separator", id: id("bv-s3"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("bv-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// NOUVEAU PALIER ATTEINT
// Style : doré champagne — célébration + badge palier + avantages débloqués
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_PALIER: Block[] = [
  { type: "title", id: id("pl-t1"), level: "h1", text: "🏆 Nouveau palier atteint, {firstName} !", align: "center", color: "#1C1C1E" },
  { type: "title", id: id("pl-t2"), level: "h2", text: "Vous cumulez désormais {points} points chez {shopName}", align: "center", color: "#8B6914" },
  { type: "spacer", id: id("pl-sp1"), height: 8 },
  { type: "reward_badge", id: id("pl-b1"), text: "🥇 STATUT PREMIUM DÉBLOQUÉ — Félicitations !", bgColor: "#FBF7EC", textColor: "#8B6914" },
  { type: "spacer", id: id("pl-sp2"), height: 4 },
  { type: "image", id: id("pl-i1"), url: "", alt: "Nouveau palier", ratio: "16/9", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "text", id: id("pl-tx1"), content: "Bravo, {firstName} !\n\nVotre fidélité vous a propulsé(e) au niveau supérieur. Vous bénéficiez maintenant d'avantages exclusifs et de réductions prioritaires chez {shopName}." },
  { type: "cta", id: id("pl-c1"), label: "DÉCOUVRIR MES NOUVEAUX AVANTAGES", url: "#", color: "#C9A84C", radius: 8, align: "center" },
  { type: "separator", id: id("pl-s1"), color: "#EDE5CE", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("pl-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// VENTE PRIVÉE — Événement exclusif
// Style : noir de jais + or — accès VIP, élégance maximale
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_VENTE_PRIVEE: Block[] = [
  { type: "hero", id: id("vp-h1"), imageUrl: "", eyebrow: "ACCÈS RÉSERVÉ À NOS CLIENTES FIDÈLES", title: "VENTE PRIVÉE\nCE JEUDI", ctaLabel: "CONFIRMER MA PRÉSENCE", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(5,5,5,0.65)", minHeight: 340 } as Block,
  { type: "spacer", id: id("vp-sp1"), height: 12 },
  { type: "text", id: id("vp-tx1"), content: "Chère {firstName},\n\nEn tant que cliente privilégiée de {shopName}, vous êtes invitée en avant-première à notre vente privée. Une soirée exclusive, des réductions jusqu'à 40 %, du champagne et des surprises." },
  { type: "discount_code", id: id("vp-dc1"), title: "Code d'accès VIP", code: "VIP40", description: "Présenter à l'entrée — {shopName}", bgColor: "#0D0D0D", borderColor: "#C9A84C", codeColor: "#C9A84C", textColor: "#C9A84C" } as Block,
  { type: "spacer", id: id("vp-sp2"), height: 8 },
  { type: "cta", id: id("vp-c1"), label: "JE SERAI PRÉSENTE", url: "#", color: "#0D0D0D", radius: 4, align: "center" },
  { type: "separator", id: id("vp-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("vp-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// GRANDE OUVERTURE / NOUVEL EMPLACEMENT
// Style : champagne + ivoire — héro festif + annonce + localisation
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_OUVERTURE: Block[] = [
  { type: "hero", id: id("ou-h1"), imageUrl: "", eyebrow: "GRANDE OUVERTURE", title: "NOUS OUVRONS\nNOS PORTES !", ctaLabel: "DÉCOUVRIR", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(15,15,30,0.45)", minHeight: 300 } as Block,
  { type: "spacer", id: id("ou-sp1"), height: 12 },
  { type: "text", id: id("ou-tx1"), content: "Chère {firstName},\n\nNous sommes ravis de vous annoncer l'ouverture de notre nouvelle boutique {shopName}. Venez nous rendre visite et découvrir notre sélection complète !" },
  { type: "columns", id: id("ou-col1"), left: { kind: "image", url: "", alt: "Intérieur boutique" }, right: { kind: "text", content: "📍 [Votre adresse]\n\n📅 Du lundi au samedi\n⏰ 10h – 19h\n\nOuverture officielle le [date]", color: "#1C1C1E" }, bgColorLeft: "#F5F0E8", bgColorRight: "#F5F0E8" } as Block,
  { type: "spacer", id: id("ou-sp2"), height: 8 },
  { type: "discount_code", id: id("ou-dc1"), title: "Offre d'inauguration", code: "OUVERTURE10", description: "Valable le jour de l'ouverture uniquement", bgColor: "#FBF7EC", borderColor: "#C9A84C", codeColor: "#8B6914", textColor: "#5C4A1E" } as Block,
  { type: "separator", id: id("ou-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("ou-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// NOËL
// Style : vert forêt profond + or chaud — hero festif + produits cadeaux
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_NOEL: Block[] = [
  { type: "hero", id: id("no-h1"), imageUrl: "", eyebrow: "IDÉES CADEAUX · NOËL {shopName}", title: "OFFREZ\nL'ESSENTIEL", ctaLabel: "VOIR LA SÉLECTION", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#C9A84C", textColor: "#FFFFFF", overlayColor: "rgba(15,40,20,0.6)", minHeight: 320 } as Block,
  { type: "spacer", id: id("no-sp1"), height: 12 },
  { type: "text", id: id("no-tx1"), content: "Chère {firstName},\n\nNous avons sélectionné pour vous les plus beaux cadeaux à offrir (ou à vous offrir 🎄). Des produits qui feront plaisir à coup sûr." },
  { type: "product_grid", id: id("no-pg1"), cards: [{ imageUrl: "", title: "[Coffret cadeau 1]", price: "[Prix]", ctaLabel: "Offrir", ctaUrl: "#" }, { imageUrl: "", title: "[Coffret cadeau 2]", price: "[Prix]", ctaLabel: "Offrir", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1D3D1F", ctaTextColor: "#1D3D1F", bgColor: "#FFFFFF" } as Block,
  { type: "spacer", id: id("no-sp2"), height: 8 },
  { type: "discount_code", id: id("no-dc1"), title: "Livraison offerte + cadeau surprise", code: "NOEL25", description: "Valable jusqu'au 24 décembre", bgColor: "#F0F7F0", borderColor: "#4A7C4E", codeColor: "#1D3D1F", textColor: "#2D5A31" } as Block,
  { type: "separator", id: id("no-s1"), color: "#D4E8D4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("no-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SAINT-VALENTIN
// Style : rose profond + blush — romantique, féminin, sensoriel
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_SAINT_VALENTIN: Block[] = [
  { type: "image", id: id("sv-i1"), url: "", alt: "Saint-Valentin", ratio: "1/1", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer", id: id("sv-sp1"), height: 8 },
  { type: "title", id: id("sv-t1"), level: "h1", text: "Pour vous faire plaisir, {firstName} 🌹", align: "center", color: "#8B1A4A" },
  { type: "title", id: id("sv-t2"), level: "h2", text: "Offre spéciale Saint-Valentin · {shopName}", align: "center", color: "#C13A6A" },
  { type: "spacer", id: id("sv-sp2"), height: 8 },
  { type: "text", id: id("sv-tx1"), content: "Parce que vous le valez bien. Profitez de notre sélection spéciale Saint-Valentin et bénéficiez d'une réduction exclusive en boutique." },
  { type: "discount_code", id: id("sv-dc1"), title: "Votre cadeau Saint-Valentin", code: "AMOUR14", description: "Valable jusqu'au 14 février", bgColor: "#FDF0F5", borderColor: "#F0ABCF", codeColor: "#8B1A4A", textColor: "#5C1232" } as Block,
  { type: "cta", id: id("sv-c1"), label: "DÉCOUVRIR LA SÉLECTION ❤️", url: "#", color: "#C13A6A", radius: 50, align: "center" },
  { type: "separator", id: id("sv-s1"), color: "#F7D4E4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns", id: id("sv-col1"), left: { kind: "image", url: "", alt: "Produit Saint-Valentin" }, right: { kind: "text", content: "Un moment rien que pour vous\n\nDécouvrez nos soins et coffrets pensés pour vous faire sentir unique, chaque jour.", color: "#FFFFFF" }, bgColorLeft: "#FBDDE8", bgColorRight: "#8B1A4A" } as Block,
  { type: "social_links", id: id("sv-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// FÊTE DES MÈRES
// Style : sage vert + crème + blush — chaleureux, floral, doux
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_FETE_MERES: Block[] = [
  { type: "hero", id: id("fm-h1"), imageUrl: "", eyebrow: "FÊTE DES MÈRES · {shopName}", title: "CHOUCHOUTEZ\nVOTRE MAMAN !", ctaLabel: "VOIR LES IDÉES CADEAUX", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#4A6741", textColor: "#1C1C1E", overlayColor: "rgba(245,239,230,0.35)", minHeight: 300 } as Block,
  { type: "spacer", id: id("fm-sp1"), height: 12 },
  { type: "text", id: id("fm-tx1"), content: "Chère {firstName},\n\nFaites-lui plaisir et bénéficiez d'une réduction de 40 % sur tous nos soins jusqu'à dimanche. Parce que les mamans méritent ce qu'il y a de mieux." },
  { type: "cta", id: id("fm-c1"), label: "Choisir le soin", url: "#", color: "#C2652A", radius: 4, align: "center" },
  { type: "separator", id: id("fm-s1"), color: "#E8DFD4", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "columns", id: id("fm-col1"), left: { kind: "text", content: "Vous cherchez un cadeau original ?\n\nIl n'est pas trop tard pour offrir à votre maman nos soins signature. Découvrez tous nos coffrets.", color: "#1C1C1E" }, right: { kind: "image", url: "", alt: "Cadeau maman" }, bgColorLeft: "#F5EFE6", bgColorRight: "#F5EFE6" } as Block,
  { type: "separator", id: id("fm-s2"), color: "#E8DFD4", thickness: 1, margin: 0, lineStyle: "solid" },
  { type: "columns", id: id("fm-col2"), left: { kind: "image", url: "", alt: "Produit soin" }, right: { kind: "text", content: "Suivez-nous 💚\n\npour ne rien manquer de nos offres et nouveautés.", color: "#FFFFFF" }, bgColorLeft: "#C5D5B8", bgColorRight: "#4A6741" } as Block,
  { type: "social_links", id: id("fm-sl1"), links: [{ platform: "facebook", url: "" }, { platform: "instagram", url: "" }, { platform: "twitter", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SOLDES D'ÉTÉ
// Style : corail + sable — lumineux, estival, plaisir
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_SOLDES_ETE: Block[] = [
  { type: "hero", id: id("se-h1"), imageUrl: "", eyebrow: "SOLDES D'ÉTÉ · JUSQU'À −40 %", title: "ÇA BRILLE\nCET ÉTÉ !", ctaLabel: "JE FONCE EN BOUTIQUE", ctaUrl: "#", ctaStyle: "filled", ctaColor: "#FF6B35", textColor: "#FFFFFF", overlayColor: "rgba(255,100,50,0.15)", minHeight: 300 } as Block,
  { type: "spacer", id: id("se-sp1"), height: 12 },
  { type: "product_grid", id: id("se-pg1"), cards: [{ imageUrl: "", title: "[Article 1]", price: "[Prix soldé]", ctaLabel: "Voir le produit", ctaUrl: "#" }, { imageUrl: "", title: "[Article 2]", price: "[Prix soldé]", ctaLabel: "Voir le produit", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#FF6B35", ctaTextColor: "#FF6B35", bgColor: "#FFFFFF" } as Block,
  { type: "spacer", id: id("se-sp2"), height: 8 },
  { type: "columns", id: id("se-col1"), left: { kind: "image", url: "", alt: "Ambiance été" }, right: { kind: "text", content: "JUSQU'À\n\n40 % DE RÉDUCTION\n\nsur toute la collection été\n\n→ En boutique · Stocks limités", color: "#FFFFFF" }, bgColorLeft: "#FFECD4", bgColorRight: "#FF6B35" } as Block,
  { type: "separator", id: id("se-s1"), color: "#FFD4B8", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("se-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "tiktok", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SOLDES D'HIVER
// Style : bleu nuit + argent — froid, élégant, soldes profondes
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_SOLDES_HIVER: Block[] = [
  { type: "hero", id: id("sh-h1"), imageUrl: "", eyebrow: "SOLDES D'HIVER · OFFRES EXCLUSIVES", title: "−30 % SUR\nTOUT EN BOUTIQUE", ctaLabel: "PROFITER DES SOLDES", ctaUrl: "#", ctaStyle: "outline", ctaColor: "#B8D4E8", textColor: "#FFFFFF", overlayColor: "rgba(15,30,55,0.65)", minHeight: 320 } as Block,
  { type: "spacer", id: id("sh-sp1"), height: 12 },
  { type: "product_grid", id: id("sh-pg1"), cards: [{ imageUrl: "", title: "[Article hiver 1]", price: "[Prix soldé]", ctaLabel: "Découvrir", ctaUrl: "#" }, { imageUrl: "", title: "[Article hiver 2]", price: "[Prix soldé]", ctaLabel: "Découvrir", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1B3A4B", ctaTextColor: "#1B3A4B", bgColor: "#FFFFFF" } as Block,
  { type: "spacer", id: id("sh-sp2"), height: 8 },
  { type: "columns", id: id("sh-col1"), left: { kind: "image", url: "", alt: "Ambiance hiver" }, right: { kind: "text", content: "JUSQU'À\n\n−30 %\n\nsur toute la collection hivernale\n\n→ En boutique · Durée limitée", color: "#FFFFFF" }, bgColorLeft: "#D4E4EE", bgColorRight: "#1B3A4B" } as Block,
  { type: "separator", id: id("sh-s1"), color: "#B8D4E8", thickness: 1, margin: 16, lineStyle: "solid" },
  { type: "social_links", id: id("sh-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "twitter", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// NOUVEAU PRODUIT / COLLECTION
// Style : blanc pur + accent minimal — focus produit, épuré
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_NOUVEAU_PRODUIT: Block[] = [
  { type: "title", id: id("np-t1"), level: "h2", text: "NOUVELLE COLLECTION", align: "center", color: "#8E8E93" },
  { type: "title", id: id("np-t2"), level: "h1", text: "Découvrez\nla nouveauté", align: "center", color: "#1C1C1E" },
  { type: "image", id: id("np-i1"), url: "", alt: "Nouveau produit", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer", id: id("np-sp1"), height: 8 },
  { type: "text", id: id("np-tx1"), content: "Chère {firstName},\n\nNous sommes ravies de vous présenter notre dernière nouveauté. Conçue pour sublimer votre quotidien, elle est disponible dès maintenant en boutique chez {shopName}." },
  { type: "product_grid", id: id("np-pg1"), cards: [{ imageUrl: "", title: "[Nouveau produit 1]", price: "[Prix]", ctaLabel: "Je le veux !", ctaUrl: "#" }, { imageUrl: "", title: "[Nouveau produit 2]", price: "[Prix]", ctaLabel: "Je le veux !", ctaUrl: "#" }] as [ProductCard, ProductCard], ctaBorderColor: "#1C1C1E", ctaTextColor: "#1C1C1E", bgColor: "#FAFAFA" } as Block,
  { type: "cta", id: id("np-c1"), label: "VOIR TOUTE LA COLLECTION", url: "#", color: "#1C1C1E", radius: 50, align: "center" },
  { type: "separator", id: id("np-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("np-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }, { platform: "pinterest", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// RETOUR EN STOCK
// Style : vert urgence + amber — alerte, stock limité, agir vite
// ═══════════════════════════════════════════════════════════════════════════════
export const PRESET_RETOUR_STOCK: Block[] = [
  { type: "title", id: id("rs-t1"), level: "h1", text: "🚨 C'est de retour, {firstName} !", align: "center", color: "#1C1C1E" },
  { type: "title", id: id("rs-t2"), level: "h2", text: "Stocks limités — Dépêchez-vous", align: "center", color: "#DC2626" },
  { type: "image", id: id("rs-i1"), url: "", alt: "Produit de retour", ratio: "4/3", caption: "", zoom: 1, offsetX: 50, offsetY: 50 },
  { type: "spacer", id: id("rs-sp1"), height: 8 },
  { type: "text", id: id("rs-tx1"), content: "Bonne nouvelle ! Le produit que vous adorez est de retour chez {shopName}.\n\nAttention : les stocks sont très limités. Ne tardez pas pour ne pas le manquer à nouveau !" },
  { type: "reward_badge", id: id("rs-b1"), text: "⚡ Disponible maintenant en boutique · Stocks limités", bgColor: "#FEF3C7", textColor: "#92400E" },
  { type: "spacer", id: id("rs-sp2"), height: 8 },
  { type: "cta", id: id("rs-c1"), label: "VENIR EN BOUTIQUE MAINTENANT", url: "#", color: "#DC2626", radius: 8, align: "center" },
  { type: "separator", id: id("rs-s1"), color: "#E5E5EA", thickness: 1, margin: 20, lineStyle: "solid" },
  { type: "social_links", id: id("rs-sl1"), links: [{ platform: "instagram", url: "" }, { platform: "facebook", url: "" }], align: "center", size: 28 },
];

// ═══════════════════════════════════════════════════════════════════════════════
// CATALOGUE
// ═══════════════════════════════════════════════════════════════════════════════

export interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  category: "newsletter" | "promo" | "fidelite" | "evenement" | "saison" | "produit";
  emoji: string;
  accentColor: string;
  blocks: Block[];
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  // ── Newsletter ──────────────────────────────────────────────────────────────
  { id: "newsletter",     name: "Newsletter",           description: "Contenu éditorial Q&A + produits + réseaux",          category: "newsletter", emoji: "📰", accentColor: "#1C1C1E", blocks: PRESET_NEWSLETTER },

  // ── Promo ───────────────────────────────────────────────────────────────────
  { id: "promo-saison",   name: "Promo de saison",      description: "Hero + grille produits + bloc promo 2 col",           category: "promo",      emoji: "🏷️", accentColor: "#D4A0A0", blocks: PRESET_PROMO_SAISON },
  { id: "offre-promo",    name: "Vente flash",           description: "Hero sombre + code promo doré + urgence 48h",        category: "promo",      emoji: "⚡", accentColor: "#C9A84C", blocks: PRESET_OFFRE_PROMO },
  { id: "soldes-ete",     name: "Soldes d'été",          description: "Hero corail + grille produits + bloc promo estival",  category: "promo",      emoji: "☀️", accentColor: "#FF6B35", blocks: PRESET_SOLDES_ETE },
  { id: "soldes-hiver",   name: "Soldes d'hiver",        description: "Hero bleu nuit + grille + bloc promo hivernal",       category: "promo",      emoji: "❄️", accentColor: "#1B3A4B", blocks: PRESET_SOLDES_HIVER },

  // ── Fidélité ────────────────────────────────────────────────────────────────
  { id: "anniversaire",   name: "Anniversaire",          description: "Image ronde + texte chaud + 2 col + footer coloré",  category: "fidelite",   emoji: "🎂", accentColor: "#C2652A", blocks: PRESET_ANNIVERSAIRE },
  { id: "recompense",     name: "Récompense débloquée",  description: "Badge fidélité + image + célébration + CTA vert",    category: "fidelite",   emoji: "🎁", accentColor: "#15803D", blocks: PRESET_RECOMPENSE },
  { id: "bienvenue",      name: "Bienvenue programme",   description: "Image + liste avantages + CTA wallet + social",      category: "fidelite",   emoji: "🌟", accentColor: "#5865F2", blocks: PRESET_BIENVENUE },
  { id: "palier",         name: "Nouveau palier",         description: "Badge doré + célébration + avantages débloqués",    category: "fidelite",   emoji: "🏆", accentColor: "#C9A84C", blocks: PRESET_PALIER },
  { id: "reengagement",   name: "Réengagement",           description: "Ton personnel + offre de retour + code promo brun", category: "fidelite",   emoji: "💫", accentColor: "#8B3A0F", blocks: PRESET_REENGAGEMENT },

  // ── Événements ──────────────────────────────────────────────────────────────
  { id: "vente-privee",   name: "Vente privée",           description: "Hero noir + code VIP doré + invitation exclusive",  category: "evenement",  emoji: "🥂", accentColor: "#C9A84C", blocks: PRESET_VENTE_PRIVEE },
  { id: "ouverture",      name: "Grande ouverture",       description: "Hero festif + adresse + code inaugural + social",   category: "evenement",  emoji: "🎊", accentColor: "#C9A84C", blocks: PRESET_OUVERTURE },

  // ── Saisons ─────────────────────────────────────────────────────────────────
  { id: "noel",           name: "Noël",                   description: "Hero vert forêt + cadeaux produits + code fêtes",   category: "saison",     emoji: "🎄", accentColor: "#1D3D1F", blocks: PRESET_NOEL },
  { id: "saint-valentin", name: "Saint-Valentin",         description: "Image romantique + code rose + 2 col blush/prune", category: "saison",     emoji: "🌹", accentColor: "#C13A6A", blocks: PRESET_SAINT_VALENTIN },
  { id: "fete-meres",     name: "Fête des mères",         description: "Hero fleuri + promo soins + 2 col + footer vert",  category: "saison",     emoji: "🌸", accentColor: "#4A6741", blocks: PRESET_FETE_MERES },

  // ── Produit ─────────────────────────────────────────────────────────────────
  { id: "nouveau-produit",name: "Nouvelle collection",    description: "Focus produit épuré + grille 2 produits + CTA",     category: "produit",    emoji: "✨", accentColor: "#1C1C1E", blocks: PRESET_NOUVEAU_PRODUIT },
  { id: "retour-stock",   name: "Retour en stock",        description: "Alerte urgence + badge stock limité + CTA rouge",   category: "produit",    emoji: "🚨", accentColor: "#DC2626", blocks: PRESET_RETOUR_STOCK },
];

export const TEMPLATE_CATEGORIES: { id: TemplatePreset["category"]; label: string }[] = [
  { id: "newsletter", label: "Newsletter" },
  { id: "promo",      label: "Promotions" },
  { id: "fidelite",   label: "Fidélité" },
  { id: "evenement",  label: "Événements" },
  { id: "saison",     label: "Saisons" },
  { id: "produit",    label: "Produit" },
];
