import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { VisitCountBadge } from "@/components/admin/VisitCountBadge";
import { DeletionRequestButton } from "@/components/admin/DeletionRequestButton";
import { VoucherRedeemButton } from "./VoucherRedeemButton";
import { CustomerDeleteButton } from "./CustomerDeleteButton";
import { GroomingCustomerActions } from "./GroomingCustomerActions";
import { CustomerNameEdit } from "./CustomerNameEdit";
import { CustomerEmailEdit } from "./CustomerEmailEdit";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { ArrowLeft, Mail, Calendar, TrendingDown, MapPin, Dices, MessageCircle, Gift, Clock, CalendarCheck, Share2, Hash, Star, Wallet } from "lucide-react";
import Link from "next/link";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { VisitTimelineClient } from "./VisitTimelineClient";
import { PetsSection } from "./PetsSection";
import { CustomerNotesClient } from "./CustomerNotesClient";
import { LoyaltyPointsCard } from "./LoyaltyPointsCard";
import { UI_FEATURES } from "@/lib/ui-flags";
import { EmailBounceFlag } from "./EmailBounceFlag";

interface PageProps {
  params: Promise<{ customerId: string }>;
}

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "short", year: "numeric",
  }).format(new Date(iso));
}

function formatExpiry(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expiré";
  const days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  if (days === 1) return "Expire demain";
  if (days < 30) return `Expire dans ${days}j`;
  const months = Math.round(days / 30);
  return `Expire dans ${months} mois`;
}

function daysSince(iso: string | null | undefined): number | null {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
}

function computeVisitFrequency(visits: { created_at: string }[]): number | null {
  const sorted = [...visits].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  if (sorted.length < 2) return null;
  // Utiliser premier et dernier passage pour avoir l'intervalle moyen réel
  const first = new Date(sorted[0].created_at).getTime();
  const last  = new Date(sorted[sorted.length - 1].created_at).getTime();
  const days  = (last - first) / (24 * 60 * 60 * 1000) / (sorted.length - 1);
  const rounded = Math.round(days);
  return rounded >= 1 ? rounded : null;
}

// ─── Indice de Valeur ────────────────────────────────────────────────────────

const SPEND_WEIGHTS: Record<string, number> = {
  "<50": 1,
  "50-100": 2,
  "100-200": 4,
  "200+": 6,
};

function computeValueScore(visits: { spend_range: string | null }[]): number | null {
  const scored = visits.filter((v) => v.spend_range && SPEND_WEIGHTS[v.spend_range] !== undefined);
  if (scored.length === 0) return null;
  return scored.reduce((acc, v) => acc + SPEND_WEIGHTS[v.spend_range!], 0) / scored.length;
}

function valueTier(score: number): { label: string; color: string; bg: string; border: string } {
  if (score >= 4.5) return { label: "Ambassadrice", color: T.accent, bg: T.accentLight, border: "#C7CCFF" };
  if (score >= 2.5) return { label: "Précieuse", color: "#92610A", bg: "#FFF9E6", border: "#FDE68A" };
  return { label: "Flux", color: T.textTer, bg: "#F2F2F7", border: "#E5E5EA" };
}

function detectDecline(visits: { spend_range: string | null; created_at: string }[]): boolean {
  const scored = visits
    .filter((v) => v.spend_range && SPEND_WEIGHTS[v.spend_range] !== undefined)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  if (scored.length < 4) return false;
  const allAvg = scored.reduce((s, v) => s + SPEND_WEIGHTS[v.spend_range!], 0) / scored.length;
  const recentAvg = (SPEND_WEIGHTS[scored[0].spend_range!] + SPEND_WEIGHTS[scored[1].spend_range!]) / 2;
  return allAvg >= 3 && recentAvg <= 1.5;
}

function ValueScoreBar({ score }: { score: number }) {
  const pct = Math.round(((score - 1) / (6 - 1)) * 100);
  const tier = valueTier(score);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
          Indice de valeur
        </p>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-semibold"
          style={{ background: tier.bg, color: tier.color, border: `1px solid ${tier.border}` }}
        >
          {tier.label}
        </span>
      </div>
      <div className="relative">
        <div className="h-1.5 w-full rounded-full" style={{ background: "#F2F2F7" }} />
        <div
          className="absolute top-0 left-0 h-1.5 rounded-full transition-all"
          style={{ width: `${pct}%`, background: tier.color }}
        />
      </div>
      <div className="mt-1.5 flex justify-between">
        <span className="text-[11px]" style={{ color: "#D1D1D6" }}>Découverte</span>
        <span className="text-[11px]" style={{ color: "#D1D1D6" }}>Ambassadrice</span>
      </div>
    </div>
  );
}

const SPEND_LABEL_SHORT: Record<string, string> = { "<50": "<50€", "50-100": "50€", "100-200": "100€", "200+": "200€+" };

