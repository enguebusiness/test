"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { MailX, Trash2, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import theme from "@/theme.config";

type Action = "email" | "data" | "both";
type Status = "choice" | "loading" | "success" | "error";

const OPTIONS: { action: Action; icon: React.ReactNode; title: string; description: string }[] = [
  {
    action: "email",
    icon: <MailX className="h-5 w-5 shrink-0" />,
    title: "Ne plus recevoir d'emails",
    description: "Vous ne recevrez plus de messages. Vos données et l'historique des séances sont conservés.",
  },
  {
    action: "data",
    icon: <Trash2 className="h-5 w-5 shrink-0" />,
    title: "Supprimer mes données personnelles",
    description: "Vos informations personnelles (nom, email, téléphone) seront anonymisées. L'historique des séances de votre animal est conservé. Traitement sous 30 jours.",
  },
  {
    action: "both",
    icon: (
      <div className="flex shrink-0 flex-col gap-0.5">
        <MailX className="h-3.5 w-3.5" />
        <Trash2 className="h-3.5 w-3.5" />
      </div>
    ),
    title: "Les deux",
    description: "Se désinscrire des emails et demander l'anonymisation de mes données personnelles.",
  },
];

export function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token   = searchParams.get("token");
  const preview = searchParams.get("preview") === "1";
  const [status, setStatus] = useState<Status>(!token || preview ? "error" : "choice");
  const [doneAction, setDoneAction] = useState<Action | null>(null);

  const handleAction = async (action: Action) => {
    setStatus("loading");
    try {
      const res = await fetch("/api/customers/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      if (res.ok) {
        setDoneAction(action);
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-sm">

        {/* En-tête */}
        {(status === "choice" || status === "loading") && (
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">
              {theme.shopName}
            </p>
            <h1 className="text-xl font-semibold text-gray-900">Gérer mes données</h1>
            <p className="mt-2 text-sm text-gray-500">
              Choisissez ce que vous souhaitez faire avec votre compte.
            </p>
          </div>
        )}

        {/* Choix */}
        {status === "choice" && (
          <div className="space-y-3">
            {OPTIONS.map(({ action, icon, title, description }) => (
              <button
                key={action}
                onClick={() => handleAction(action)}
                className="flex w-full items-start gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 text-left transition-all hover:border-gray-300 hover:shadow-sm active:scale-[0.99]"
              >
                <span className="mt-0.5 text-gray-400">{icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{title}</p>
                  <p className="mt-0.5 text-xs text-gray-400 leading-relaxed">{description}</p>
                </div>
              </button>
            ))}
            <p className="mt-4 text-center text-[11px] text-gray-400">
              Conformément au RGPD — art. 17 et art. 21
            </p>
          </div>
        )}

        {/* Chargement */}
        {status === "loading" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            <p className="text-sm text-gray-400">Traitement en cours…</p>
          </div>
        )}

        {/* Succès */}
        {status === "success" && (
          <div className="text-center">
            <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-500" />
            <h1 className="text-lg font-semibold text-gray-900">
              {doneAction === "data" ? "Demande enregistrée" : "Désinscription confirmée"}
            </h1>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              {doneAction === "email" &&
                "Vous ne recevrez plus d'emails de la part de " + theme.shopName + "."}
              {doneAction === "data" &&
                "Votre demande d'anonymisation a été transmise à " + theme.shopName + ". Elle sera traitée sous 30 jours. L'historique des séances de votre animal est conservé."}
              {doneAction === "both" &&
                "Vous avez été désinscrit(e) et votre demande d'anonymisation a été transmise à " + theme.shopName + "."}
            </p>
            <p className="mt-4 text-xs text-gray-400">
              Pour toute question sur vos données :{" "}
              <a
                href="https://recurrence.hooklab.eu/politique-confidentialite"
                className="underline hover:text-gray-600"
              >
                Politique de confidentialité
              </a>
            </p>
          </div>
        )}

        {/* Erreur */}
        {status === "error" && (
          <div className="text-center">
            {preview ? (
              <>
                <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                  <span className="text-lg">🔍</span>
                </div>
                <h1 className="text-lg font-semibold text-gray-900">Aperçu email de test</h1>
                <p className="mt-2 text-sm text-gray-500">
                  Ce lien fonctionne uniquement dans les vraies campagnes envoyées aux clients — pas dans les emails de test.
                </p>
              </>
            ) : (
              <>
                <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
                <h1 className="text-lg font-semibold text-gray-900">Lien invalide</h1>
                <p className="mt-2 text-sm text-gray-500">
                  Ce lien est invalide ou a expiré. Contactez directement {theme.shopName}.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
