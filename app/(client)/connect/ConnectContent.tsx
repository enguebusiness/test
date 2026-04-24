"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Check, AlertCircle } from "lucide-react";

type Status = "loading" | "success" | "expired" | "error" | "email" | "emailSending";

export function ConnectContent() {
  const searchParams = useSearchParams();
  const session = searchParams.get("session");

  const [status, setStatus]     = useState<Status>("loading");
  const [error, setError]       = useState<string | null>(null);
  const [shopName, setShopName] = useState<string | null>(null);
  const [email, setEmail]       = useState("");
  const attempted = useRef(false);

  useEffect(() => {
    if (!session || attempted.current) return;
    attempted.current = true;

    const stored = typeof window !== "undefined" ? localStorage.getItem("rcc_token") : null;
    if (stored) {
      claimWithToken(session, stored);
    } else {
      loadShopName(session);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  async function loadShopName(sessionToken: string) {
    const res = await fetch(`/api/scan-session/${sessionToken}`);
    const data = await res.json().catch(() => ({}));
    if (data.status === "expired") { setStatus("expired"); return; }
    if (data.shopName) setShopName(data.shopName);
    setStatus("email");
  }

  async function claimWithToken(sessionToken: string, optinToken: string) {
    const res = await fetch(`/api/scan-session/${sessionToken}/claim`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ optinToken }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      if (data.freshToken) localStorage.setItem("rcc_token", data.freshToken);
      setStatus("success");
      return;
    }

    // Token expiré ou invalide → effacer le cache et demander l'email
    if (res.status === 401 || res.status === 404) {
      localStorage.removeItem("rcc_token");
      loadShopName(sessionToken);
      return;
    }
    if (res.status === 410) { setStatus("expired"); return; }
    setError(data.error ?? "Une erreur est survenue.");
    setStatus("error");
  }

  async function handleEmailSubmit() {
    if (!session || !email.trim()) return;
    setStatus("emailSending");
    setError(null);

    const res = await fetch(`/api/scan-session/${session}/claim`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email: email.trim() }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      if (data.freshToken) localStorage.setItem("rcc_token", data.freshToken);
      setStatus("success");
      return;
    }

    const msg = data.error === "Client introuvable"
      ? "Email introuvable. Vérifiez ou contactez la boutique."
      : (data.error ?? "Une erreur est survenue.");
    setError(msg);
    setStatus("email");
  }

  // ── États ────────────────────────────────────────────────────────────────

  if (!session) {
    return (
      <Centered>
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
        <p className="text-sm text-gray-500">Lien invalide.</p>
      </Centered>
    );
  }

  if (status === "loading") {
    return (
      <Centered>
        <span className="mx-auto mb-4 block h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700" />
        <p className="text-sm text-gray-400">Connexion en cours…</p>
      </Centered>
    );
  }

  if (status === "success") {
    return (
      <Centered>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <Check className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Connecté !</h1>
        <p className="mt-2 text-sm text-gray-500">Votre profil est affiché sur la tablette.</p>
      </Centered>
    );
  }

  if (status === "expired") {
    return (
      <Centered>
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-amber-400" />
        <h1 className="text-lg font-semibold text-gray-900">QR code expiré</h1>
        <p className="mt-2 text-sm text-gray-500">Demandez à la vendeuse d'afficher un nouveau QR code.</p>
      </Centered>
    );
  }

  if (status === "error") {
    return (
      <Centered>
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-400" />
        <p className="text-sm text-gray-500">{error ?? "Une erreur est survenue."}</p>
      </Centered>
    );
  }

  // ── Formulaire email (secours) ────────────────────────────────────────────
  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ backgroundColor: "#fafaf8" }}>
      <div className="w-full max-w-sm">
        <h1 className="mb-2 text-xl font-bold text-gray-900">
          {shopName ? `Programme fidélité ${shopName}` : "Se connecter"}
        </h1>
        <p className="mb-6 text-sm text-gray-500">
          Entrez l'email de votre compte fidélité pour afficher votre profil sur la tablette.
        </p>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleEmailSubmit()}
          placeholder="votre@email.com"
          autoFocus
          autoComplete="email"
          className="mb-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-gray-400"
        />

        {error && (
          <p className="mb-3 text-xs text-red-500">{error}</p>
        )}

        <button
          onClick={handleEmailSubmit}
          disabled={!email.trim() || status === "emailSending"}
          className="w-full rounded-xl py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
          style={{ backgroundColor: "#1a1a2e" }}
        >
          {status === "emailSending" ? "Connexion…" : "Me connecter"}
        </button>

        <p className="mt-4 text-center text-xs text-gray-400">
          Aucun mot de passe requis — votre email suffit.
        </p>
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ backgroundColor: "#fafaf8" }}>
      <div className="w-full max-w-sm text-center">
        {children}
      </div>
    </div>
  );
}
