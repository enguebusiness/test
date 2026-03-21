"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";

interface RegisterFormProps {
  token: string;
  shopName: string;
  role: "admin" | "seller";
  presetEmail: string | null;
}

export function RegisterForm({ token, shopName, role, presetEmail }: RegisterFormProps) {
  const [email, setEmail] = useState(presetEmail ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const router = useRouter();

  const roleLabel = role === "admin" ? "Gérante" : "Vendeuse (compte partagé)";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    setError(null);

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Erreur serveur");
      setLoading(false);
      return;
    }

    setDone(true);
    setTimeout(() => router.push("/login"), 2500);
  };

  if (done) {
    return (
      <div className="space-y-3 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-green-500" />
        <p className="font-semibold text-gray-900">Compte créé avec succès</p>
        <p className="text-sm text-gray-500">Redirection vers la page de connexion…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded border border-gray-100 bg-gray-50 px-4 py-3 text-sm">
        <p className="font-medium text-gray-700">{shopName}</p>
        <p className="text-xs text-gray-400">{roleLabel}</p>
      </div>

      <Input
          light
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="votre@email.fr"
        required
        autoComplete="email"
        readOnly={!!presetEmail}
        className={presetEmail ? "bg-gray-50 text-gray-500" : ""}
      />

      <div className="relative">
        <Input
          light
          label="Mot de passe"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8 caractères minimum"
          required
          autoComplete="new-password"
          minLength={8}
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

      <Input
          light
        label="Confirmer le mot de passe"
        type={showPassword ? "text" : "password"}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="••••••••"
        required
        autoComplete="new-password"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" loading={loading} size="lg" className="w-full">
        Créer mon compte
      </Button>
    </form>
  );
}
