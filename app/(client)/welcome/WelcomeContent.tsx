"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Smartphone, AlertCircle, Cake, Check, Star, Bell, BellOff } from "lucide-react";

// ─── Utilitaire VAPID ────────────────────────────────────────────────────────
function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}

// ─── Détection plateforme ────────────────────────────────────────────────────
function detectPlatform() {
  if (typeof window === "undefined") return { isIOS: false, isStandalone: false, supportsPush: false };
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as any).standalone === true;
  const supportsPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return { isIOS, isStandalone, supportsPush };
}

// ─── Composant notifications push ────────────────────────────────────────────
type PushState = "idle" | "loading" | "subscribed" | "denied" | "error" | "ios_guide";

function PushNotificationPrompt({ token, brandColor, vapidKey }: { token: string; brandColor: string; vapidKey: string }) {
  const [state, setState] = useState<PushState>("idle");
  const [platform, setPlatform] = useState({ isIOS: false, isStandalone: false, supportsPush: false });
  const checked = useRef(false);

  useEffect(() => {
    const p = detectPlatform();
    setPlatform(p);
    if (!p.supportsPush || checked.current) return;
    checked.current = true;
    // Vérifier si déjà abonné
    navigator.serviceWorker.getRegistration("/sw.js").then((reg) => {
      if (!reg) return;
      reg.pushManager.getSubscription().then((sub) => {
        if (sub) setState("subscribed");
      });
    });
  }, []);

  const vapidReady = vapidKey && vapidKey !== "votre_cle_publique_vapid";

  const handleSubscribe = async () => {
    if (!vapidReady) return;
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, subscription: sub.toJSON() }),
      });

      setState(res.ok ? "subscribed" : "error");
    } catch {
      setState("error");
    }
  };

  // iOS hors standalone : proposer l'ajout à l'écran d'accueil (indépendant de VAPID)
  if (platform.isIOS && !platform.isStandalone) {
    if (state === "ios_guide") {
      return (
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{ borderColor: `${brandColor}33`, backgroundColor: `${brandColor}08` }}
        >
          <p className="text-sm font-semibold text-gray-800">Activer les notifications sur iPhone</p>
          <ol className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >1</span>
              <span>
                Appuyez sur{" "}
                <span className="inline-flex items-center gap-0.5 align-middle">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" className="inline">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
                  </svg>
                </span>{" "}
                <strong>Partager</strong> en bas de Safari
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >2</span>
              <span>Faites défiler et choisissez <strong>« Sur l'écran d'accueil »</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >3</span>
              <span>Ouvrez l'app depuis votre écran d'accueil — les notifications seront disponibles</span>
            </li>
          </ol>
          <p className="text-[11px] text-gray-400">Requiert iOS 16.4 ou supérieur.</p>
        </div>
      );
    }

    return (
      <button
        onClick={() => setState("ios_guide")}
        className="flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-opacity hover:opacity-80"
        style={{ borderColor: `${brandColor}44`, color: brandColor }}
      >
        <Bell className="h-4 w-4" />
        Activer les notifications push
      </button>
    );
  }

  // Android / desktop : Push natif — nécessite VAPID
  if (!platform.supportsPush || !vapidReady) return null;

  if (state === "subscribed") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium" style={{ color: "#22C55E" }}>
        <Check className="h-4 w-4" />
        Notifications activées
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm text-gray-400">
        <BellOff className="h-4 w-4" />
        Notifications bloquées dans les réglages
      </div>
    );
  }

  if (state === "error") {
    return (
      <button
        onClick={handleSubscribe}
        className="flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-opacity hover:opacity-80"
        style={{ borderColor: "#FF3B3044", color: "#FF3B30" }}
      >
        <Bell className="h-4 w-4" />
        Réessayer l&apos;activation
      </button>
    );
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={state === "loading"}
      className="flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
      style={{ borderColor: `${brandColor}44`, color: brandColor }}
    >
      <Bell className="h-4 w-4" />
      {state === "loading" ? "Activation…" : "Activer les notifications push"}
    </button>
  );
}

const errorMessages: Record<string, string> = {
  "token-manquant":    "Lien invalide.",
  "lien-expire":       "Ce lien a expiré (72h). Demandez un nouvel email à la boutique.",
  "client-introuvable":"Compte introuvable. Contactez la boutique.",
};

const MONTHS_FR = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

const TIER_COLORS = [
  "#22C55E", "#6366F1", "#F59E0B", "#EC4899", "#0EA5E9", "#14B8A6",
];

interface LoyaltyReward {
  id: string;
  name: string;
  pointsCost: number;
}

interface ShopInfo {
  shopName: string;
  brandColor: string;
  logoUrl: string | null;
  pointsBalance: number;
  loyaltyRewards: LoyaltyReward[];
  // legacy visit-based (kept for backwards compat)
  visitThreshold: number;
  discountPct: number;
  rewardType: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel: string | null;
  rewardAmountEuros: number | null;
  rewardMinPurchaseEuros: number | null;
}

