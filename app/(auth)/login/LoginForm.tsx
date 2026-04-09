"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

type Step = "credentials" | "totp";

export function LoginForm({ initialSlug = "" }: { initialSlug?: string }) {
  const [step,         setStep]        = useState<Step>("credentials");
  const [slug,         setSlug]        = useState(initialSlug);
  const [email,        setEmail]       = useState("");
  const [password,     setPassword]    = useState("");
  const [totpCode,     setTotpCode]    = useState("");
  const [tempToken,    setTempToken]   = useState("");
  const [shopId,       setShopId]      = useState("");
  const [showPassword, setShowPassword]= useState(false);
  const [loading,      setLoading]     = useState(false);
  const [error,        setError]       = useState<string | null>(null);
  const router = useRouter();

  // ─── Étape 1 : slug + email + mot de passe ──────────────────────────────────
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/login", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ slug: slug.trim(), email: email.trim(), password }),
    });

    setLoading(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Identifiants incorrects");
      return;
    }

    const data = await res.json();
    if (data.requires_totp) {
      setTempToken(data.tempToken);
      setShopId(data.shopId);
      setStep("totp");
    } else {
      router.push("/admin/dashboard");
    }
  };

  // ─── Étape 2 : code TOTP ────────────────────────────────────────────────────
  const handleTOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/auth/totp", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ shopId, tempToken, code: totpCode }),
    });

    setLoading(false);
    if (!res.ok) {
      setError("Code incorrect ou expiré");
      setTotpCode("");
      return;
    }

    router.push("/admin/dashboard");
  };

  return (
    <div className="space-y-6">
      {step === "credentials" ? (
        <form onSubmit={handleCredentials} className="space-y-4">
          {!initialSlug && (
            <Input
              light
              label="Identifiant boutique"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ma-boutique"
              required
              autoComplete="organization"
            />
          )}
          <Input
            light
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contact@boutique.fr"
            required
            autoFocus={!!initialSlug}
            autoComplete="email"
          />
          <div className="relative">
            <Input
              light
              label="Mot de passe"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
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
            Continuer
          </Button>

          <div className="text-center">
            <a href="/forgot-password" className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">
              Mot de passe oublié ?
            </a>
          </div>
        </form>
      ) : (
        <form onSubmit={handleTOTP} className="space-y-4">
          <div className="rounded border border-gray-100 bg-gray-50 p-4 text-center">
            <ShieldCheck className="mx-auto mb-2 h-6 w-6 text-gray-400" />
            <p className="text-sm font-medium text-gray-700">Vérification en 2 étapes</p>
            <p className="mt-0.5 text-xs text-gray-500">
              Entrez le code à 6 chiffres de votre application d'authentification
            </p>
          </div>

          <Input
            light
            label="Code 2FA"
            type="text"
            inputMode="numeric"
            pattern="[0-9 ]{6,7}"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="000 000"
            required
            autoFocus
            maxLength={7}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button type="submit" loading={loading} size="lg" className="w-full"
            disabled={totpCode.replace(/\s/g, "").length !== 6}>
            Vérifier
          </Button>

          <button
            type="button"
            onClick={() => { setStep("credentials"); setError(null); setTotpCode(""); }}
            className="w-full text-center text-xs text-gray-400 hover:text-gray-600"
          >
            ← Retour
          </button>
        </form>
      )}
    </div>
  );
}
