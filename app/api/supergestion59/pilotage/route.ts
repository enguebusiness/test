import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { allShopIds, getDb } from "@/lib/db/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SegmentCounts {
  inactifs_60: number;
  inactifs_30: number;
  nouveaux: number;
  vip: number;
  proches_recompense: number;
  recent_appointments: number; // grooming : clients avec RDV dans les 14 derniers jours
}

export interface Recommendation {
  label: string;
  /** Valeur de segment RFM à passer au dispatch — null = pas d'action */
  segment: string | null;
  subject: string;
  urgency: "high" | "medium" | "low";
  reason: string;
}

export interface ShopPilotage {
  shopId: string;
  shopName: string;
  shopType: string;
  totalCustomers: number;
  segments: SegmentCounts;
  recentCampaigns: {
    id: string;
    name: string;
    sent_at: string | null;
    sent: number;
    opened: number;
  }[];
  recommendation: Recommendation;
  frequencyCap: number;
}

// ─── Logique de recommandation ────────────────────────────────────────────────

/**
 * Grooming : clients reviennent naturellement (obligation).
 * Priorité = ventes croisées produits (shampooing, brosses, accessoires).
 *
 * Retail : clients n'ont pas de raison intrinsèque de revenir.
 * Priorité = réengagement + programme fidélité.
 */
function getRecommendation(shopType: string, s: SegmentCounts): Recommendation {
  if (shopType === "grooming") {
    // Fenêtre post-RDV : meilleur moment pour proposer des produits
    if (s.recent_appointments >= 5) {
      return {
        label: `Ventes croisées pour ${s.recent_appointments} clients post-RDV`,
        segment: "actifs",
        subject: "Prenez soin de {petName} entre les séances",
        urgency: "high",
        reason: `${s.recent_appointments} clients ont eu un RDV ces 14 derniers jours — idéal pour proposer shampooing, brosses ou accessoires adaptés à leur animal`,
      };
    }
    if (s.vip >= 3) {
      return {
        label: `Sélection premium pour ${s.vip} clients fidèles`,
        segment: "champions",
        subject: "Une sélection de produits pour {petName}",
        urgency: "medium",
        reason: "Vos clients les plus fidèles sont réceptifs aux produits haut de gamme",
      };
    }
    if (s.nouveaux >= 3) {
      return {
        label: `Kit de bienvenue pour ${s.nouveaux} nouveaux clients`,
        segment: "nouveaux",
        subject: "Bienvenue ! Nos conseils pour prendre soin de {petName}",
        urgency: "medium",
        reason: `${s.nouveaux} nouveaux clients à fidéliser avec des conseils et produits personnalisés`,
      };
    }
    return {
      label: "Pas d'action prioritaire",
      segment: null,
      subject: "",
      urgency: "low",
      reason: "Pas assez de données récentes pour une recommandation ciblée",
    };
  }

  // ── Retail ────────────────────────────────────────────────────────────────
  if (s.inactifs_60 >= 10) {
    return {
      label: `Relancer ${s.inactifs_60} clients perdus`,
      segment: "fantomes",
      subject: "Vous nous manquez ! Une offre rien que pour vous",
      urgency: "high",
      reason: `${s.inactifs_60} clients sans visite depuis plus de 60 jours`,
    };
  }
  if (s.inactifs_30 >= 5) {
    return {
      label: `Réengager ${s.inactifs_30} clients à risque`,
      segment: "a_risque",
      subject: "On a pensé à vous",
      urgency: "high",
      reason: `${s.inactifs_30} clients inactifs depuis 30 à 60 jours — à contacter avant qu'ils ne partent`,
    };
  }
  if (s.proches_recompense >= 3) {
    return {
      label: `Déclencher ${s.proches_recompense} récompenses proches`,
      segment: "proches_graal",
      subject: "Votre récompense est presque là !",
      urgency: "medium",
      reason: `${s.proches_recompense} clients à moins de 25% de leur prochaine récompense`,
    };
  }
  if (s.nouveaux >= 3) {
    return {
      label: `Fidéliser ${s.nouveaux} nouveaux clients`,
      segment: "nouveaux",
      subject: "Bienvenue dans notre programme de fidélité",
      urgency: "medium",
      reason: `${s.nouveaux} nouveaux clients à intégrer dans le programme`,
    };
  }
  return {
    label: "Pas d'action prioritaire",
    segment: null,
    subject: "",
    urgency: "low",
    reason: "Tout va bien, revenez dans quelques jours",
  };
}

// ─── Aggrégation par boutique ─────────────────────────────────────────────────

