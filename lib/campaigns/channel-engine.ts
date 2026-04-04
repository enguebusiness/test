/**
 * Moteur d'orchestration canal — décide automatiquement pour chaque client
 * s'il faut envoyer par email, Wallet, les deux, ou rien.
 *
 * 4 filtres dans l'ordre :
 * 1. Canal disponible (email valide ? wallet actif ?)
 * 2. Engagement réel (score email vs wallet)
 * 3. Type de message (riche → email, court → wallet)
 * 4. Frequency cap (pas de spam)
 */

// ── Types ──────────────────────────────────────────────────────────────────────

export interface CustomerChannelProfile {
  email: string | null;
  opted_in: boolean;
  unsubscribed_at: string | null;
  apple_push_token: string | null;
  google_wallet_object_id: string | null;
  score_email: number;          // 0-100
  score_wallet: number;         // 0-100
  preferred_channel: string | null;
  messages_7d: number;
  messages_30d: number;
  last_campaign_sent_at: string | null;
  last_visit_at: string | null;
}

export interface ShopChannelSettings {
  channel_auto_enabled: boolean;
  channel_fallback_hours: number;   // heures avant bascule vers le 2ème canal
  frequency_cap_7d: number;         // max messages sur 7 jours
  frequency_cap_30d: number;        // max messages sur 30 jours
  stop_on_purchase_days: number;    // stop relances si achat récent
}

export type MessageType =
  | "welcome"          // bienvenue
  | "birthday"         // anniversaire
  | "reengagement"     // relance inactivité
  | "reward-unlocked"  // récompense débloquée
  | "offer-expiring"   // offre expire bientôt
  | "points-expiring"  // points expirent
  | "tier-almost"      // palier presque atteint
  | "promotion"        // nouveauté / promo ponctuelle
  | "wallet-update";   // mise à jour wallet (solde points)

export interface ChannelDecision {
  channels: ("email" | "apple_wallet" | "google_wallet")[];
  reason: string;
  blocked: boolean;
  blockReason?: string;
}

// ── Message classification ─────────────────────────────────────────────────────

/** Messages riches → email en priorité */
const RICH_MESSAGES: MessageType[] = ["welcome", "birthday", "reengagement", "promotion"];

/** Messages courts → wallet en priorité */
const SHORT_MESSAGES: MessageType[] = ["reward-unlocked", "offer-expiring", "points-expiring", "tier-almost", "wallet-update"];

// ── Engine ──────────────────────────────────────────────────────────────────────

