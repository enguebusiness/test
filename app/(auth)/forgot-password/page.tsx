"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [slug,    setSlug]    = useState("");
  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    await fetch("/api/auth/forgot-password", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ slug: slug.trim(), email: email.trim() }),
    });

    // Toujours afficher le message de succès (pas d'énumération d'email)
    setLoading(false);
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Mot de passe oublié
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Un lien vous sera envoyé par email
          </p>
        </div>

        {sent ? (
          <div className="rounded-xl border border-green-100 bg-green-50 p-6 text-center space-y-3">
            <CheckCircle className="mx-auto h-8 w-8 text-green-500" />
            <p className="text-sm font-medium text-green-800">
              Si cet email est associé à un compte, vous recevrez un lien de réinitialisation dans quelques minutes.
            </p>
            <p className="text-xs text-green-600">Le lien est valable 1 heure.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              light
              label="Identifiant boutique"
              type="text"
              value={slug}
              onChange={e => setSlug(e.target.value)}
              placeholder="ma-boutique"
              required
              autoFocus
              autoComplete="organization"
            />
            <Input
              light
              label="Email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="contact@boutique.fr"
              required
              autoComplete="email"
            />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button type="submit" loading={loading} size="lg" className="w-full">
              Envoyer le lien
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