function aggregateShop(shopId: string): ShopPilotage | null {
  try {
    const db = getDb(shopId);

    const shopRow = db
      .prepare("SELECT name, shop_type, frequency_cap_30d FROM shops WHERE id = ? LIMIT 1")
      .get(shopId) as { name: string; shop_type: string; frequency_cap_30d: number } | undefined;

    if (!shopRow) return null;

    const shopName = shopRow.name ?? shopId;
    const shopType = shopRow.shop_type ?? "retail";
    const frequencyCap = shopRow.frequency_cap_30d ?? 3;

    // Total clients avec email optin
    const { cnt: totalCustomers } = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1"
      )
      .get(shopId) as { cnt: number };

    // Inactifs 60j+ (ont visité au moins 2 fois)
    const { cnt: inactifs_60 } = db
      .prepare(
        `SELECT COUNT(DISTINCT c.id) as cnt FROM customers c
         WHERE c.shop_id = ? AND c.email IS NOT NULL AND c.optin_email = 1 AND c.visit_count > 1
         AND (SELECT MAX(v.created_at) FROM visits v WHERE v.customer_id = c.id AND v.shop_id = ?)
             < datetime('now', '-60 days')`
      )
      .get(shopId, shopId) as { cnt: number };

    // Inactifs 30-60j
    const { cnt: inactifs_30 } = db
      .prepare(
        `SELECT COUNT(DISTINCT c.id) as cnt FROM customers c
         WHERE c.shop_id = ? AND c.email IS NOT NULL AND c.optin_email = 1 AND c.visit_count > 1
         AND (SELECT MAX(v.created_at) FROM visits v WHERE v.customer_id = c.id AND v.shop_id = ?)
             BETWEEN datetime('now', '-60 days') AND datetime('now', '-30 days')`
      )
      .get(shopId, shopId) as { cnt: number };

    // Nouveaux (1 seule visite)
    const { cnt: nouveaux } = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND visit_count = 1"
      )
      .get(shopId) as { cnt: number };

    // VIP (5 visites ou plus)
    const { cnt: vip } = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND visit_count >= 5"
      )
      .get(shopId) as { cnt: number };

    // Proches récompense (retail)
    let proches_recompense = 0;
    if (shopType !== "grooming") {
      try {
        const reward = db
          .prepare(
            "SELECT points_required FROM loyalty_rewards WHERE shop_id = ? AND is_active = 1 LIMIT 1"
          )
          .get(shopId) as { points_required: number } | undefined;
        if (reward && reward.points_required > 0) {
          const threshold = Math.floor(reward.points_required * 0.75);
          const { cnt } = db
            .prepare(
              "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND points_balance >= ? AND points_balance < ?"
            )
            .get(shopId, threshold, reward.points_required) as { cnt: number };
          proches_recompense = cnt;
        }
      } catch {
        /* pas de table loyalty_rewards */
      }
    }

    // Grooming : clients avec RDV terminé dans les 14 derniers jours
    let recent_appointments = 0;
    if (shopType === "grooming") {
      try {
        const { cnt } = db
          .prepare(
            `SELECT COUNT(DISTINCT a.customer_id) as cnt FROM appointments a
             INNER JOIN customers c ON c.id = a.customer_id AND c.shop_id = ?
             WHERE a.shop_id = ? AND a.status = 'done'
               AND a.starts_at >= datetime('now', '-14 days')
               AND c.email IS NOT NULL AND c.optin_email = 1`
          )
          .get(shopId, shopId) as { cnt: number };
        recent_appointments = cnt;
      } catch {
        recent_appointments = 0;
      }
    }

    const segments: SegmentCounts = {
      inactifs_60,
      inactifs_30,
      nouveaux,
      vip,
      proches_recompense,
      recent_appointments,
    };

    // Dernières campagnes envoyées
    const recentCampaigns = db
      .prepare(
        `SELECT id, name, sent_at,
           COALESCE(CAST(json_extract(stats, '$.sent') AS INTEGER), 0)   as sent,
           COALESCE(CAST(json_extract(stats, '$.opened') AS INTEGER), 0) as opened
         FROM campaigns
         WHERE shop_id = ? AND status = 'sent'
         ORDER BY sent_at DESC LIMIT 3`
      )
      .all(shopId) as {
        id: string;
        name: string;
        sent_at: string | null;
        sent: number;
        opened: number;
      }[];

    const recommendation = getRecommendation(shopType, segments);

    return {
      shopId,
      shopName,
      shopType,
      totalCustomers,
      segments,
      recentCampaigns,
      recommendation,
      frequencyCap,
    };
  } catch (e) {
    console.error("[pilotage] aggregation error for shop", shopId, e);
    return null;
  }
}

// ─── Route ────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const urgencyOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };

  const results = allShopIds()
    .map(aggregateShop)
    .filter((s): s is ShopPilotage => s !== null)
    .sort((a, b) => {
      const diff =
        (urgencyOrder[a.recommendation.urgency] ?? 2) -
        (urgencyOrder[b.recommendation.urgency] ?? 2);
      if (diff !== 0) return diff;
      // À urgence égale : plus de clients inactifs en premier
      return (
        b.segments.inactifs_60 +
        b.segments.inactifs_30 -
        (a.segments.inactifs_60 + a.segments.inactifs_30)
      );
    });

  return NextResponse.json(results);
}
