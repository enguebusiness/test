"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

type Status = "checking" | "valid" | "invalid" | "success";

function ResetPasswordContent() {
  const params  = useSearchParams();
  const router  = useRouter();
  const token   = params.get("token") ?? "";
  const shopId  = params.get("shop") ?? "";

  const [status,       setStatus]       = useState<Status>("checking");
  const [password,     setPassword]     = useState("");
  const [confirm,      setConfirm]      = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState<string | null>(null);

  // Vérifier la validité du token au chargement
  useEffect(() => {
    if (!token || !shopId) { setStatus("invalid"); return; }

    fetch(`/api/auth/reset-password?token=${token}&shop=${shopId}`)
      .then(r => setStatus(r.ok ? "valid" : "invalid"))
      .catch(() => setStatus("invalid"));
  }, [token, shopId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setError("Les mots de passe ne correspondent pas"); return; }

    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/reset-password", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ token, shopId, password }),
    });

    setLoading(false);

    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Erreur, veuillez réessayer");
      return;
    }

    setStatus("success");
    setTimeout(() => router.push("/login"), 3000);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Nouveau mot de passe
          </h1>
        </div>

        {status === "checking" && (
          <p className="text-center text-sm text-gray-500">Vérification du lien…</p>
        )}

        {status === "invalid" && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-center space-y-3">
            <XCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="text-sm font-medium text-red-800">
              Ce lien est invalide ou a expiré.
            </p>
            <p className="text-xs text-red-600">
              Les liens de réinitialisation sont valables 1 heure.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="rounded-xl border border-green-100 bg-green-50 p-6 text-center space-y-3">
            <CheckCircle className="mx-auto h-8 w-8 text-green-500" />
            <p className="text-sm font-medium text-green-800">
              Mot de passe mis à jour. Vous allez être redirigé…
            </p>
          </div>
        )}

        {status === "valid" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Input
                light
                label="Nouveau mot de passe"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoFocus
                autoComplete="new-password"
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

            <Input
              light
              label="Confirmer le mot de passe"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
            />

            <p className="text-xs text-gray-400">
              12 caractères minimum · Majuscule, minuscule, chiffre et caractère spécial requis
            </p>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              loading={loading}
              size="lg"
              className="w-full"
              disabled={password.length < 12 || password !== confirm}
            >
              Enregistrer le nouveau mot de passe
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-gray-400">
          <Link href="/login" className="hover:text-gray-600 underline underline-offset-2">
            ← Retour à la connexion
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><p className="text-sm text-gray-500">Chargement…</p></div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
