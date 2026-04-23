"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, AlertCircle, Cake, Check, Star, Trophy } from "lucide-react";

const errorMessages: Record<string, string> = {
  "token-manquant":     "Lien invalide.",
  "lien-expire":        "Ce lien a expiré (72h). Demandez un nouvel email à la boutique.",
  "client-introuvable": "Compte introuvable. Contactez la boutique.",
};

const MONTHS_FR = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

// Palette de couleurs pour les paliers (cycle si > 6)
const TIER_COLORS = ["#6366F1","#F59E0B","#22C55E","#EC4899","#0EA5E9","#14B8A6"];

interface LoyaltyReward { id: string; name: string; pointsCost: number; }

interface ActiveEvent {
  campaignId: string;
  name: string;
  eventDate: string; // YYYY-MM-DD
  myRsvp: "yes" | "no" | null;
}

interface ShopInfo {
  shopName: string;
  brandColor: string;
  logoUrl: string | null;
  pointsBalance: number;
  loyaltyRewards: LoyaltyReward[];
  visitThreshold: number;
  discountPct: number;
  rewardType: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel: string | null;
  rewardAmountEuros: number | null;
  rewardMinPurchaseEuros: number | null;
  pageBgColor: string | null;
  pageBannerUrl: string | null;
  pageAccentColor: string | null;
  pageLogoUrl: string | null;
  hasBirthday: boolean;
  activeEvents?: ActiveEvent[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractEmoji(name: string): { emoji: string; label: string } {
  const match = name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u);
  if (match) return { emoji: match[1], label: name.slice(match[0].length) };
  return { emoji: "🎁", label: name };
}

// ─── Composant carte palier ────────────────────────────────────────────────────

function TierCard({ reward, balance, index, accentColor }: { reward: LoyaltyReward; balance: number; index: number; accentColor: string }) {
  const { emoji, label } = extractEmoji(reward.name);
  const unlocked  = balance >= reward.pointsCost;
  const pct       = Math.min(100, Math.round((balance / reward.pointsCost) * 100));
  const remaining = reward.pointsCost - balance;
  const color     = accentColor || TIER_COLORS[index % TIER_COLORS.length];

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-4 transition-all"
      style={{
        background: unlocked ? `linear-gradient(135deg, ${color}14, ${color}08)` : "#FFFFFF",
        border: `1.5px solid ${unlocked ? color + "44" : "#F0F0F5"}`,
      }}
    >
      <div className="flex items-center gap-3">
        {/* Icône */}
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl"
          style={{ background: unlocked ? `${color}20` : "#F5F5F7" }}
        >
          {emoji}
        </div>

        {/* Contenu */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-sm font-bold truncate" style={{ color: "#1C1C1E" }}>{label}</p>
            {unlocked && (
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ background: `${color}20`, color }}
              >
                Débloqué
              </span>
            )}
          </div>
          <p className="text-xs mb-2" style={{ color: "#8E8E93" }}>
            {reward.pointsCost} points
          </p>
          {/* Barre de progression */}
          <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "#F0F0F5" }}>
            <div
              className="h-2 rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, background: unlocked ? color : `linear-gradient(90deg, ${color}99, ${color})` }}
            />
          </div>
        </div>

        {/* Badge droite */}
        <div className="shrink-0 ml-1">
          {unlocked ? (
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full"
              style={{ background: color }}
            >
              <Trophy className="h-5 w-5 text-white" />
            </div>
          ) : (
            <div className="text-center">
              <p className="text-xl font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>
                {remaining}
              </p>
              <p className="text-[10px] font-medium" style={{ color: "#AEAEB2" }}>pts restants</p>
            </div>
          )}
        </div>
      </div>

      {/* Shimmer sur carte débloquée */}
      {unlocked && (
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{ background: `linear-gradient(135deg, transparent 60%, ${color}18 100%)` }}
        />
      )}
    </div>
  );
}

// ─── Carte « palier unique » (ancien système visites) ────────────────────────

