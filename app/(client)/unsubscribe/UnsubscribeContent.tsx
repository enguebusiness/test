"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle, AlertCircle } from "lucide-react";
import theme from "@/theme.config";

export function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }

    fetch(`/api/customers/unsubscribe?token=${token}`)
      .then((res) => {
        if (res.ok) setStatus("success");
        else setStatus("error");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        {status === "loading" && (
          <p className="text-sm text-gray-400">Traitement en cours...</p>
        )}

        {status === "success" && (
          <>
            <CheckCircle className="mx-auto mb-4 h-10 w-10 text-green-500" />
            <h1 className="text-lg font-semibold text-gray-900">Désinscription confirmée</h1>
            <p className="mt-2 text-sm text-gray-500">
              Vous ne recevrez plus d'emails de la part de {theme.shopName}.<br />
              Vos données de fidélité sont conservées conformément au RGPD.
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
            <h1 className="text-lg font-semibold text-gray-900">Lien invalide</h1>
            <p className="mt-2 text-sm text-gray-500">
              Ce lien est invalide ou a déjà été utilisé.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