function SpendBarsChart({ visits }: { visits: { spend_range: string | null; amount_cents?: number | null; created_at: string }[] }) {
  const sorted = [...visits]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const last12 = sorted.slice(-12);
  if (last12.length < 2) return null;

  // Préférer amount_cents exact, sinon fallback sur midpoint de la tranche
  const SPEND_MID: Record<string, number> = { "<50": 2500, "50-100": 7500, "100-200": 15000, "200+": 25000 };
  const values = last12.map(v => {
    if (v.amount_cents && v.amount_cents > 0) return v.amount_cents;
    if (v.spend_range && SPEND_MID[v.spend_range]) return SPEND_MID[v.spend_range];
    return null;
  });
  const hasAny = values.some(v => v !== null);
  if (!hasAny) return null;

  const nonNull = values.filter((v): v is number => v !== null);
  const maxVal = Math.max(...nonNull, 1);
  const minVal = Math.min(...nonNull);
  const range = maxVal - minVal || 1;

  const W = 280, H = 72, PAD_X = 4, PAD_Y = 8;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;
  const n = last12.length;

  const xOf = (i: number) => PAD_X + (i / (n - 1)) * innerW;
  const yOf = (val: number) => PAD_Y + innerH - ((val - minVal) / range) * innerH;

  // Construire le chemin en ignorant les nulls
  const pts = last12.map((_, i) => values[i] !== null ? { x: xOf(i), y: yOf(values[i]!), val: values[i]! } : null);
  const segments: string[] = [];
  let pen = false;
  for (const p of pts) {
    if (!p) { pen = false; continue; }
    segments.push(pen ? `L${p.x.toFixed(1)},${p.y.toFixed(1)}` : `M${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    pen = true;
  }
  const pathD = segments.join(" ");

  // Zone remplie sous la courbe
  const firstPt = pts.find(p => p);
  const lastPt  = [...pts].reverse().find(p => p);
  const areaD = firstPt && lastPt
    ? `${pathD} L${lastPt.x.toFixed(1)},${(H - PAD_Y + 4).toFixed(1)} L${firstPt.x.toFixed(1)},${(H - PAD_Y + 4).toFixed(1)} Z`
    : "";

  const fmtEuros = (cents: number) =>
    (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
        Évolution du panier
      </p>
      <div className="relative" style={{ width: W, maxWidth: "100%" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5865F2" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#5865F2" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Zone */}
          {areaD && <path d={areaD} fill="url(#spendGrad)" />}
          {/* Ligne */}
          <path d={pathD} fill="none" stroke="#5865F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Points */}
          {pts.map((p, i) => p ? (
            <g key={i} className="group">
              <circle cx={p.x} cy={p.y} r={3.5} fill="#5865F2" />
              {/* Tooltip SVG */}
              <g style={{ opacity: 0 }} className="group-hover:opacity-100" transform={`translate(${p.x},${p.y - 22})`}>
                <rect x={-28} y={-10} width={56} height={18} rx={4} fill="#1C1C1E" />
                <text textAnchor="middle" dy="3" fontSize="10" fontWeight="700" fill="#FFFFFF">{fmtEuros(p.val)}</text>
              </g>
            </g>
          ) : null)}
        </svg>
      </div>
      <div className="mt-1 flex justify-between">
        <span className="text-[11px]" style={{ color: "#C7C7CC" }}>
          {last12.length < 12 ? "1ère visite" : `−${last12.length} visites`}
        </span>
        <span className="text-[11px]" style={{ color: "#C7C7CC" }}>Dernière</span>
      </div>
    </div>
  );
}

function TagRadar({ tagCounts }: { tagCounts: [string, number][] }) {
  if (tagCounts.length < 3) return null;
  const n = Math.min(tagCounts.length, 6);
  const top = tagCounts.slice(0, n);
  const maxCount = Math.max(...top.map(([, c]) => c), 1);
  const cx = 80, cy = 80, r = 52, labelR = r + 18;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (radius: number, i: number) => ({
    x: cx + radius * Math.cos(angle(i)),
    y: cy + radius * Math.sin(angle(i)),
  });
  const webLevels = [0.33, 0.66, 1].map((scale) =>
    top.map((_, i) => pt(r * scale, i)).map((p) => `${p.x},${p.y}`).join(" ")
  );
  const dataPolygon = top
    .map(([, count], i) => pt((count / maxCount) * r, i))
    .map((p) => `${p.x},${p.y}`)
    .join(" ");
  return (
    <svg viewBox="0 0 160 160" width={140} height={140} className="shrink-0">
      {webLevels.map((pts, l) => (
        <polygon key={l} points={pts} fill="none" stroke="#E5E5EA" strokeWidth="0.5" />
      ))}
      {top.map((_, i) => {
        const p = pt(r, i);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#E5E5EA" strokeWidth="0.5" />;
      })}
      <polygon points={dataPolygon} fill="rgba(88,101,242,0.1)" stroke="rgba(88,101,242,0.5)" strokeWidth="1" />
      {top.map(([label], i) => {
        const p = pt(labelR, i);
        const short = label.length > 9 ? label.slice(0, 9) + "…" : label;
        return (
          <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fontSize="7.5" fill={T.textTer}>
            {short}
          </text>
        );
      })}
    </svg>
  );
}

const SPEND_LABEL: Record<string, string> = {
  "<50": "< 50€", "50-100": "50–100€", "100-200": "100–200€", "200+": "200€+",
};

const SPEND_MID_VAL: Record<string, number> = { "<50": 35, "50-100": 75, "100-200": 150, "200+": 260 };
function parseSpendVal(range: string): number {
  if (SPEND_MID_VAL[range] !== undefined) return SPEND_MID_VAL[range];
  const n = parseFloat(range);
  return isNaN(n) ? 0 : n;
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default async function CustomerDetailPage({ params }: PageProps) {
  const { customerId } = await params;

  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Determine role
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  const role: string = adminUser ? "admin" : "seller";

  // Customer
  const customerRaw = db.prepare(
    "SELECT id, first_name, last_name, email, phone, visit_count, points_balance, opted_in, created_at, last_visit_at, unsubscribed_at, birth_month_day, apple_push_token, google_wallet_object_id, notes, welcome_email_sent_at, email_bounce_at, email_bounce_reason FROM customers WHERE id=? AND shop_id=?"
  ).get(customerId, shopId) as any;
  if (!customerRaw) notFound();
  const customer = decryptRow(customerRaw, key, ["first_name", "last_name", "email", "phone"]) as {
    id: string; first_name: string | null; last_name: string | null; email: string;
    phone: string | null; visit_count: number | null; points_balance: number | null; opted_in: boolean | null;
    created_at: string; last_visit_at: string | null; unsubscribed_at: string | null;
    birth_month_day: string | null; apple_push_token: string | null;
    google_wallet_object_id: string | null; notes: string | null;
    welcome_email_sent_at: string | null;
    email_bounce_at: string | null;
    email_bounce_reason: string | null;
  };

  // Shop
  const shopRow = db.prepare(
    "SELECT visit_tags, visit_reward_threshold, reward_type, reward_label, shop_type, loyalty_mode FROM shops WHERE id=?"
  ).get(shopId) as any;
  const shopData = shopRow as {
    visit_tags?: string | null; visit_reward_threshold?: number;
    reward_type?: "voucher_pct" | "gift"; reward_label?: string | null;
    shop_type?: string; loyalty_mode?: string;
  } | null;
  const isGrooming = shopData?.shop_type === "grooming";
  const loyaltyMode: "visits" | "points" = shopData?.loyalty_mode === "points" ? "points" : "visits";
  const rewardThreshold = shopData?.visit_reward_threshold ?? 10;

  // Visits
  const visitsRaw = db.prepare(
    "SELECT id, created_at, visit_count, tags, spend_range, amount_cents, added_by, store_location, refunded_amount, refunded_items FROM visits WHERE customer_id=? AND shop_id=? ORDER BY created_at DESC LIMIT 50"
  ).all(customerId, shopId) as any[];

  // POS transactions liées aux visites (pour les items détaillés)
  const posTransactionsRaw = db.prepare(
    "SELECT visit_id, amount_cents, currency, items, transacted_at FROM pos_transactions WHERE customer_id=? AND shop_id=? AND visit_id IS NOT NULL AND type='sale' ORDER BY transacted_at DESC LIMIT 100"
  ).all(customerId, shopId) as any[];
  const posTransactionsByVisit = new Map<string, { amount_cents: number; items: Array<{ name: string; quantity: number; price_cents: number; unit_price_cents?: number; base_cents?: number }> }>();
  for (const tx of posTransactionsRaw) {
    posTransactionsByVisit.set(tx.visit_id, {
      amount_cents: tx.amount_cents ?? 0,
      items: tx.items ? JSON.parse(tx.items) : [],
    });
  }

  const visits = visitsRaw.map(v => {
    const posTx = posTransactionsByVisit.get(v.id);
    return {
      ...v,
      tags: v.tags ? JSON.parse(v.tags) : null,
      refunded_items: v.refunded_items ? JSON.parse(v.refunded_items) : null,
      amount_cents: v.amount_cents ?? posTx?.amount_cents ?? null,
      pos_items: posTx?.items ?? null,
    };
  });

  // Visites "actives" : exclure les visites entièrement remboursées.
  // Une visite partiellement remboursée reste active — seuls les articles remboursés sont ignorés.
  const activeVisits = visits.filter(v => {
    if (!v.refunded_amount || v.refunded_amount <= 0) return true;
    // Partiel : au moins un tag non remboursé → toujours active
    const refSet = new Set((v.refunded_items as string[] | null ?? []).map((s: string) => s.toLowerCase()));
    const tags = (v.tags as string[] | null) ?? [];
    if (tags.length === 0) return false; // full refund sans tags
    return tags.some((t: string) => {
      const leaf = t.split(/\s*>\s*/).pop()?.trim().toLowerCase() ?? "";
      return !refSet.has(leaf);
    });
  });

  // Vouchers
  const vouchers = db.prepare(
    "SELECT id, code, discount_pct, expires_at, redeemed_at, issued_at, reward_label FROM vouchers WHERE customer_id=? AND shop_id=? ORDER BY issued_at DESC LIMIT 50"
  ).all(customerId, shopId) as any[];

  // Wheel spins
  const wheelSpins = db.prepare(
    "SELECT id, prize_label, prize_description, spun_at, redeemed_at, campaign_id FROM wheel_spins WHERE customer_id=? AND shop_id=? AND spun_at IS NOT NULL ORDER BY spun_at DESC LIMIT 50"
  ).all(customerId, shopId) as any[];

  // Pending deletion request
  const pendingReqRow = db.prepare(
    "SELECT COUNT(*) as cnt FROM deletion_requests WHERE customer_id=? AND shop_id=? AND status='pending'"
  ).get(customerId, shopId) as { cnt: number };
  const hasPendingDeletionRequest = (pendingReqRow?.cnt ?? 0) > 0;

  // Next appointment (grooming)
  const nextApptRaw = db.prepare(
    `SELECT a.id, a.starts_at, a.ends_at, a.service, p.name AS pet_name
     FROM appointments a
     LEFT JOIN pets p ON p.id = a.pet_id
     WHERE a.customer_id=? AND a.shop_id=? AND a.starts_at>=? AND a.status NOT IN ('cancelled','no_show')
     ORDER BY a.starts_at ASC LIMIT 1`
  ).get(customerId, shopId, new Date().toISOString()) as any;
  const nextAppt = nextApptRaw ? {
    id: nextApptRaw.id as string,
    starts_at: nextApptRaw.starts_at as string,
    ends_at: nextApptRaw.ends_at as string,
    service: nextApptRaw.service as string | null,
    pet: nextApptRaw.pet_name ? { name: nextApptRaw.pet_name as string } : null,
  } : null;

  // Referral code
  const referralRow = db.prepare(
    "SELECT code FROM referral_codes WHERE customer_id=? AND shop_id=? LIMIT 1"
  ).get(customerId, shopId) as { code: string } | undefined;
  const referralCode: string | null = referralRow?.code ?? null;

  // First pet name (grooming)
  const firstPetRow = db.prepare(
    "SELECT name FROM pets WHERE customer_id=? AND shop_id=? ORDER BY created_at ASC LIMIT 1"
  ).get(customerId, shopId) as { name: string } | undefined;
  const firstPetName: string | null = firstPetRow?.name ?? null;

  // Loyalty rewards
  const loyaltyRewards = db.prepare(
    "SELECT id, name, points_cost FROM loyalty_rewards WHERE shop_id=? AND active=1 ORDER BY points_cost ASC"
  ).all(shopId) as Array<{ id: string; name: string; points_cost: number }>;

  // Web push subscriptions
  const webPushCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM push_subscriptions WHERE customer_id=? AND shop_id=?"
  ).get(customerId, shopId) as { cnt: number })?.cnt ?? 0;

  // Bons anniversaire
  const birthdayVouchersRaw = db.prepare(
    "SELECT id, label, created_at, expires_at, used_at FROM birthday_vouchers WHERE shop_id=? AND customer_id=? ORDER BY created_at DESC"
  ).all(shopId, customerId) as Array<{ id: string; label: string; created_at: string; expires_at: string; used_at: string | null }>;

  // POS refunds
  const refundsRaw = db.prepare(
    "SELECT id, amount_cents, currency, transacted_at, items, type FROM pos_transactions WHERE customer_id=? AND shop_id=? AND type IN ('refund_full','refund_partial') ORDER BY transacted_at DESC LIMIT 20"
  ).all(customerId, shopId) as any[];
  const refunds = refundsRaw.map(r => ({
    ...r,
    items: r.items ? JSON.parse(r.items) : [],
  })) as Array<{ id: string; amount_cents: number; currency: string; transacted_at: string; items: { name: string }[]; type: string }>;

  const pointsBalance = customer.points_balance ?? 0;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  // visit_count vient du customer (denormalisé, déjà corrigé par processRefund)
  const currentVisitCount = customer.visit_count ?? 0;
  const now = new Date();
  const activeBirthdayVouchers  = birthdayVouchersRaw.filter(v => !v.used_at && new Date(v.expires_at) > now);
  const usedBirthdayVouchers    = birthdayVouchersRaw.filter(v => v.used_at);
  const expiredBirthdayVouchers = birthdayVouchersRaw.filter(v => !v.used_at && new Date(v.expires_at) <= now);
  const activeVouchers = vouchers.filter((v) => !v.redeemed_at && new Date(v.expires_at) > now);
  const redeemedVouchers = vouchers.filter((v) => v.redeemed_at).sort((a, b) => new Date(b.redeemed_at!).getTime() - new Date(a.redeemed_at!).getTime());
  const activeWheelPrizes = wheelSpins.filter((s) => !s.redeemed_at && new Date(s.spun_at!) > sevenDaysAgo);
  const usedWheelPrizes = wheelSpins.filter((s) => s.redeemed_at);
  const isPrestige = currentVisitCount >= 8;

  const absentDays = daysSince(customer.last_visit_at);
  const visitsToReward = rewardThreshold - (currentVisitCount % rewardThreshold);
  // Fréquence et stats basées sur les visites actives uniquement
  const visitFreqDays = computeVisitFrequency(activeVisits);

  const tagCount: Record<string, number> = {};
  for (const visit of activeVisits) {
    const refSet = new Set((visit.refunded_items as string[] | null ?? []).map((s: string) => s.toLowerCase()));
    for (const tag of (visit.tags as string[] | null) ?? []) {
      const parts = tag.split(/\s*>\s*/);
      const leaf = parts[parts.length - 1].trim();
      if (refSet.has(leaf.toLowerCase())) continue; // article remboursé — ne pas comptabiliser
      tagCount[leaf] = (tagCount[leaf] ?? 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 6) as [string, number][];

  const avgValueScore = computeValueScore(activeVisits);
  const hasDecline = detectDecline(activeVisits);

  const visitsWithSpend = activeVisits.filter((v) => v.spend_range);
  const avgBasket = visitsWithSpend.length > 0
    ? Math.round(visitsWithSpend.reduce((s, v) => s + parseSpendVal(v.spend_range!), 0) / visitsWithSpend.length)
    : null;

  const locationCount: Record<string, number> = {};
  for (const v of activeVisits) {
    const loc = (v as { store_location?: string | null }).store_location;
    if (loc) locationCount[loc] = (locationCount[loc] ?? 0) + 1;
  }
  const dominantCity = Object.entries(locationCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const SERVICES: Record<string, string> = {
    toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
    bain_seul: "Bain seul", coupe_seule: "Coupe seule", griffes: "Griffes", autre: "Autre",
  };

  return (
    <PageWrapper className="space-y-6">
      {/* Retour */}
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm transition-colors hover:opacity-70"
        style={{ color: T.textTer }}
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Clients
      </Link>

      {/* En-tête client */}
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
          style={isPrestige ? { background: "#FFF9E6", color: "#92610A" } : { background: T.accentLight, color: T.accent }}
        >
          {customerInitial(customer)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <CustomerNameEdit customerId={customer.id} firstName={customer.first_name} lastName={customer.last_name} />
            {isPrestige && (
              <span className="rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>
                PRESTIGE
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <CustomerEmailEdit customerId={customer.id} email={customer.email} />
            <span className="flex items-center gap-1 text-xs" style={{ color: T.textTer }}>
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Inscrit(e) {relativeTime(customer.created_at)}
            </span>
            {customer.birth_month_day && (
              <span className="flex items-center gap-1 text-xs" style={{ color: T.textTer }}>
                🎂 {customer.birth_month_day.split("-").reverse().join("/")}
              </span>
            )}
            {dominantCity && (
              <span className="flex items-center gap-1 text-xs" style={{ color: T.textTer }}>
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {dominantCity}
              </span>
            )}
          </div>
          <div className="mt-2 flex gap-1.5 flex-wrap">
            {customer.unsubscribed_at ? (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }}>
                Désinscrit(e) — n'envoie plus d'emails
              </span>
            ) : customer.opted_in ? (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#E8FAF0", color: "#15803D", border: "1px solid #BBF7D0" }}>
                Opt-in confirmé
              </span>
            ) : (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>
                Confirmation en attente
              </span>
            )}
            {!isGrooming && (
              customer.welcome_email_sent_at ? (
                <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#F0FDF4", color: "#15803D", border: "1px solid #BBF7D0" }}>
                  ✉ Bienvenue envoyé le {new Date(customer.welcome_email_sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              ) : (
                <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>
                  ⚠ Email de bienvenue non envoyé
                </span>
              )
            )}
            {customer.email_bounce_at && (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }}>
                ⚠ Email non délivré — {customer.email_bounce_reason ?? "bounce"}
              </span>
            )}
            {UI_FEATURES.wallet && customer.apple_push_token && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "#1C1C1E", color: "#fff" }}>
                <Wallet className="h-2.5 w-2.5" aria-hidden="true" />Apple Wallet
              </span>
            )}
            {UI_FEATURES.wallet && customer.google_wallet_object_id && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "#1A73E8", color: "#fff" }}>
                <Wallet className="h-2.5 w-2.5" aria-hidden="true" />Google Wallet
              </span>
            )}
            {UI_FEATURES.webPush && webPushCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFF" }}>
                🔔 Notifications web
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Signaux clés + CTAs ─────────────────────────────────── */}
      <div className="bento-card p-5 space-y-4">
        {/* Signaux */}
        <div className="flex flex-wrap gap-2">
          {absentDays !== null && absentDays > 0 && (
            <div
              className="flex items-center gap-1.5 rounded-xl px-3 py-2"
              style={absentDays > 60
                ? { background: "#FFF5F5", border: "1px solid #FECACA" }
                : absentDays > 30
                ? { background: "#FFF9E6", border: "1px solid #FDE68A" }
                : { background: "#F2F2F7", border: "1px solid #E5E5EA" }}
            >
              <Clock
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
                style={{ color: absentDays > 60 ? "#DC2626" : absentDays > 30 ? "#92610A" : T.textTer }}
              />
              <span
                className="text-xs font-semibold"
                style={{ color: absentDays > 60 ? "#DC2626" : absentDays > 30 ? "#92610A" : T.textSec }}
              >
                Absente depuis {absentDays}j
              </span>
            </div>
          )}

          {isGrooming && pointsBalance > 0 && (
            <div
              className="flex items-center gap-1.5 rounded-xl px-3 py-2"
              style={{ background: "#0B1120", border: "1px solid #1E3A5F" }}
            >
              <Star className="h-3.5 w-3.5 shrink-0" style={{ color: "#FBBF24" }} />
              <span className="text-xs font-semibold" style={{ color: "#FBBF24" }}>
                {pointsBalance} pts fidélité
              </span>
              {loyaltyRewards.length > 0 && (() => {
                const next = loyaltyRewards.find(r => r.points_cost > pointsBalance);
                return next ? (
                  <span className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                    · encore {next.points_cost - pointsBalance} pour {next.name.replace(/^\p{Emoji_Presentation}\s*/u, "")}
                  </span>
                ) : (
                  <span className="text-xs" style={{ color: "#4ADE80" }}>· récompense disponible !</span>
                );
              })()}
            </div>
          )}
          {!isGrooming && loyaltyMode === "visits" && currentVisitCount > 0 && visitsToReward < rewardThreshold && (
            <div
              className="flex items-center gap-1.5 rounded-xl px-3 py-2"
              style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}
            >
              <Gift className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: T.accent }} />
              <span className="text-xs font-semibold" style={{ color: T.accent }}>
                {visitsToReward === 1
                  ? "Plus qu'1 visite pour la récompense !"
                  : `${visitsToReward} visites avant la récompense`}
              </span>
            </div>
          )}

          {visitFreqDays !== null && (
            <div
              className="flex items-center gap-1.5 rounded-xl px-3 py-2"
              style={{ background: "#F2F2F7", border: "1px solid #E5E5EA" }}
            >
              <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: T.textTer }} />
              <span className="text-xs font-semibold" style={{ color: T.textSec }}>
                Revient tous les ~{visitFreqDays}j
              </span>
            </div>
          )}
        </div>

        {/* Prochain RDV */}
        {nextAppt && (
          <div
            className="flex items-center gap-3 rounded-xl px-3 py-2.5"
            style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}
          >
            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: "#15803D" }} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold" style={{ color: "#15803D" }}>
                Prochain RDV —{" "}
                {new Date(nextAppt.starts_at).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                {" "}à{" "}
                {new Date(nextAppt.starts_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              </p>
              {(nextAppt.service || nextAppt.pet) && (
                <p className="text-xs mt-0.5" style={{ color: "#16A34A" }}>
                  {[nextAppt.pet?.name, nextAppt.service ? SERVICES[nextAppt.service] ?? nextAppt.service : null].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            <Link
              href="/admin/agenda"
              className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
              style={{ background: "#15803D", color: "#fff" }}
            >
              Agenda
            </Link>
          </div>
        )}

        {/* CTAs */}
        {isGrooming ? (
          <GroomingCustomerActions
            customerId={customerId}
            customerName={formatCustomerName(customer)}
            petName={firstPetName ?? undefined}
            referralCode={referralCode}
            isAdmin={role === "admin"}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/campagnes?customer=${customerId}`}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all hover:opacity-80"
              style={{ background: T.accentLight, color: T.accent, border: `1px solid #C7CCFF` }}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Envoyer un message
            </Link>
            <Link
              href={`/admin/custom-promos?customerId=${customerId}`}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all hover:opacity-80"
              style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}
            >
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              Créer un bon sur-mesure
            </Link>
            {referralCode && (
              <div
                className="flex items-center gap-1.5 rounded-xl px-3 py-2"
                style={{ background: "#FAF0FF", border: "1px solid #E9D5FF" }}
              >
                <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" style={{ color: "#9333EA" }} />
                <span className="text-xs font-semibold" style={{ color: "#6B21A8" }}>Code parrainage :</span>
                <span className="text-xs font-mono font-bold" style={{ color: "#9333EA" }}>{referralCode}</span>
              </div>
            )}
            <EmailBounceFlag customerId={customerId} hasBounce={!!customer.email_bounce_at} />
          </div>
        )}
      </div>

      {/* Notes libres */}
      <CustomerNotesClient
        customerId={customerId}
        initialNotes={customer.notes ?? null}
      />

      {/* Animaux — toilettage uniquement */}
      {isGrooming && (
        <div className="bento-card p-5">
          <PetsSection customerId={customerId} />
        </div>
      )}

      {/* Compteur visites / Points fidélité */}
      <div className={`grid gap-4 ${!isGrooming && topTags.length >= 1 ? "lg:grid-cols-2" : ""}`}>
        <div>
          {(isGrooming || loyaltyMode === "points") && loyaltyRewards.length > 0 ? (
            <LoyaltyPointsCard
              customerId={customerId}
              initialBalance={pointsBalance}
              visitCount={currentVisitCount}
              rewards={loyaltyRewards}
              loyaltyMode={loyaltyMode}
            />
          ) : (
            <div className="bento-card p-5">
              <VisitCountBadge count={currentVisitCount} />
            </div>
          )}
        </div>

        {!isGrooming && topTags.length >= 1 && (
          <div className="bento-card p-5">
            <p className="text-sm font-semibold mb-4" style={{ color: T.text }}>Préférences style</p>
            <div className="flex items-center gap-4">
              <TagRadar tagCounts={topTags} />
              <div className="flex flex-col gap-2 min-w-0">
                {topTags.map(([tag, count]) => (
                  <div key={tag} className="flex items-center gap-2 text-xs">
                    <span className="truncate" style={{ color: T.textSec }}>{tag}</span>
                    <span className="ml-auto tabular-nums shrink-0" style={{ color: T.textQ }}>×{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Panier moyen — retail uniquement */}
      {!isGrooming && avgBasket !== null && (
        <div className="bento-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Panier moyen</p>
            <p className="text-xs mt-0.5" style={{ color: T.textQ }}>{visitsWithSpend.length} visite{visitsWithSpend.length > 1 ? "s" : ""} tracée{visitsWithSpend.length > 1 ? "s" : ""}</p>
          </div>
          <p className="text-3xl font-black tabular-nums leading-tight mt-1" style={{ color: T.text }}>{avgBasket}€</p>
          <div style={{ borderTop: "1px solid #F2F2F7" }} className="pt-4 mt-4">
            <SpendBarsChart visits={visits} />
          </div>
        </div>
      )}

      {/* Alerte baisse de régime — retail uniquement */}
      {!isGrooming && hasDecline && (
        <div
          className="flex items-start gap-3 rounded-2xl p-4"
          style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
        >
          <TrendingDown className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" style={{ color: "#FF9500" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#92610A" }}>Baisse de régime détectée</p>
            <p className="mt-0.5 text-xs" style={{ color: "#B45309" }}>
              Les 2 derniers passages sont inférieurs à la moyenne historique. Un geste attentionné pourrait être bienvenu.
            </p>
          </div>
        </div>
      )}

      {/* Bons anniversaire */}
      {birthdayVouchersRaw.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Bons anniversaire</p>
          <div className="space-y-2">
            {activeBirthdayVouchers.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#FFF0F6", border: "1px solid #FFBDD8" }}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#BE185D" }}>🎂 {v.label}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#DB2777" }}>
                    Valable jusqu'au {new Date(v.expires_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: "#FCE7F3", color: "#BE185D", border: "1px solid #FFBDD8" }}>Actif</span>
              </div>
            ))}
            {expiredBirthdayVouchers.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#F9FAFB", border: "1px solid #E5E7EB" }}>
                <div>
                  <p className="text-sm line-through" style={{ color: T.textTer }}>🎂 {v.label}</p>
                  <p className="text-xs" style={{ color: T.textTer }}>
                    Expiré le {new Date(v.expires_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "#FFF9E6", color: "#92610A", border: "1px solid #FDE68A" }}>Non utilisé</span>
              </div>
            ))}
            {usedBirthdayVouchers.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#F9FAFB", border: "1px solid #E5E7EB" }}>
                <div>
                  <p className="text-sm line-through" style={{ color: T.textTer }}>🎂 {v.label}</p>
                  <p className="text-xs" style={{ color: T.textTer }}>
                    Utilisé le {new Date(v.used_at!).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <span className="rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: "#F2F2F7", color: T.textQ }}>Utilisé</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bons actifs */}
      {activeVouchers.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Bons actifs</p>
          <div className="space-y-2">
            {activeVouchers.map((voucher) => (
              <div key={voucher.id} className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#92610A" }}>
                    {voucher.reward_label
                      ? voucher.reward_label
                      : voucher.discount_pct > 0
                        ? `-${voucher.discount_pct}%`
                        : "Récompense"}
                    {voucher.code ? ` — ${voucher.code}` : ""}
                  </p>
                  <p className="text-xs" style={{ color: "#B45309" }}>{formatExpiry(voucher.expires_at)}</p>
                </div>
                <VoucherRedeemButton voucherId={voucher.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lots roue de la fortune — actifs */}
      {activeWheelPrizes.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Lots roue — actifs</p>
          <div className="space-y-2">
            {activeWheelPrizes.map((spin) => {
              const expiresAt = new Date(new Date(spin.spun_at!).getTime() + 7 * 86_400_000);
              return (
                <div key={spin.id} className="flex items-center justify-between rounded-2xl px-4 py-3" style={{ background: "#FAF0FF", border: "1px solid #E9D5FF" }}>
                  <div className="flex items-center gap-3 min-w-0">
                    <Dices className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: "#9333EA" }} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "#6B21A8" }}>{spin.prize_label ?? "Lot gagné"}</p>
                      {spin.prize_description && <p className="text-xs truncate" style={{ color: "#A855F7" }}>{spin.prize_description}</p>}
                      <p className="text-xs" style={{ color: "#C084FC" }}>
                        Expire le {expiresAt.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bons utilisés */}
      {redeemedVouchers.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Bons utilisés</p>
          <div className="bento-card overflow-hidden">
            {redeemedVouchers.map((voucher, idx) => (
              <div key={voucher.id} className="flex items-center justify-between px-4 py-3" style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                <div>
                  <p className="text-sm line-through" style={{ color: T.textQ }}>
                    {voucher.reward_label ? voucher.reward_label : voucher.discount_pct > 0 ? `-${voucher.discount_pct}%` : "Récompense"}
                  </p>
                  <p className="text-xs" style={{ color: T.textQ }}>
                    Utilisé le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(voucher.redeemed_at!))}
                  </p>
                </div>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: "#F2F2F7", color: T.textQ }}>Utilisé</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Remboursements POS */}
      {refunds.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Remboursements</p>
          <div className="bento-card overflow-hidden">
            {refunds.map((r, idx) => {
              const amount = (r.amount_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: r.currency ?? "EUR" });
              const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(r.transacted_at));
              const label = r.items?.[0]?.name ?? "Remboursement";
              const pointsDeducted = loyaltyMode === "points" ? Math.floor(r.amount_cents / 100) : null;
              return (
                <div key={r.id} className="flex items-center justify-between px-4 py-3" style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                  <div>
                    <p className="text-sm font-medium" style={{ color: T.text }}>{label}</p>
                    <p className="text-xs" style={{ color: T.textQ }}>{date}{pointsDeducted ? ` · -${pointsDeducted} pts` : ""}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold" style={{ color: "#FF3B30" }}>-{amount}</p>
                    <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: "#FFF1F0", color: "#FF3B30" }}>Remboursé</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lots roue — utilisés */}
      {usedWheelPrizes.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Lots roue — utilisés</p>
          <div className="bento-card overflow-hidden">
            {usedWheelPrizes.map((spin, idx) => (
              <div key={spin.id} className="flex items-center justify-between px-4 py-3" style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}>
                <div className="flex items-center gap-3 min-w-0">
                  <Dices className="h-4 w-4 shrink-0" aria-hidden="true" style={{ color: T.textQ }} />
                  <div>
                    <p className="text-sm line-through" style={{ color: T.textQ }}>{spin.prize_label ?? "Lot"}</p>
                    <p className="text-xs" style={{ color: T.textQ }}>
                      Utilisé le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(spin.redeemed_at!))}
                    </p>
                  </div>
                </div>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: "#F2F2F7", color: T.textQ }}>Utilisé</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Demande de suppression (vendeur) */}
      {role === "seller" && (
        <div className="pt-2">
          <DeletionRequestButton
            customerId={customer.id}
            customerName={formatCustomerName(customer)}
            hasPendingRequest={hasPendingDeletionRequest}
          />
        </div>
      )}

      {/* Suppression directe (admin, retail uniquement) */}
      {role === "admin" && !isGrooming && (
        <div className="pt-2" style={{ borderTop: "1px solid #F2F2F7" }}>
          <CustomerDeleteButton
            customerId={customer.id}
            customerName={formatCustomerName(customer)}
          />
        </div>
      )}

      {/* Timeline visites */}
      {(customer.visit_count ?? 0) > 0 && (
        <VisitTimelineClient
          customerId={customerId}
          initialVisits={visits}
          initialTotal={customer.visit_count ?? visits.length}
          initialHasMore={visits.length === 50 && (customer.visit_count ?? 0) > 50}
          isGrooming={isGrooming}
        />
      )}
    </PageWrapper>
  );
}