export function decideChannel(
  customer: CustomerChannelProfile,
  messageType: MessageType,
  settings: ShopChannelSettings,
): ChannelDecision {

  // ── Filtre 1 : Canaux disponibles ──────────────────────────────────────────
  const hasEmail = !!customer.email && customer.opted_in && !customer.unsubscribed_at;
  const hasWallet = !!customer.apple_push_token || !!customer.google_wallet_object_id;

  if (!hasEmail && !hasWallet) {
    return { channels: [], blocked: true, reason: "aucun canal", blockReason: "Ni email ni wallet disponible" };
  }

  // ── Filtre 4 : Frequency cap (vérifié en premier pour bloquer tôt) ─────────
  if (customer.messages_7d >= settings.frequency_cap_7d) {
    return { channels: [], blocked: true, reason: "cap 7j atteint", blockReason: `Déjà ${customer.messages_7d} messages en 7 jours (max ${settings.frequency_cap_7d})` };
  }
  if (customer.messages_30d >= settings.frequency_cap_30d) {
    return { channels: [], blocked: true, reason: "cap 30j atteint", blockReason: `Déjà ${customer.messages_30d} messages en 30 jours (max ${settings.frequency_cap_30d})` };
  }

  // ── Filtre : Stop si achat récent (anti-spam post-achat) ───────────────────
  if (settings.stop_on_purchase_days > 0 && customer.last_visit_at) {
    const daysSincePurchase = Math.floor((Date.now() - new Date(customer.last_visit_at).getTime()) / 86_400_000);
    if (daysSincePurchase <= settings.stop_on_purchase_days && messageType === "reengagement") {
      return { channels: [], blocked: true, reason: "achat récent", blockReason: `Achat il y a ${daysSincePurchase}j (stop ${settings.stop_on_purchase_days}j)` };
    }
  }

  // ── Mode manuel (auto désactivé) ───────────────────────────────────────────
  if (!settings.channel_auto_enabled) {
    const channels: ChannelDecision["channels"] = [];
    if (hasEmail) channels.push("email");
    if (customer.apple_push_token) channels.push("apple_wallet");
    if (customer.google_wallet_object_id) channels.push("google_wallet");
    return { channels, blocked: false, reason: "mode manuel — tous les canaux disponibles" };
  }

  // ── Filtre 2 + 3 : Engagement × Type de message ───────────────────────────
  const isRich = RICH_MESSAGES.includes(messageType);
  const isShort = SHORT_MESSAGES.includes(messageType);

  // Canal unique disponible → pas de choix
  if (hasEmail && !hasWallet) {
    return { channels: ["email"], blocked: false, reason: "email seul disponible" };
  }
  if (!hasEmail && hasWallet) {
    if (isRich) {
      // Message riche mais pas d'email → wallet quand même, mais suboptimal
      const walletChannels = buildWalletChannels(customer);
      return { channels: walletChannels, blocked: false, reason: "wallet seul — message riche adapté en court" };
    }
    const walletChannels = buildWalletChannels(customer);
    return { channels: walletChannels, blocked: false, reason: "wallet seul disponible" };
  }

  // ── Les deux canaux disponibles ────────────────────────────────────────────
  const emailEngaged = customer.score_email >= 40;
  const walletEngaged = customer.score_wallet >= 40;

  // wallet-update → toujours wallet uniquement
  if (messageType === "wallet-update") {
    return { channels: buildWalletChannels(customer), blocked: false, reason: "mise à jour wallet → wallet uniquement" };
  }

  // Messages riches → email en priorité
  if (isRich) {
    if (emailEngaged) {
      return { channels: ["email"], blocked: false, reason: `message riche + email engagé (score ${customer.score_email})` };
    }
    // Email pas engagé → wallet d'abord, email en fallback
    return {
      channels: buildWalletChannels(customer),
      blocked: false,
      reason: `message riche mais email peu lu (score ${customer.score_email}) → wallet d'abord`,
    };
  }

  // Messages courts → wallet en priorité
  if (isShort) {
    if (walletEngaged) {
      return { channels: buildWalletChannels(customer), blocked: false, reason: `message court + wallet engagé (score ${customer.score_wallet})` };
    }
    // Wallet pas engagé → email
    if (emailEngaged) {
      return { channels: ["email"], blocked: false, reason: `message court mais wallet peu utilisé → email` };
    }
    // Aucun canal engagé → wallet (moins intrusif)
    return { channels: buildWalletChannels(customer), blocked: false, reason: "aucun engagement fort → wallet (moins intrusif)" };
  }

  // Fallback : meilleur score
  if (customer.score_email >= customer.score_wallet) {
    return { channels: ["email"], blocked: false, reason: `score email (${customer.score_email}) ≥ wallet (${customer.score_wallet})` };
  }
  return { channels: buildWalletChannels(customer), blocked: false, reason: `score wallet (${customer.score_wallet}) > email (${customer.score_email})` };
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

function buildWalletChannels(customer: CustomerChannelProfile): ChannelDecision["channels"] {
  const channels: ChannelDecision["channels"] = [];
  if (customer.apple_push_token) channels.push("apple_wallet");
  if (customer.google_wallet_object_id) channels.push("google_wallet");
  return channels;
}

// ── Score recalculation ────────────────────────────────────────────────────────

/**
 * Recalcule le score d'engagement par canal.
 * Appelé après chaque envoi / ouverture / clic.
 * Score = récence × fréquence (0-100).
 */
export function recalculateScores(customer: {
  last_email_opened_at: string | null;
  last_email_clicked_at: string | null;
  last_wallet_viewed_at: string | null;
}): { score_email: number; score_wallet: number } {
  return {
    score_email: computeRecencyScore(customer.last_email_opened_at, customer.last_email_clicked_at),
    score_wallet: computeRecencyScore(customer.last_wallet_viewed_at, null),
  };
}

function computeRecencyScore(lastOpen: string | null, lastClick: string | null): number {
  if (!lastOpen && !lastClick) return 20; // aucune donnée → score neutre bas

  const now = Date.now();
  const openDays = lastOpen ? Math.floor((now - new Date(lastOpen).getTime()) / 86_400_000) : 999;
  const clickDays = lastClick ? Math.floor((now - new Date(lastClick).getTime()) / 86_400_000) : 999;
  const bestDays = Math.min(openDays, clickDays);

  // Score décroissant avec la récence
  if (bestDays <= 3) return 100;
  if (bestDays <= 7) return 85;
  if (bestDays <= 14) return 70;
  if (bestDays <= 30) return 55;
  if (bestDays <= 60) return 35;
  if (bestDays <= 90) return 20;
  return 10; // > 90 jours → quasi mort
}

// ── Batch decision for campaign sending ────────────────────────────────────────

export function decideChannelsForBatch(
  customers: CustomerChannelProfile[],
  messageType: MessageType,
  settings: ShopChannelSettings,
): Map<string, ChannelDecision> {
  const decisions = new Map<string, ChannelDecision>();
  for (const c of customers) {
    if (!c.email) continue;
    decisions.set(c.email, decideChannel(c, messageType, settings));
  }
  return decisions;
}
