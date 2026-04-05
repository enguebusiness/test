"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Step = "credentials" | "totp" | "recover";

export default function SgLoginPage() {
  const router = useRouter();

  const [step,         setStep]         = useState<Step>("credentials");
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [tempToken,    setTempToken]    = useState("");
  const [totpCode,     setTotpCode]     = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState<string | null>(null);

  // ── Étape 1 : email + password ────────────────────────────────────────────
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/supergestion59/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (!res.ok) { setError("Identifiants incorrects"); return; }
    const { tempToken: t } = await res.json();
    setTempToken(t);
    setStep("totp");
  };

  // ── Étape 2 : TOTP ────────────────────────────────────────────────────────
  const handleTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/supergestion59/auth/totp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tempToken, code: totpCode }),
    });
    setLoading(false);
    if (!res.ok) { setError("Code incorrect"); setTotpCode(""); return; }
    router.push("/supergestion59/dashboard");
  };

  // ── Récupération (nouvel ordi) ────────────────────────────────────────────
  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/supergestion59/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, totpCode, recoveryCode }),
    });
    setLoading(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Erreur"); return;
    }
    const { codesLeft } = await res.json();
    if (codesLeft <= 3) alert(`⚠️ Il vous reste ${codesLeft} code(s) de secours. Générez-en de nouveaux.`);
    router.push("/supergestion59/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center" style={{ background: "#0B0F1A" }}>
      <div className="w-full max-w-sm space-y-6 rounded-2xl p-8" style={{ background: "#131929", border: "1px solid #1E2A40" }}>

        {/* Header */}
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: "#4F46E5" }}>
            <span className="text-xl font-bold text-white">SG</span>
          </div>
          <h1 className="text-lg font-bold text-white">Supergestion59</h1>
          <p className="mt-1 text-sm" style={{ color: "#64748B" }}>
            {step === "credentials" && "Connexion sécurisée"}
            {step === "totp"        && "Vérification 2FA"}
            {step === "recover"     && "Récupération d'accès"}
          </p>
        </div>

        {/* Erreur */}
        {error && (
          <div className="rounded-lg px-4 py-3 text-sm" style={{ background: "#FF000018", color: "#F87171", border: "1px solid #FF000033" }}>
            {error}
          </div>
        )}

        {/* ── Étape 1 ── */}
        {step === "credentials" && (
          <form onSubmit={handleCredentials} className="space-y-4">
            <input
              type="email" required autoFocus
              value={email} onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
              style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }}
            />
            <input
              type="password" required
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Mot de passe"
              className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
              style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }}
            />
            <button
              type="submit" disabled={loading}
              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: "#4F46E5" }}
            >
              {loading ? "Vérification…" : "Continuer →"}
            </button>
          </form>
        )}

        {/* ── Étape 2 : TOTP ── */}
        {step === "totp" && (
          <form onSubmit={handleTotp} className="space-y-4">
            <p className="text-sm" style={{ color: "#94A3B8" }}>
              Ouvrez Google Authenticator et entrez le code à 6 chiffres.
            </p>
            <input
              type="text" required autoFocus
              value={totpCode} onChange={e => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              className="w-full rounded-xl px-4 py-3 text-center text-2xl font-mono font-bold tracking-widest text-white outline-none"
              style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }}
            />
            <button
              type="submit" disabled={loading || totpCode.length !== 6}
              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: "#4F46E5" }}
            >
              {loading ? "Vérification…" : "Connexion →"}
            </button>
            <button type="button" onClick={() => setStep("recover")}
              className="w-full text-center text-xs" style={{ color: "#475569" }}>
              Changement d'ordinateur ? Utiliser un code de secours
            </button>
          </form>
        )}

        {/* ── Récupération ── */}
        {step === "recover" && (
          <form onSubmit={handleRecover} className="space-y-3">
            <p className="text-sm" style={{ color: "#94A3B8" }}>
              Renseignez vos identifiants + code TOTP + un code de secours.
            </p>
            {step === "recover" && !email && (
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="Email" className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }} />
            )}
            {step === "recover" && !password && (
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Mot de passe" className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }} />
            )}
            <input
              type="text" required
              value={totpCode} onChange={e => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Code TOTP (6 chiffres)"
              className="w-full rounded-xl px-4 py-3 text-center font-mono text-lg text-white outline-none"
              style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }} />
            <input
              type="text" required
              value={recoveryCode} onChange={e => setRecoveryCode(e.target.value.trim())}
              placeholder="Code de secours (32 caractères)"
              className="w-full rounded-xl px-4 py-3 font-mono text-sm text-white outline-none"
              style={{ background: "#0B0F1A", border: "1px solid #1E2A40" }} />
            <button
              type="submit" disabled={loading}
              className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-50"
              style={{ background: "#4F46E5" }}
            >
              {loading ? "Vérification…" : "Récupérer l'accès →"}
            </button>
            <button type="button" onClick={() => setStep("totp")}
              className="w-full text-center text-xs" style={{ color: "#475569" }}>
              ← Retour
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
