import { notFound } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { VisitCountBadge } from "@/components/admin/VisitCountBadge";
import { DeletionRequestButton } from "@/components/admin/DeletionRequestButton";
import { VoucherRedeemButton } from "./VoucherRedeemButton";
import { formatCustomerName, customerInitial } from "@/lib/utils";
import { ArrowLeft, Mail, Calendar, TrendingDown, MapPin } from "lucide-react";
import Link from "next/link";

interface PageProps {
  params: Promise<{ customerId: string }>;
}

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
    day: "numeric",
    month: "short",
    year: "numeric",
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

function valueTier(score: number): { label: string; color: string; bg: string } {
  if (score >= 4.5) return { label: "Ambassadrice", color: "rgba(229,229,229,0.85)", bg: "rgba(229,229,229,0.1)" };
  if (score >= 2.5) return { label: "Précieuse", color: "rgba(234,179,8,0.85)", bg: "rgba(234,179,8,0.08)" };
  return { label: "Flux", color: "rgba(147,197,253,0.7)", bg: "rgba(147,197,253,0.06)" };
}

function detectDecline(visits: { spend_range: string | null; created_at: string }[]): boolean {
  const scored = visits
    .filter((v) => v.spend_range && SPEND_WEIGHTS[v.spend_range] !== undefined)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  if (scored.length < 4) return false;
  const allAvg = scored.reduce((s, v) => s + SPEND_WEIGHTS[v.spend_range!], 0) / scored.length;
  const recentAvg =
    (SPEND_WEIGHTS[scored[0].spend_range!] + SPEND_WEIGHTS[scored[1].spend_range!]) / 2;
  return allAvg >= 3 && recentAvg <= 1.5;
}

// Barre mince Découverte → Ambassadrice avec curseur ◆
function ValueScoreBar({ score }: { score: number }) {
  const pct = Math.round(((score - 1) / (6 - 1)) * 100);
  const tier = valueTier(score);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
          Indice de valeur
        </p>
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
          style={{ background: tier.bg, color: tier.color, border: `0.5px solid ${tier.color.replace("0.85", "0.25").replace("0.7", "0.2")}` }}
        >
          {tier.label}
        </span>
      </div>
      <div className="relative">
        <div
          className="h-px w-full rounded-full"
          style={{ background: "rgba(229,229,229,0.12)" }}
        />
        {/* Curseur diamant */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-[10px] leading-none"
          style={{ left: `${pct}%`, color: tier.color }}
        >
          ◆
        </div>
      </div>
      <div className="mt-1.5 flex justify-between">
        <span className="text-[9px] text-white/20">Découverte</span>
        <span className="text-[9px] text-white/20">Ambassadrice</span>
      </div>
    </div>
  );
}

