/**
 * Définitions partagées de tous les segments clients.
 * Utilisé par la page Segments, le builder de campagnes, et l'endpoint estimate.
 */
import { UI_FEATURES } from "@/lib/ui-flags";

export type SegmentGroup = "rfm" | "fidelite" | "engagement" | "custom";

// ─── Custom Segment Conditions ──────────────────────────────────────────────

export type ConditionOp =
  | "visit_count_gte"     // ≥ N visites
  | "last_visit_lte_days" // dernier achat < N jours (client récent / actif)
  | "last_visit_gte_days" // dernier achat > N jours (inactif)
  | "created_lte_days"    // inscrit il y a < N jours (nouveau)
  | "points_gte"          // points ≥ N
  | "points_lte";         // points ≤ N

export interface CustomCondition {
  op: ConditionOp;
  value: number;
}

export interface CustomSegmentDef {
  id: string;          // UUID généré côté client
  label: string;
  icon: string;
  group: SegmentGroup;
  badgeColor: string;
  badgeBg: string;
  conditions: CustomCondition[];
  operator: "and" | "or"; // logique entre conditions
}

export const CONDITION_META: Record<ConditionOp, { label: string; unit: string; defaultValue: number }> = {
  visit_count_gte:     { label: "Nombre de visites ≥",      unit: "visites",    defaultValue: 3 },
  last_visit_lte_days: { label: "Dernier achat il y a <",   unit: "jours",      defaultValue: 30 },
  last_visit_gte_days: { label: "Absent depuis >",          unit: "jours",      defaultValue: 60 },
  created_lte_days:    { label: "Inscrit il y a <",         unit: "jours",      defaultValue: 30 },
  points_gte:          { label: "Points ≥",                 unit: "pts",        defaultValue: 50 },
  points_lte:          { label: "Points ≤",                 unit: "pts",        defaultValue: 100 },
};

export function conditionLabel(c: CustomCondition): string {
  const meta = CONDITION_META[c.op];
  return `${meta.label} ${c.value} ${meta.unit}`;
}

export const ICON_PRESETS = ["⭐", "🔥", "💎", "🎯", "📍", "🧲", "👑", "💼", "🌟", "🎪", "🛍️", "🏅", "🤝", "💡", "🎁"];
export const COLOR_PRESETS: { color: string; bg: string }[] = [
  { color: "#5865F2", bg: "#EEF0FF" },
  { color: "#15803D", bg: "#DCFCE7" },
  { color: "#D97706", bg: "#FFFBEB" },
  { color: "#DB2777", bg: "#FDF2F8" },
  { color: "#7C3AED", bg: "#F5F3FF" },
  { color: "#0284C7", bg: "#E0F2FE" },
  { color: "#C2410C", bg: "#FFF7ED" },
  { color: "#4B5563", bg: "#F3F4F6" },
];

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
  ...(UI_FEATURES.wallet ? [{
    id: "sans_wallet",
    label: "Sans Wallet",
    icon: "📲",
    description: "Inscrits mais carte non installée",
    group: "engagement" as SegmentGroup,
    badgeColor: "#4B5563",
    badgeBg: "#F3F4F6",
  }] : []),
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
  custom: {
    label: "Mes Segments",
    description: "Segments personnalisés définis par conditions",
  },
};
