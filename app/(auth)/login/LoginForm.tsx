"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

type Step = "credentials" | "totp";

export function LoginForm() {
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // ─── Étape 1 : email + mot de passe ────────────────────────────────────────
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("Email ou mot de passe incorrect.");
      setLoading(false);
      return;
    }

    // Vérifier si l'utilisateur a un facteur MFA enrôlé
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const hasTOTP = factors?.totp && factors.totp.length > 0;

    if (hasTOTP) {
      setStep("totp");
      setLoading(false);
    } else {
      // Pas encore de 2FA configuré : rediriger vers la configuration
      router.push("/setup-2fa");
    }
  };

  // ─── Étape 2 : code TOTP ────────────────────────────────────────────────────
  const handleTOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = getSupabaseBrowserClient();

    // Récupère le facteur TOTP enrôlé
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totpFactor = factors?.totp?.[0];

    if (!totpFactor) {
      setError("Facteur 2FA introuvable.");
      setLoading(false);
      return;
    }

    // Challenge + vérification
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId: totpFactor.id,
    });

    if (challengeError) {
      setError("Erreur lors du défi 2FA.");
      setLoading(false);
      return;
    }

    const { data, error: verifyError } = await supabase.auth.mfa.verify({
      factorId: totpFactor.id,
      challengeId: challenge.id,
      code: totpCode.replace(/\s/g, ""),
    });

    if (verifyError) {
      setError("Code incorrect ou expiré.");
      setLoading(false);
      return;
    }

    // Récupérer le rôle et les boutiques depuis les app_metadata
    const { data: { user } } = await supabase.auth.getUser();
    const role = user?.app_metadata?.role as string | undefined;

    if (role === "seller") {
      router.push("/seller-select");
    } else if (role === "supergestion59") {
      router.push("/supergestion59/dashboard");
    } else {
      // Admin multi-boutiques → sélecteur de boutique
      const shopIds: string[] = user?.app_metadata?.shop_ids ?? [];
      if (shopIds.length > 1) {
        router.push("/shop-select");
      } else {
        router.push("/admin/dashboard");
      }
    }
  };

  return (
    <div className="space-y-6">
      {step === "credentials" ? (
        <form onSubmit={handleCredentials} className="space-y-4">
          <Input
            light
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="contact@boutique.fr"
            required
            autoComplete="email"
            autoFocus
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
              onClick={() => setShowPassword((v) => !v)}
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

          <Button type="submit" loading={loading} size="lg" className="w-full">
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