// Mini graphique en barres (10 dernières visites)
function SpendBarsChart({ visits }: { visits: { spend_range: string | null }[] }) {
  const last10 = visits.slice(0, 10).reverse();
  if (last10.length === 0) return null;
  return (
    <div>
      <p className="mb-3 text-[10px] font-medium uppercase tracking-widest text-white/30">
        Évolution du panier
      </p>
      <div className="flex items-end gap-1 h-8">
        {last10.map((v, i) => {
          const w = v.spend_range ? SPEND_WEIGHTS[v.spend_range] ?? 0 : 0;
          const heightPct = w > 0 ? (w / 6) * 100 : 10;
          const opacity = w === 6 ? 0.65 : w === 4 ? 0.45 : w === 2 ? 0.3 : w === 1 ? 0.2 : 0.07;
          return (
            <div
              key={i}
              className="flex-1 rounded-sm transition-all"
              style={{
                height: `${heightPct}%`,
                background: `rgba(229,229,229,${opacity})`,
                minHeight: "2px",
              }}
            />
          );
        })}
        {/* Remplir jusqu'à 10 si moins de visites */}
        {Array.from({ length: Math.max(0, 10 - last10.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="flex-1 rounded-sm"
            style={{ height: "10%", background: "rgba(229,229,229,0.04)", minHeight: "2px" }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between">
        <span className="text-[9px] text-white/15">
          {last10.length < 10 ? "1ère visite" : "-10 visites"}
        </span>
        <span className="text-[9px] text-white/15">Dernière</span>
      </div>
    </div>
  );
}

// ─── Radar chart (tag preferences) ─────────────────────────────────────────

function TagRadar({ tagCounts }: { tagCounts: [string, number][] }) {
  if (tagCounts.length < 3) return null;

  const n = Math.min(tagCounts.length, 6);
  const top = tagCounts.slice(0, n);
  const maxCount = Math.max(...top.map(([, c]) => c), 1);

  const cx = 80;
  const cy = 80;
  const r = 52;
  const labelR = r + 18;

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
      {/* Web rings */}
      {webLevels.map((pts, l) => (
        <polygon
          key={l}
          points={pts}
          fill="none"
          stroke="rgba(229,229,229,0.07)"
          strokeWidth="0.5"
        />
      ))}
      {/* Axes */}
      {top.map((_, i) => {
        const p = pt(r, i);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(229,229,229,0.07)"
            strokeWidth="0.5"
          />
        );
      })}
      {/* Data polygon */}
      <polygon
        points={dataPolygon}
        fill="rgba(229,229,229,0.07)"
        stroke="rgba(229,229,229,0.35)"
        strokeWidth="1"
      />
      {/* Labels */}
      {top.map(([label], i) => {
        const p = pt(labelR, i);
        const short = label.length > 9 ? label.slice(0, 9) + "…" : label;
        return (
          <text
            key={i}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="7.5"
            fill="rgba(229,229,229,0.4)"
          >
            {short}
          </text>
        );
      })}
    </svg>
  );
}

// ─── Visit timeline ─────────────────────────────────────────────────────────

const SPEND_LABEL: Record<string, string> = {
  "<50": "< 50€",
  "50-100": "50–100€",
  "100-200": "100–200€",
  "200+": "200€+",
};

function VisitTimeline({ visits }: { visits: any[] }) {
  return (
    <div className="space-y-0">
      {visits.map((visit, idx) => (
        <div key={visit.id} className="flex gap-3 relative">
          {/* Vertical line between dots */}
          {idx < visits.length - 1 && (
            <div
              className="absolute left-[13px] top-7 w-px"
              style={{
                height: "calc(100% - 4px)",
                background: "rgba(229,229,229,0.07)",
              }}
            />
          )}
          {/* Dot */}
          <div
            className="relative z-10 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-medium"
            style={{
              background: "rgba(229,229,229,0.06)",
              color: "rgba(229,229,229,0.4)",
              border: "0.5px solid rgba(229,229,229,0.1)",
            }}
          >
            {visit.visit_count}
          </div>
          {/* Content */}
          <div className="pb-4 pt-1 min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm text-white/60">Visite n°{visit.visit_count}</p>
              <p className="text-xs text-white/25 shrink-0">{relativeTime(visit.created_at)}</p>
            </div>
            <div className="mt-0.5 flex items-center gap-2 flex-wrap">
              {visit.tags?.length > 0 && (
                <p className="text-xs text-white/30 truncate">{visit.tags.join(", ")}</p>
              )}
              {visit.spend_range && (
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] font-medium"
                  style={{
                    background: "rgba(234,179,8,0.07)",
                    color: "rgba(234,179,8,0.6)",
                    border: "0.5px solid rgba(234,179,8,0.15)",
                  }}
                >
                  {SPEND_LABEL[visit.spend_range] ?? visit.spend_range}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default async function CustomerDetailPage({ params }: PageProps) {
  const { customerId } = await params;
  const shopId = await getShopId();
  if (!shopId) return null;

  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as string;

  const admin = getSupabaseAdminClient();
  const [customerRes, visitsRes, vouchersRes, pendingReqRes, shopRes] = await Promise.all([
    admin.from("customers").select("*").eq("id", customerId).eq("shop_id", shopId).single(),
    admin
      .from("visits")
      .select("*")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false }),
    admin
      .from("vouchers")
      .select("*")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("issued_at", { ascending: false }),
    admin
      .from("deletion_requests")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .eq("status", "pending"),
    admin
      .from("shops")
      .select("visit_tags, visit_reward_threshold, reward_type, reward_label")
      .eq("id", shopId)
      .single(),
  ]);

  if (customerRes.error || !customerRes.data) notFound();

  const customer = customerRes.data;
  const shopData = shopRes.data as {
    visit_tags?: string[];
    visit_reward_threshold?: number;
    reward_type?: "voucher_pct" | "gift";
    reward_label?: string | null;
  } | null;
  const rewardType = shopData?.reward_type ?? "voucher_pct";
  const rewardLabel = shopData?.reward_label ?? null;
  const visits = visitsRes.data ?? [];
  const vouchers = vouchersRes.data ?? [];
  const currentVisitCount =
    visits.length > 0 ? Math.max(...visits.map((v) => v.visit_count)) : 0;
  const activeVouchers = vouchers.filter(
    (v) => !v.redeemed_at && new Date(v.expires_at) > new Date()
  );
  const redeemedVouchers = vouchers
    .filter((v) => v.redeemed_at)
    .sort((a, b) => new Date(b.redeemed_at!).getTime() - new Date(a.redeemed_at!).getTime());
  const hasPendingDeletionRequest = (pendingReqRes.count ?? 0) > 0;
  const isPrestige = (customer.visit_count ?? 0) >= 8;

  // Compute tag counts for radar — nom feuille uniquement
  const tagCount: Record<string, number> = {};
  for (const visit of visits) {
    for (const tag of (visit.tags as string[] | null) ?? []) {
      const parts = tag.split(/\s*>\s*/);
      const leaf = parts[parts.length - 1].trim();
      tagCount[leaf] = (tagCount[leaf] ?? 0) + 1;
    }
  }
  const topTags = Object.entries(tagCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6) as [string, number][];

  // Compute value score
  const avgValueScore = computeValueScore(visits);
  const hasDecline = detectDecline(visits);

  // Ville principale : store_location majoritaire dans les visites
  const locationCount: Record<string, number> = {};
  for (const v of visits) {
    const loc = (v as { store_location?: string | null }).store_location;
    if (loc) locationCount[loc] = (locationCount[loc] ?? 0) + 1;
  }
  const dominantCity = Object.entries(locationCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Retour */}
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-white/35 hover:text-white/60 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Clients
      </Link>

      {/* En-tête client */}
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
          style={{
            background: isPrestige ? "rgba(229,229,229,0.12)" : "rgba(229,229,229,0.07)",
            color: isPrestige ? "rgba(229,229,229,0.8)" : "rgba(229,229,229,0.45)",
          }}
        >
          {customerInitial(customer)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-semibold text-white">
              {formatCustomerName(customer)}
            </h1>
            {isPrestige && (
              <span
                className="rounded px-1.5 py-0.5 text-[9px] font-medium tracking-wide"
                style={{
                  background: "rgba(229,229,229,0.07)",
                  color: "rgba(229,229,229,0.5)",
                  border: "0.5px solid rgba(229,229,229,0.15)",
                }}
              >
                PRESTIGE
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1 text-xs text-white/35">
              <Mail className="h-3 w-3" />
              {customer.email}
            </span>
            <span className="flex items-center gap-1 text-xs text-white/35">
              <Calendar className="h-3 w-3" />
              Inscrit {relativeTime(customer.created_at)}
            </span>
            {dominantCity && (
              <span className="flex items-center gap-1 text-xs text-white/35">
                <MapPin className="h-3 w-3" />
                {dominantCity}
              </span>
            )}
          </div>
          <div className="mt-2 flex gap-1.5 flex-wrap">
            {customer.unsubscribed_at ? (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  background: "rgba(239,68,68,0.1)",
                  color: "rgba(252,165,165,0.8)",
                  border: "0.5px solid rgba(239,68,68,0.2)",
                }}
              >
                Désinscrit — n'envoie plus d'emails
              </span>
            ) : customer.opted_in ? (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  background: "rgba(34,197,94,0.1)",
                  color: "rgba(74,222,128,0.8)",
                  border: "0.5px solid rgba(34,197,94,0.2)",
                }}
              >
                Opt-in confirmé
              </span>
            ) : (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  background: "rgba(234,179,8,0.1)",
                  color: "rgba(234,179,8,0.7)",
                  border: "0.5px solid rgba(234,179,8,0.2)",
                }}
              >
                Confirmation en attente
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Compteur visites + Radar */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass-card rounded-xl p-5">
          <VisitCountBadge count={currentVisitCount} />
        </div>

        {topTags.length >= 3 && (
          <div className="glass-card rounded-xl p-5">
            <p className="text-sm font-medium text-white mb-4">Préférences style</p>
            <div className="flex items-center gap-4">
              <TagRadar tagCounts={topTags} />
              <div className="flex flex-col gap-2 min-w-0">
                {topTags.map(([tag, count]) => (
                  <div key={tag} className="flex items-center gap-2 text-xs">
                    <span className="text-white/50 truncate">{tag}</span>
                    <span className="ml-auto text-white/25 tabular-nums shrink-0">
                      ×{count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Indice de Valeur */}
      {avgValueScore !== null && (
        <div className="glass-card rounded-xl p-5 space-y-5">
          <ValueScoreBar score={avgValueScore} />
          <div style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }} className="pt-5">
            <SpendBarsChart visits={visits} />
          </div>
        </div>
      )}

      {/* Alerte baisse de régime */}
      {hasDecline && (
        <div
          className="flex items-start gap-3 rounded-xl p-4"
          style={{
            background: "rgba(234,179,8,0.06)",
            border: "0.5px solid rgba(234,179,8,0.18)",
          }}
        >
          <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/70" />
          <div>
            <p className="text-sm font-medium text-amber-300/75">Baisse de régime détectée</p>
            <p className="mt-0.5 text-xs text-amber-300/45">
              Les 2 derniers passages sont inférieurs à la moyenne historique. Un geste attentionné pourrait être bienvenu.
            </p>
          </div>
        </div>
      )}

      {/* Bons actifs */}
      {activeVouchers.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Bons actifs
          </p>
          <div className="space-y-2">
            {activeVouchers.map((voucher) => (
              <div
                key={voucher.id}
                className="flex items-center justify-between rounded-xl px-4 py-3"
                style={{
                  background: "rgba(234,179,8,0.06)",
                  border: "0.5px solid rgba(234,179,8,0.2)",
                }}
              >
                <div>
                  <p className="text-sm font-semibold text-yellow-300/80">
                    {rewardType === "gift"
                      ? `${rewardLabel ?? "Cadeau"} — ${voucher.code}`
                      : `-${voucher.discount_pct}% — ${voucher.code}`}
                  </p>
                  <p className="text-xs text-yellow-300/40">
                    {formatExpiry(voucher.expires_at)}
                  </p>
                </div>
                <VoucherRedeemButton voucherId={voucher.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bons utilisés */}
      {redeemedVouchers.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Bons utilisés
          </p>
          <div className="space-y-1.5">
            {redeemedVouchers.map((voucher) => (
              <div
                key={voucher.id}
                className="flex items-center justify-between rounded-xl px-4 py-3"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "0.5px solid rgba(229,229,229,0.07)",
                }}
              >
                <div>
                  <p className="text-sm text-white/40 line-through">
                    {voucher.reward_label
                      ? voucher.reward_label
                      : voucher.discount_pct > 0
                      ? `-${voucher.discount_pct}%`
                      : "Récompense"}
                  </p>
                  <p className="text-xs text-white/25">
                    Utilisé le{" "}
                    {new Intl.DateTimeFormat("fr-FR", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(voucher.redeemed_at!))}
                  </p>
                </div>
                <span
                  className="text-[10px] rounded px-2 py-0.5"
                  style={{ background: "rgba(255,255,255,0.04)", color: "rgba(229,229,229,0.25)" }}
                >
                  Utilisé
                </span>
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

      {/* Timeline visites */}
      {visits.length > 0 && (
        <div>
          <p className="mb-4 text-[10px] font-medium uppercase tracking-widest text-white/30">
            Historique — {visits.length} visite{visits.length > 1 ? "s" : ""}
          </p>
          <VisitTimeline visits={visits} />
        </div>
      )}
    </div>
  );
}
