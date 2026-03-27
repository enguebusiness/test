"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Smartphone, AlertCircle, Cake, Check } from "lucide-react";

const errorMessages: Record<string, string> = {
  "token-manquant":    "Lien invalide.",
  "lien-expire":       "Ce lien a expiré (72h). Demandez un nouvel email à la boutique.",
  "client-introuvable":"Compte introuvable. Contactez la boutique.",
};

const MONTHS_FR = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

interface ShopInfo {
  shopName: string;
  brandColor: string;
  logoUrl: string | null;
  visitThreshold: number;
  discountPct: number;
  rewardType: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel: string | null;
  rewardAmountEuros: number | null;
  rewardMinPurchaseEuros: number | null;
}

function buildRewardDesc(info: ShopInfo): string {
  if (info.rewardType === "voucher_fixed") {
    const base = `un bon de ${info.rewardAmountEuros ?? "?"}€`;
    return info.rewardMinPurchaseEuros
      ? `${base} dès ${info.rewardMinPurchaseEuros}\u00a0€ d'achat`
      : `${base} offert`;
  }
  if (info.rewardType === "gift") {
    return info.rewardLabel || "une récompense exclusive";
  }
  return info.rewardLabel || `une remise de -${info.discountPct}%`;
}

export function WelcomeContent() {
  const searchParams = useSearchParams();
  const token  = searchParams.get("token");
  const optin  = searchParams.get("optin");
  const error  = searchParams.get("error");

  const [shop, setShop] = useState<ShopInfo | null>(null);

  const [birthDay,   setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [bdSaving,   setBdSaving]   = useState(false);
  const [bdSaved,    setBdSaved]    = useState(false);
  const [bdSkipped,  setBdSkipped]  = useState(false);
  const [bdError,    setBdError]    = useState<string | null>(null);

  const googleWalletUrl = token ? `/api/wallet/google?token=${token}` : null;

  useEffect(() => {
    if (!token) return;
    // Stocker le token dans localStorage pour les scans QR tablette futurs
    try { localStorage.setItem("rcc_token", token); } catch {}
    fetch(`/api/customers/shop-info?token=${token}`)
      .then((r) => r.json())
      .then((d) => { if (d.shopName) setShop(d); })
      .catch(() => {});
  }, [token]);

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
    if (res.ok) {
      setBdSaved(true);
    } else {
      const d = await res.json().catch(() => ({}));
      setBdError(d.error ?? "Erreur");
    }
  };

  // Couleurs dynamiques (avec fallback)
  const brandColor = shop?.brandColor ?? "#1a1a2e";
  const shopName   = shop?.shopName   ?? "notre programme";

  // ─── Écran d'erreur ──────────────────────────────────────────────────────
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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12" style={{ backgroundColor: "#fafaf8" }}>
      <div className="w-full max-w-sm">

        {/* En-tête avec logo ou icône */}
        <div className="mb-8 text-center">
          {shop?.logoUrl ? (
            <div
              className="mx-auto mb-5 flex items-center justify-center rounded-2xl overflow-hidden"
              style={{ backgroundColor: brandColor, width: 80, height: 80 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shop.logoUrl}
                alt={shopName}
                style={{ maxWidth: 64, maxHeight: 64, objectFit: "contain" }}
              />
            </div>
          ) : (
            <div
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: brandColor }}
            >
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

        {/* Programme */}
        {shop && (
          <div
            className="mb-8 rounded-lg px-4 py-3"
            style={{
              borderLeft: `3px solid ${brandColor}`,
              border: `1px solid ${brandColor}22`,
              borderLeftWidth: "3px",
              borderLeftColor: brandColor,
              backgroundColor: "#f8f7f4",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "#aaa9a5" }}>
              Comment ça marche
            </p>
            <p className="text-sm text-gray-700">
              <strong>{shop.visitThreshold} visite{shop.visitThreshold > 1 ? "s" : ""}</strong> en boutique
              {" = "}
              <strong>{buildRewardDesc(shop)}</strong>
            </p>
          </div>
        )}

        {/* Boutons Wallet */}
        {token && (
          <div className="space-y-3 mb-8">
            <p className="text-center text-xs font-semibold uppercase tracking-wider" style={{ color: "#aaa9a5" }}>
              Ajouter à mon téléphone
            </p>

            {/* Google Wallet */}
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

        {/* Section anniversaire */}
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
                  <p className="text-sm font-semibold text-gray-800">
                    Un cadeau pour votre anniversaire ?
                  </p>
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
                {bdError && (
                  <p className="mb-2 text-xs text-red-500">{bdError}</p>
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
                    className="rounded-xl px-4 py-2.5 text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Passer
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-gray-400">
          Votre carte se mettra à jour automatiquement à chaque visite.
        </p>
      </div>
    </div>
  );
}