function extractEmoji(name: string): { emoji: string; label: string } {
  const match = name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u);
  if (match) return { emoji: match[1], label: name.slice(match[0].length) };
  return { emoji: "🎁", label: name };
}

function PointsTierCard({
  reward,
  balance,
  index,
}: {
  reward: LoyaltyReward;
  balance: number;
  index: number;
}) {
  const { emoji, label } = extractEmoji(reward.name);
  const unlocked = balance >= reward.pointsCost;
  const progress = Math.min(100, Math.round((balance / reward.pointsCost) * 100));
  const remaining = reward.pointsCost - balance;
  const color = TIER_COLORS[index % TIER_COLORS.length];

  return (
    <div
      className="flex items-center gap-3 rounded-2xl p-3.5"
      style={{ background: "#FFFFFF", border: `1px solid ${unlocked ? "#BBF7D0" : "#F2F2F7"}` }}
    >
      {/* Emoji circle */}
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl"
        style={{ background: unlocked ? `${color}18` : "#F7F7F7" }}
      >
        {emoji}
      </div>

      {/* Name + points */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate" style={{ color: "#1C1C1E" }}>{label}</p>
        <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{reward.pointsCost} points</p>
        {!unlocked && (
          <div className="mt-1.5">
            <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: "#F2F2F7" }}>
              <div
                className="h-1.5 rounded-full transition-all"
                style={{ width: `${progress}%`, background: color }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Status */}
      {unlocked ? (
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ background: color }}
        >
          ✓
        </div>
      ) : (
        <div className="shrink-0 text-right">
          <p className="text-xs font-semibold" style={{ color: "#8E8E93" }}>encore</p>
          <p className="text-sm font-black tabular-nums" style={{ color: "#1C1C1E" }}>{remaining}</p>
          <p className="text-[10px]" style={{ color: "#AEAEB2" }}>pts</p>
        </div>
      )}
    </div>
  );
}

