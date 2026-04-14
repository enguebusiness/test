import { allShopIds, getDb } from "@/lib/db/client";
import { PilotageClient } from "./PilotageClient";
import type { ShopPilotage, SegmentCounts, Recommendation } from "./types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pilotage — SG59" };

// ─── Logique de recommandation ────────────────────────────────────────────────

function getRecommendation(shopType: string, s: SegmentCounts): Recommendation {
  if (shopType === "grooming") {
    // Grooming : clients reviennent naturellement → priorité = ventes croisées produits
    if (s.recent_appointments >= 5) {
      return {
        label: `Ventes croisées pour ${s.recent_appointments} clients post-RDV`,
        segment: "actifs",
        subject: "Prenez soin de {petName} entre les séances",
        urgency: "high",
        reason: `${s.recent_appointments} clients ont eu un RDV ces 14 derniers jours — proposer shampooing, brosses ou accessoires`,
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
    return { label: "Pas d'action prioritaire", segment: null, subject: "", urgency: "low", reason: "Pas assez de données récentes pour une recommandation ciblée" };
  }

  // Retail : les clients ne reviennent pas naturellement → priorité = réengagement
  if (s.inactifs_60 >= 10) {
    return { label: `Relancer ${s.inactifs_60} clients perdus`, segment: "fantomes", subject: "Vous nous manquez ! Une offre rien que pour vous", urgency: "high", reason: `${s.inactifs_60} clients sans visite depuis plus de 60 jours` };
  }
  if (s.inactifs_30 >= 5) {
    return { label: `Réengager ${s.inactifs_30} clients à risque`, segment: "a_risque", subject: "On a pensé à vous", urgency: "high", reason: `${s.inactifs_30} clients inactifs depuis 30 à 60 jours` };
  }
  if (s.proches_recompense >= 3) {
    return { label: `Déclencher ${s.proches_recompense} récompenses proches`, segment: "proches_graal", subject: "Votre récompense est presque là !", urgency: "medium", reason: `${s.proches_recompense} clients à moins de 25% de leur prochaine récompense` };
  }
  if (s.nouveaux >= 3) {
    return { label: `Fidéliser ${s.nouveaux} nouveaux clients`, segment: "nouveaux", subject: "Bienvenue dans notre programme de fidélité", urgency: "medium", reason: `${s.nouveaux} nouveaux clients à intégrer dans le programme` };
  }
  return { label: "Pas d'action prioritaire", segment: null, subject: "", urgency: "low", reason: "Tout va bien, revenez dans quelques jours" };
}

// ─── Aggrégation par boutique ─────────────────────────────────────────────────

function aggregateShop(shopId: string): ShopPilotage | null {
  try {
    const db = getDb(shopId);
    const shopRow = db
      .prepare("SELECT name, shop_type, frequency_cap_30d FROM shops WHERE id = ? LIMIT 1")
      .get(shopId) as { name: string; shop_type: string; frequency_cap_30d: number } | undefined;
    if (!shopRow) return null;

    const shopType = shopRow.shop_type ?? "retail";

    const { cnt: totalCustomers } = db
      .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1")
      .get(shopId) as { cnt: number };

    const { cnt: inactifs_60 } = db.prepare(
      `SELECT COUNT(DISTINCT c.id) as cnt FROM customers c
       WHERE c.shop_id = ? AND c.email IS NOT NULL AND c.optin_email = 1 AND c.visit_count > 1
       AND (SELECT MAX(v.created_at) FROM visits v WHERE v.customer_id = c.id AND v.shop_id = ?) < datetime('now', '-60 days')`
    ).get(shopId, shopId) as { cnt: number };

    const { cnt: inactifs_30 } = db.prepare(
      `SELECT COUNT(DISTINCT c.id) as cnt FROM customers c
       WHERE c.shop_id = ? AND c.email IS NOT NULL AND c.optin_email = 1 AND c.visit_count > 1
       AND (SELECT MAX(v.created_at) FROM visits v WHERE v.customer_id = c.id AND v.shop_id = ?)
           BETWEEN datetime('now', '-60 days') AND datetime('now', '-30 days')`
    ).get(shopId, shopId) as { cnt: number };

    const { cnt: nouveaux } = db
      .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND visit_count = 1")
      .get(shopId) as { cnt: number };

    const { cnt: vip } = db
      .prepare("SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND visit_count >= 5")
      .get(shopId) as { cnt: number };

    let proches_recompense = 0;
    if (shopType !== "grooming") {
      try {
        const reward = db.prepare("SELECT points_required FROM loyalty_rewards WHERE shop_id = ? AND is_active = 1 LIMIT 1")
          .get(shopId) as { points_required: number } | undefined;
        if (reward && reward.points_required > 0) {
          const threshold = Math.floor(reward.points_required * 0.75);
          const { cnt } = db.prepare(
            "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ? AND email IS NOT NULL AND optin_email = 1 AND points_balance >= ? AND points_balance < ?"
          ).get(shopId, threshold, reward.points_required) as { cnt: number };
          proches_recompense = cnt;
        }
      } catch { /* pas de table */ }
    }

    let recent_appointments = 0;
    if (shopType === "grooming") {
      try {
        const { cnt } = db.prepare(
          `SELECT COUNT(DISTINCT a.customer_id) as cnt FROM appointments a
           INNER JOIN customers c ON c.id = a.customer_id AND c.shop_id = ?
           WHERE a.shop_id = ? AND a.status = 'done'
             AND a.starts_at >= datetime('now', '-14 days')
             AND c.email IS NOT NULL AND c.optin_email = 1`
        ).get(shopId, shopId) as { cnt: number };
        recent_appointments = cnt;
      } catch { recent_appointments = 0; }
    }

    const segments: SegmentCounts = { inactifs_60, inactifs_30, nouveaux, vip, proches_recompense, recent_appointments };

    const recentCampaigns = db.prepare(
      `SELECT id, name, sent_at,
         COALESCE(CAST(json_extract(stats, '$.sent') AS INTEGER), 0)   as sent,
         COALESCE(CAST(json_extract(stats, '$.opened') AS INTEGER), 0) as opened
       FROM campaigns WHERE shop_id = ? AND status = 'sent'
       ORDER BY sent_at DESC LIMIT 3`
    ).all(shopId) as { id: string; name: string; sent_at: string | null; sent: number; opened: number }[];

    return {
      shopId,
      shopName: shopRow.name ?? shopId,
      shopType,
      totalCustomers,
      segments,
      recentCampaigns,
      recommendation: getRecommendation(shopType, segments),
      frequencyCap: shopRow.frequency_cap_30d ?? 3,
    };
  } catch (e) {
    console.error("[pilotage] error for shop", shopId, e);
    return null;
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PilotagePage() {
  const urgencyOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };

  const shops = allShopIds()
    .map(aggregateShop)
    .filter((s): s is ShopPilotage => s !== null)
    .sort((a, b) => {
      const diff = (urgencyOrder[a.recommendation.urgency] ?? 2) - (urgencyOrder[b.recommendation.urgency] ?? 2);
      if (diff !== 0) return diff;
      return (b.segments.inactifs_60 + b.segments.inactifs_30) - (a.segments.inactifs_60 + a.segments.inactifs_30);
    });

  return <PilotageClient initialShops={shops} />;
}
