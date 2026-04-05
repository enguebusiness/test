"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const token        = searchParams.get("token");

  const [shopName,     setShopName]     = useState("");
  const [shopId,       setShopId]       = useState("");
  const [prefillEmail, setPrefillEmail] = useState("");
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [checking,     setChecking]     = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [tokenError,   setTokenError]   = useState<string | null>(null);

  // Valider le token au chargement
  useEffect(() => {
    if (!token) {
      setTokenError("Lien invalide. Demandez un nouveau lien à votre responsable.");
      setChecking(false);
      return;
    }
    fetch(`/api/register?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) { setTokenError(d.error); return; }
        setShopName(d.shopName ?? "");
        setShopId(d.shopId ?? "");
        if (d.email) { setPrefillEmail(d.email); setEmail(d.email); }
      })
      .catch(() => setTokenError("Impossible de vérifier le lien."))
      .finally(() => setChecking(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/register", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ token, email: email.trim(), password }),
    });

    setLoading(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Erreur lors de l'inscription");
      return;
    }

    // Rediriger vers le login avec le slug si possible
    router.push("/admin/dashboard");
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-gray-400">Vérification du lien…</p>
      </div>
    );
  }

  if (tokenError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm text-center space-y-3">
          <p className="text-2xl">🔒</p>
          <p className="font-semibold text-gray-900">Lien invalide</p>
          <p className="text-sm text-gray-500">{tokenError}</p>
          <a href="/login" className="block text-sm underline text-gray-400 hover:text-gray-600">
            Retour à la connexion
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {shopName || "Créer votre compte"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Créez votre accès gérante</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            light
            label="Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="contact@boutique.fr"
            required
            autoFocus={!prefillEmail}
            readOnly={!!prefillEmail}
            autoComplete="email"
          />

          <div className="relative">
            <Input
              light
              label="Mot de passe"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoFocus={!!prefillEmail}
              autoComplete="new-password"
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-8 text-gray-400 hover:text-gray-600"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button type="submit" loading={loading} size="lg" className="w-full">
            Créer mon compte
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-400">
          Accès réservé — lien à usage unique
        </p>
      </div>
    </div>
  );
}