export function WelcomeContent({ vapidPublicKey = "" }: { vapidPublicKey?: string }) {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token");
  const optin  = searchParams.get("optin");
  const error  = searchParams.get("error");

  // Fallback localStorage pour la PWA ouverte depuis l'écran d'accueil sans token dans l'URL
  const [token, setToken] = useState<string | null>(tokenFromUrl);

  const [shop, setShop] = useState<ShopInfo | null>(null);

  const [birthDay,   setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [bdSaving,   setBdSaving]   = useState(false);
  const [bdSaved,    setBdSaved]    = useState(false);
  const [bdSkipped,  setBdSkipped]  = useState(false);
  const [bdError,    setBdError]    = useState<string | null>(null);

  const googleWalletUrl = token ? `/api/wallet/google?token=${token}` : null;

  useEffect(() => {
    if (tokenFromUrl) {
      // Sauvegarder le token frais et charger les infos boutique
      try { localStorage.setItem("rcc_token", tokenFromUrl); } catch {}
      fetch(`/api/customers/shop-info?token=${tokenFromUrl}`)
        .then((r) => r.json())
        .then((d) => { if (d.shopName) setShop(d); })
        .catch(() => {});
    } else {
      // PWA lancée sans token dans l'URL : tenter de récupérer depuis localStorage
      try {
        const saved = localStorage.getItem("rcc_token");
        if (saved) {
          setToken(saved);
          fetch(`/api/customers/shop-info?token=${saved}`)
            .then((r) => r.json())
            .then((d) => { if (d.shopName) setShop(d); })
            .catch(() => {});
        }
      } catch {}
    }
  }, [tokenFromUrl]);

  const handleSaveBirthday = async () => {
    if (!birthDay || !birthMonth || !token) return;
    const birthMonthDay = `${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`;
    setBdSaving(true);
    setBdError(null);
    const res = await fetch("/api/customers/birthday", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ token, birthMonthDay }),
    });
    setBdSaving(false);
    if (res.ok) setBdSaved(true);
    else {
      const d = await res.json().catch(() => ({}));
      setBdError(d.error ?? "Erreur");
    }
  };

  const brandColor = shop?.brandColor ?? "#1a1a2e";
  const shopName   = shop?.shopName   ?? "notre programme";

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
          <h1 className="text-lg font-semibold text-gray-900">Lien invalide</h1>
          <p className="mt-2 text-sm text-gray-500">
            {errorMessages[error] ?? "Une erreur est survenue."}
          </p>
        </div>
      </div>
    );
  }

  const showBirthdaySection = optin === "ok" && token && !bdSkipped;
  const hasPointsTiers = (shop?.loyaltyRewards?.length ?? 0) > 0;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12" style={{ backgroundColor: "#F7F8F7" }}>
      <div className="w-full max-w-sm space-y-6">

        {/* ─── Header ─── */}
        <div className="text-center">
          {shop?.logoUrl ? (
            <div
              className="mx-auto mb-5 flex items-center justify-center rounded-2xl overflow-hidden"
              style={{ backgroundColor: brandColor, width: 80, height: 80 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shop.logoUrl} alt={shopName} style={{ maxWidth: 64, maxHeight: 64, objectFit: "contain" }} />
            </div>
          ) : (
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: brandColor }}>
              {optin === "ok"
                ? <CheckCircle className="h-8 w-8 text-white" />
                : <Smartphone className="h-8 w-8 text-white" />
              }
            </div>
          )}
          <h1 className="text-2xl font-bold" style={{ color: brandColor }}>
            {optin === "ok" ? "Inscription confirmée !" : "Votre carte de fidélité"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {optin === "ok"
              ? `Bienvenue dans le programme de fidélité ${shopName}.`
              : `Ajoutez votre carte à votre téléphone pour ne rien manquer.`}
          </p>
        </div>

        {/* ─── Programme de points ─── */}
        {shop && hasPointsTiers && (
          <div className="space-y-3">
            {/* Solde */}
            <div
              className="rounded-2xl p-4"
              style={{ background: "linear-gradient(135deg, #0B1120, #0F1B2E)" }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "rgba(251,191,36,0.12)" }}>
                    <Star className="h-4 w-4" style={{ color: "#FBBF24" }} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>Programme de points</p>
                    <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>1€ dépensé = 1 point</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black tabular-nums" style={{ color: "#FBBF24" }}>{shop.pointsBalance}</p>
                  <p className="text-[10px] font-semibold" style={{ color: "rgba(255,255,255,0.4)" }}>points</p>
                </div>
              </div>
            </div>

            {/* Reward cards */}
            <div className="space-y-2">
              {shop.loyaltyRewards.map((r, i) => (
                <PointsTierCard key={r.id} reward={r} balance={shop.pointsBalance} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* ─── Bouton Wallet ─── */}
        {token && (
          <div className="space-y-3">
            <p className="text-center text-xs font-semibold uppercase tracking-wider" style={{ color: "#aaa9a5" }}>
              Ajouter à mon téléphone
            </p>
            <a
              href={googleWalletUrl!}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: brandColor }}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style={{ opacity: 0.9 }}>
                <path d="M21.17 3.25Q21.5 3.25 21.76 3.5 22 3.74 22 4.08V4.9L20 12V19.08Q20 19.41 19.76 19.66 19.5 19.92 19.17 19.92H4.83Q4.5 19.92 4.24 19.66 4 19.41 4 19.08V12L2 4.9V4.08Q2 3.74 2.24 3.5 2.5 3.25 2.83 3.25H21.17M8.93 12.5H15.07L16.57 7H7.43L8.93 12.5M11 14.5V17H13V14.5H11Z"/>
              </svg>
              Ajouter à Google Wallet
            </a>
          </div>
        )}

        {/* ─── Section anniversaire ─── */}
        {showBirthdaySection && (
          <div
            className="rounded-2xl border border-dashed px-4 py-5"
            style={{ borderColor: `${brandColor}44`, backgroundColor: `${brandColor}08` }}
          >
            {bdSaved ? (
              <div className="flex items-center gap-2 text-sm font-medium" style={{ color: brandColor }}>
                <Check className="h-4 w-4 shrink-0" />
                Anniversaire enregistré — on pense à vous ce jour-là !
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <Cake className="h-4 w-4 shrink-0" style={{ color: brandColor }} />
                  <p className="text-sm font-semibold text-gray-800">Un cadeau pour votre anniversaire ?</p>
                </div>
                <p className="mb-4 text-xs text-gray-500 leading-relaxed">
                  Renseignez votre jour et mois de naissance pour recevoir une surprise.
                  On ne collecte ni l'année ni aucune autre information.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <select
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none"
                  >
                    <option value="">Jour</option>
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={String(d)}>{d}</option>
                    ))}
                  </select>
                  <select
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none"
                  >
                    <option value="">Mois</option>
                    {MONTHS_FR.map((m, i) => (
                      <option key={m} value={String(i + 1)}>{m}</option>
                    ))}
                  </select>
                </div>
                {bdError && <p className="mb-2 text-xs text-red-500">{bdError}</p>}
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
                    className="rounded-xl px-4 py-2.5 text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Passer
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ─── Notifications push ─── */}
        {token && (
          <PushNotificationPrompt token={token} brandColor={brandColor} vapidKey={vapidPublicKey} />
        )}

        <p className="text-center text-xs text-gray-400">
          Votre carte se mettra à jour automatiquement à chaque visite.
        </p>
      </div>
    </div>
  );
}
