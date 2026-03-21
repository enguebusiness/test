/**
 * theme.config.ts
 * Point d'entrée unique pour la personnalisation White-Label.
 * Modifier ce fichier pour adapter l'app à un nouveau client.
 */

export interface ThemeConfig {
  shopName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  logoUrl: string | null;
  favicon: string | null;
  fontFamily: string;
  legalName: string;
  legalAddress: string;
  supportEmail: string;
  privacyPolicyUrl: string;
  rewardThreshold: number;
  rewardDiscountPct: number;
  visitCooldownHours: number;
  visitTags: string[];
  walletLogoText: string;
}

const theme: ThemeConfig = {
  // ─── Identité ────────────────────────────────────────────────────────────
  shopName: "Récurrence",
  tagline: "Votre fidélité récompensée",
  legalName: "Récurrence par Hooklab SAS",
  legalAddress: "Paris, France",
  supportEmail: "support@hooklab.fr",
  privacyPolicyUrl: "/politique-de-confidentialite",

  // ─── Couleurs (hex) ──────────────────────────────────────────────────────
  primaryColor: "#1a1a2e",   // Bleu nuit profond
  secondaryColor: "#e8c547", // Doré chaud
  accentColor: "#f0e6c8",    // Crème
  backgroundColor: "#fafaf8",
  textColor: "#1a1a2e",

  // ─── Typographie ─────────────────────────────────────────────────────────
  fontFamily: "'Inter', sans-serif",

  // ─── Médias ──────────────────────────────────────────────────────────────
  logoUrl: null,   // Remplacer par l'URL du logo hébergé
  favicon: null,

  // ─── Programme de fidélité ───────────────────────────────────────────────
  rewardThreshold: 10,         // Nombre de visites pour déclencher la remise
  rewardDiscountPct: 20,       // Pourcentage de remise
  visitCooldownHours: 3,       // Délai anti-fraude entre deux visites

  // ─── Tags de visite (personnalisables par commerce) ──────────────────────
  visitTags: [
    "Robe",
    "Haut",
    "Bas",
    "Accessoire",
    "Chaussures",
    "Veste / Manteau",
    "Lingerie",
    "Autre",
  ],

  // ─── Apple Wallet ────────────────────────────────────────────────────────
  walletLogoText: "Récurrence",
};

export default theme;
