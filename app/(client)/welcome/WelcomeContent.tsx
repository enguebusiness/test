"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, Smartphone, AlertCircle, Cake, Check } from "lucide-react";
import theme from "@/theme.config";

const errorMessages: Record<string, string> = {
  "token-manquant": "Lien invalide.",
  "lien-expire": "Ce lien a expiré (72h). Demandez un nouvel email à la boutique.",
  "client-introuvable": "Compte introuvable. Contactez la boutique.",
};

const MONTHS_FR = [
  "Janvier","Février","Mars","Avril","Mai","Juin",
  "Juillet","Août","Septembre","Octobre","Novembre","Décembre",
];

export function WelcomeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const optin = searchParams.get("optin");
  const error = searchParams.get("error");

  const [birthDay, setBirthDay]       = useState("");
  const [birthMonth, setBirthMonth]   = useState("");
  const [bdSaving, setBdSaving]       = useState(false);
  const [bdSaved, setBdSaved]         = useState(false);
  const [bdSkipped, setBdSkipped]     = useState(false);
  const [bdError, setBdError]         = useState<string | null>(null);

  const appleWalletUrl  = token ? `/api/wallet/apple?token=${token}`  : null;
  const googleWalletUrl = token ? `/api/wallet/google?token=${token}` : null;

  const handleSaveBirthday = async () => {
    if (!birthDay || !birthMonth || !token) return;
    const birthMonthDay = `${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}`;
    setBdSaving(true);
    setBdError(null);
    const res = await fetch("/api/customers/birthday", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, birthMonthDay }),
    });
    setBdSaving(false);
    if (res.ok) {
      setBdSaved(true);
    } else {
      const d = await res.json().catch(() => ({}));
      setBdError(d.error ?? "Erreur");
    }
  };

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
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* En-tête */}
        <div className="mb-10 text-center">
          <div
            className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--color-primary)" }}
          >
            {optin === "ok" ? (
              <CheckCircle className="h-8 w-8 text-white" />
            ) : (
              <Smartphone className="h-8 w-8 text-white" />
            )}
          </div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>
            {optin === "ok" ? "Inscription confirmée !" : "Votre carte de fidélité"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {optin === "ok"
              ? `Bienvenue dans le programme de fidélité ${theme.shopName}.`
              : `Ajoutez votre carte à votre téléphone pour ne rien manquer.`}
          </p>
        </div>

        {/* Règle du programme */}
        <div
          className="mb-8 rounded border-l-2 px-4 py-3"
          style={{ borderColor: "var(--color-secondary)", backgroundColor: "#fafaf8" }}
        >
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-1">
            Comment ça marche
          </p>
          <p className="text-sm text-gray-700">
            <strong>{theme.rewardThreshold} visites</strong> en boutique =&nbsp;
            <strong>-{theme.rewardDiscountPct}%</strong> de remise automatique
          </p>
        </div>

        {/* Boutons Wallet */}
        {token && (
          <div className="space-y-3">
            <p className="text-center text-xs font-medium uppercase tracking-wider text-gray-400">
              Ajouter à mon téléphone
            </p>

            {/* Apple Wallet */}
            <a
              href={appleWalletUrl!}
              className="flex w-full items-center justify-center rounded border border-gray-200 bg-black py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              download
            >
              <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              Ajouter à Apple Wallet
            </a>

            {/* Google Wallet */}
            <a
              href={googleWalletUrl!}
              className="flex w-full items-center justify-center rounded border border-gray-200 bg-white py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Ajouter à Google Wallet
            </a>
          </div>
        )}

        {/* ── Section anniversaire (optionnelle) ────────────────────── */}
        {showBirthdaySection && (
          <div className="mt-8 rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-5">
            {bdSaved ? (
              <div className="flex items-center gap-2 text-sm font-medium text-green-700">
                <Check className="h-4 w-4 shrink-0" />
                Anniversaire enregistré — on pense à vous ce jour-là 🎂
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-3">
                  <Cake className="h-4 w-4 text-pink-400 shrink-0" />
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
                    style={{ backgroundColor: "var(--color-primary)" }}
                  >
                    {bdSaving ? "Enregistrement…" : "Enregistrer"}
                  </button>
                  <button
                    onClick={() => setBdSkipped(true)}
                    className="rounded-xl px-4 py-2.5 text-sm text-gray-400 hover:text-gray-600"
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