function LegacyTierCard({ shop, balance, accentColor }: { shop: ShopInfo; balance: number; accentColor: string }) {
  const threshold = shop.visitThreshold ?? 10;
  const pct       = Math.min(100, Math.round((balance / threshold) * 100));
  const remaining = Math.max(0, threshold - balance);
  const unlocked  = balance >= threshold;

  let rewardText = "";
  if      (shop.rewardLabel)              rewardText = shop.rewardLabel;
  else if (shop.rewardType === "voucher_pct")   rewardText = `${shop.discountPct}% de remise`;
  else if (shop.rewardType === "voucher_fixed") rewardText = `${shop.rewardAmountEuros ?? 0} € offerts`;
  else if (shop.rewardType === "gift")          rewardText = "Un cadeau offert";

  const color = accentColor || "#6366F1";

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-4"
      style={{
        background: unlocked ? `linear-gradient(135deg, ${color}14, ${color}08)` : "#FFFFFF",
        border: `1.5px solid ${unlocked ? color + "44" : "#F0F0F5"}`,
      }}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ background: unlocked ? `${color}20` : "#F5F5F7" }}>
          🎁
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>{rewardText}</p>
            {unlocked && (
              <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${color}20`, color }}>Débloqué</span>
            )}
          </div>
          <p className="text-xs mb-2" style={{ color: "#8E8E93" }}>après {threshold} visites</p>
          <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: "#F0F0F5" }}>
            <div
              className="h-2 rounded-full transition-all duration-700"
              style={{ width: `${pct}%`, background: unlocked ? color : `linear-gradient(90deg, ${color}99, ${color})` }}
            />
          </div>
        </div>
        <div className="shrink-0 ml-1">
          {unlocked ? (
            <div className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: color }}>
              <Trophy className="h-5 w-5 text-white" />
            </div>
          ) : (
            <div className="text-center">
              <p className="text-xl font-black tabular-nums leading-none" style={{ color: "#1C1C1E" }}>{remaining}</p>
              <p className="text-[10px] font-medium" style={{ color: "#AEAEB2" }}>restantes</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Composant principal ───────────────────────────────────────────────────────

export function WelcomeContent({ cookieToken = "" }: { cookieToken?: string }) {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token");
  const optin  = searchParams.get("optin");
  const error  = searchParams.get("error");

  const token = tokenFromUrl ?? (cookieToken || null);

  const [shop, setShop] = useState<ShopInfo | null>(null);

  const [birthDay,   setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [bdSaving,   setBdSaving]   = useState(false);
  const [bdSaved,    setBdSaved]    = useState(false);
  const [bdSkipped,  setBdSkipped]  = useState(false);
  const [bdError,    setBdError]    = useState<string | null>(null);

  const [rsvpState, setRsvpState] = useState<Record<string, "yes" | "no">>({});
  const [rsvpSaving, setRsvpSaving] = useState<string | null>(null);

  const loadShop = useCallback(() => {
    if (!token) return;
    fetch(`/api/customers/shop-info?token=${token}`)
      .then((r) => r.json())
      .then((d) => { if (d.shopName) setShop(d); })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!token) return;
    // Cookie HTTP pour Safari/PWA
    if (tokenFromUrl) {
      fetch("/api/customers/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenFromUrl }),
      }).catch(() => {});
    }
    loadShop();

    // Refresh au retour sur la page
    const onVisible = () => { if (document.visibilityState === "visible") loadShop(); };
    document.addEventListener("visibilitychange", onVisible);

    // Polling léger toutes les 60s
    const timer = setInterval(loadShop, 60_000);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [token, tokenFromUrl, loadShop]);

  const handleSaveBirthday = async () => {
    if (!birthDay || !birthMonth || !token) return;
    const birthMonthDay = `${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`;
    setBdSaving(true); setBdError(null);
    const res = await fetch("/api/customers/birthday", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, birthMonthDay }),
    });
    setBdSaving(false);
    if (res.ok) setBdSaved(true);
    else { const d = await res.json().catch(() => ({})); setBdError(d.error ?? "Erreur"); }
  };

  const handleRsvp = async (campaignId: string, response: "yes" | "no") => {
    if (!token || rsvpSaving) return;
    setRsvpSaving(campaignId);
    try {
      const res = await fetch("/api/customers/rsvp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, campaignId, response }),
      });
      if (res.ok) setRsvpState(prev => ({ ...prev, [campaignId]: response }));
    } finally {
      setRsvpSaving(null);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
          <h1 className="text-lg font-semibold text-gray-900">Lien invalide</h1>
          <p className="mt-2 text-sm text-gray-500">{errorMessages[error] ?? "Une erreur est survenue."}</p>
        </div>
      </div>
    );
  }

  const brandColor  = shop?.pageAccentColor ?? shop?.brandColor ?? "#1a1a2e";
  const logoUrl     = shop?.pageLogoUrl ?? shop?.logoUrl ?? null;
  const shopName    = shop?.shopName   ?? "";
  const balance     = shop?.pointsBalance ?? 0;
  const pageBg      = shop?.pageBgColor ?? "#F7F8F7";
  const hasNewTiers = (shop?.loyaltyRewards?.length ?? 0) > 0;
  const hasLegacy   = !hasNewTiers && !!shop;
  // Montrer pour tout client connecté qui n'a pas encore saisi son anniversaire
  const showBirthday = !!shop && !shop.hasBirthday && !!token && !bdSkipped;

  // Calcul du prochain palier (pour l'affichage du solde)
  const nextTier = shop?.loyaltyRewards?.find(r => balance < r.pointsCost) ?? null;
  const maxTier  = shop?.loyaltyRewards?.[shop.loyaltyRewards.length - 1] ?? null;
  const allUnlocked = hasNewTiers && !!maxTier && balance >= maxTier.pointsCost;

  return (
    <div className="min-h-screen" style={{ backgroundColor: pageBg }}>
      <div className="mx-auto max-w-sm px-4 py-10 space-y-5">

        {/* ─── Bannière ─── */}
        {shop?.pageBannerUrl && (
          <div className="overflow-hidden rounded-2xl shadow-sm" style={{ maxHeight: 180 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shop.pageBannerUrl} alt={shopName} className="w-full object-cover" style={{ maxHeight: 180 }} />
          </div>
        )}

        {/* ─── Header ─── */}
        <div className="text-center pt-2">
          {logoUrl ? (
            <div
              className="mx-auto mb-4 flex items-center justify-center rounded-2xl overflow-hidden shadow"
              style={{ backgroundColor: brandColor, width: 72, height: 72 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={shopName} style={{ maxWidth: 54, maxHeight: 54, objectFit: "contain" }} />
            </div>
          ) : shop ? (
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full shadow"
              style={{ backgroundColor: brandColor }}
            >
              {optin === "ok"
                ? <CheckCircle className="h-7 w-7 text-white" />
                : <span className="text-2xl font-bold text-white">{shopName.charAt(0)}</span>
              }
            </div>
          ) : null}

          {shop && (
            <>
              <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
                {optin === "ok" ? "Bienvenue !" : shopName}
              </h1>
              {optin === "ok" && (
                <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
                  Vous êtes inscrit(e) au programme de fidélité {shopName}.
                </p>
              )}
            </>
          )}
        </div>

        {/* ─── Carte solde de points ─── */}
        {shop && (
          <div
            className="relative overflow-hidden rounded-3xl p-5 shadow-lg"
            style={{ background: `linear-gradient(135deg, ${brandColor}, ${brandColor}CC)` }}
          >
            {/* Cercle décoratif */}
            <div
              className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 rounded-full opacity-20"
              style={{ background: "rgba(255,255,255,0.3)" }}
            />
            <div
              className="pointer-events-none absolute -bottom-8 -left-4 h-28 w-28 rounded-full opacity-10"
              style={{ background: "rgba(255,255,255,0.4)" }}
            />

            <div className="relative flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.2)" }}>
                    <Star className="h-3.5 w-3.5 text-white" />
                  </div>
                  <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.75)" }}>
                    Programme fidélité
                  </p>
                </div>
                <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.55)" }}>
                  1 € dépensé = 1 point
                </p>
              </div>
              <div className="text-right">
                <p
                  className="text-5xl font-black tabular-nums leading-none"
                  style={{ color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,0.2)" }}
                >
                  {balance.toLocaleString("fr-FR")}
                </p>
                <p className="mt-1 text-xs font-semibold" style={{ color: "rgba(255,255,255,0.6)" }}>points</p>
              </div>
            </div>

            {/* Prochain palier inline */}
            {nextTier && (
              <div className="relative mt-4 rounded-2xl px-3 py-2.5" style={{ background: "rgba(0,0,0,0.2)" }}>
                <div className="mb-1.5">
                  <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.8)" }}>
                    Prochain palier · {nextTier.name.replace(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u, "")}
                  </p>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.15)" }}>
                  <div
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((balance / nextTier.pointsCost) * 100))}%`,
                      background: "#FFFFFF",
                    }}
                  />
                </div>
              </div>
            )}

            {allUnlocked && (
              <div className="relative mt-4 flex items-center gap-2 rounded-2xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.15)" }}>
                <Trophy className="h-4 w-4 text-white" />
                <p className="text-xs font-semibold text-white">Tous vos paliers sont débloqués !</p>
              </div>
            )}
          </div>
        )}

        {/* ─── Paliers (nouveau système) ─── */}
        {hasNewTiers && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: "#AEAEB2" }}>
              Vos récompenses
            </p>
            {shop!.loyaltyRewards.map((r, i) => (
              <TierCard key={r.id} reward={r} balance={balance} index={i} accentColor={brandColor} />
            ))}
          </div>
        )}

        {/* ─── Palier unique (ancien système) ─── */}
        {hasLegacy && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: "#AEAEB2" }}>
              Votre récompense
            </p>
            <LegacyTierCard shop={shop!} balance={balance} accentColor={brandColor} />
          </div>
        )}

        {/* ─── Événements RSVP ─── */}
        {(shop?.activeEvents?.length ?? 0) > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: "#AEAEB2" }}>
              Événements
            </p>
            {shop!.activeEvents!.map(ev => {
              const currentRsvp = rsvpState[ev.campaignId] ?? ev.myRsvp;
              const saving = rsvpSaving === ev.campaignId;
              const dateLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" })
                .format(new Date(ev.eventDate + "T12:00:00"));
              return (
                <div
                  key={ev.campaignId}
                  className="relative overflow-hidden rounded-2xl p-4"
                  style={{ background: "#FFF0F6", border: "1.5px solid #FFBDD8" }}
                >
                  {/* RSVP en haut */}
                  {currentRsvp ? (
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className="rounded-full px-3 py-1.5 text-sm font-semibold"
                        style={{ background: currentRsvp === "yes" ? "#D1FAE5" : "#FEE2E2", color: currentRsvp === "yes" ? "#15803D" : "#DC2626" }}
                      >
                        {currentRsvp === "yes" ? "👍 Je viens !" : "👎 Je ne pourrai pas"}
                      </span>
                      <button
                        onClick={() => handleRsvp(ev.campaignId, currentRsvp === "yes" ? "no" : "yes")}
                        disabled={saving}
                        className="text-xs underline"
                        style={{ color: "#AEAEB2" }}
                      >
                        Changer
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 mb-3">
                      <button
                        onClick={() => handleRsvp(ev.campaignId, "yes")}
                        disabled={saving}
                        className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-opacity disabled:opacity-40"
                        style={{ background: "#BE185D", color: "#fff" }}
                      >
                        {saving ? "…" : "👍 J'y serai !"}
                      </button>
                      <button
                        onClick={() => handleRsvp(ev.campaignId, "no")}
                        disabled={saving}
                        className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition-opacity disabled:opacity-40"
                        style={{ background: "#F9FAFB", color: "#6B7280", border: "1.5px solid #E5E7EB" }}
                      >
                        {saving ? "…" : "👎 Je ne peux pas"}
                      </button>
                    </div>
                  )}
                  <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>{ev.name}</p>
                  <p className="text-xs mt-0.5 capitalize" style={{ color: "#DB2777" }}>{dateLabel}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* ─── Anniversaire ─── */}
        {showBirthday && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: "#AEAEB2" }}>
              Cadeau d&apos;anniversaire
            </p>
            <div
              className="relative overflow-hidden rounded-2xl p-4"
              style={{
                background: `linear-gradient(135deg, ${brandColor}12, ${brandColor}06)`,
                border: `1.5px solid ${brandColor}30`,
              }}
            >
              {/* Cercle décoratif */}
              <div
                className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full"
                style={{ background: `${brandColor}10` }}
              />

              {bdSaved ? (
                <div className="relative flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                    style={{ background: `${brandColor}20` }}
                  >
                    <Check className="h-6 w-6" style={{ color: brandColor }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>
                      Anniversaire enregistré !
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
                      On pense à vous ce jour-là 🎂
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl"
                      style={{ background: `${brandColor}18` }}
                    >
                      🎂
                    </div>
                    <div>
                      <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>
                        Votre cadeau d&apos;anniversaire
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
                        Une surprise rien que pour vous
                      </p>
                    </div>
                  </div>

                  <p className="text-xs mb-4 leading-relaxed" style={{ color: "#8E8E93" }}>
                    Ajoutez votre jour et mois de naissance pour recevoir un cadeau de la boutique.
                    L&apos;année n&apos;est pas collectée.
                  </p>

                  {/* Sélecteurs */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <select
                      value={birthDay}
                      onChange={(e) => setBirthDay(e.target.value)}
                      className="rounded-xl bg-white px-3 py-2.5 text-sm outline-none"
                      style={{
                        border: `1.5px solid ${brandColor}30`,
                        color: birthDay ? "#1C1C1E" : "#AEAEB2",
                      }}
                    >
                      <option value="">Jour</option>
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={String(d)}>{d}</option>
                      ))}
                    </select>
                    <select
                      value={birthMonth}
                      onChange={(e) => setBirthMonth(e.target.value)}
                      className="rounded-xl bg-white px-3 py-2.5 text-sm outline-none"
                      style={{
                        border: `1.5px solid ${brandColor}30`,
                        color: birthMonth ? "#1C1C1E" : "#AEAEB2",
                      }}
                    >
                      <option value="">Mois</option>
                      {MONTHS_FR.map((m, i) => (
                        <option key={m} value={String(i + 1)}>{m}</option>
                      ))}
                    </select>
                  </div>

                  {bdError && (
                    <p className="mb-2 text-xs" style={{ color: "#FF3B30" }}>{bdError}</p>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveBirthday}
                      disabled={!birthDay || !birthMonth || bdSaving}
                      className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
                      style={{ backgroundColor: brandColor }}
                    >
                      {bdSaving ? "Enregistrement…" : "Enregistrer"}
                    </button>
                    <button
                      onClick={() => setBdSkipped(true)}
                      className="rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                      style={{ color: "#AEAEB2" }}
                    >
                      Plus tard
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Footer ─── */}
        {shop && (
          <div className="text-center space-y-1.5">
            <p className="text-[11px]" style={{ color: "#C7C7CC" }}>
              Vos points sont mis à jour automatiquement à chaque visite.
            </p>
            <a
              href="/politique-confidentialite"
              className="text-[11px] underline underline-offset-2"
              style={{ color: "#C7C7CC" }}
            >
              Politique de confidentialité
            </a>
          </div>
        )}

      </div>
    </div>
  );
}
