/**
 * Définitions partagées de tous les segments clients.
 * Utilisé par la page Segments, le builder de campagnes, et l'endpoint estimate.
 */

export type SegmentGroup = "rfm" | "fidelite" | "engagement";

export interface SegmentDef {
  id: string;
  label: string;
  icon: string;
  description: string; // règle visible par la gérante
  group: SegmentGroup;
  badgeColor: string;  // couleur texte badge
  badgeBg: string;     // couleur fond badge
}

export const SEGMENT_DEFS: SegmentDef[] = [
  // ── RFM ──────────────────────────────────────────────────────────────────
  {
    id: "champions",
    label: "Champions",
    icon: "🏆",
    description: "≥ 5 visites · dernier achat < 30 j",
    group: "rfm",
    badgeColor: "#15803D",
    badgeBg: "#DCFCE7",
  },
  {
    id: "actifs",
    label: "Actifs réguliers",
    icon: "🔄",
    description: "≥ 3 visites · dernier achat < 60 j",
    group: "rfm",
    badgeColor: "#5865F2",
    badgeBg: "#EEF0FF",
  },
  {
    id: "nouveaux",
    label: "Nouveaux",
    icon: "🆕",
    description: "Inscrit depuis < 30 jours",
    group: "rfm",
    badgeColor: "#0284C7",
    badgeBg: "#E0F2FE",
  },
  {
    id: "a_risque",
    label: "En danger",
    icon: "⚠️",
    description: "Bons clients sans visite depuis 60–90 j",
    group: "rfm",
    badgeColor: "#C2410C",
    badgeBg: "#FFF7ED",
  },
  {
    id: "fantomes",
    label: "Fantômes",
    icon: "👻",
    description: "1 seul achat · absent depuis > 6 mois",
    group: "rfm",
    badgeColor: "#7C3AED",
    badgeBg: "#F5F3FF",
  },
  {
    id: "a_relancer",
    label: "À relancer",
    icon: "📩",
    description: "Aucune visite depuis 45–120 j",
    group: "rfm",
    badgeColor: "#B45309",
    badgeBg: "#FFFBEB",
  },
  {
    id: "perdus",
    label: "Perdus",
    icon: "💤",
    description: "Aucune visite depuis > 120 jours",
    group: "rfm",
    badgeColor: "#6B7280",
    badgeBg: "#F9FAFB",
  },
  // ── Parcours fidélité ────────────────────────────────────────────────────
  {
    id: "proches_graal",
    label: "Proches du Graal",
    icon: "🎯",
    description: "≥ 80 % des points vers la prochaine récompense",
    group: "fidelite",
    badgeColor: "#D97706",
    badgeBg: "#FFFBEB",
  },
  {
    id: "anniversaire_imminent",
    label: "Anniversaire J-7",
    icon: "🎂",
    description: "Anniversaire dans les 7 prochains jours",
    group: "fidelite",
    badgeColor: "#DB2777",
    badgeBg: "#FDF2F8",
  },
  // ── Engagement ────────────────────────────────────────────────────────────
  {
    id: "sans_wallet",
    label: "Sans Wallet",
    icon: "📲",
    description: "Inscrits mais carte non installée",
    group: "engagement",
    badgeColor: "#4B5563",
    badgeBg: "#F3F4F6",
  },
];

export const GROUP_META: Record<SegmentGroup, { label: string; description: string }> = {
  rfm: {
    label: "RFM — Récence · Fréquence",
    description: "Segmentation comportementale basée sur les habitudes d'achat",
  },
  fidelite: {
    label: "Parcours Fidélité",
    description: "Clients à animer autour de leur programme de points",
  },
  engagement: {
    label: "Engagement",
    description: "Canaux d'activation et comportement digital",
  },
};
