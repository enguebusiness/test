"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

export function Setup2FAForm() {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const enroll = async () => {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        issuer: "Récurrence",
        friendlyName: "Authenticator",
      });

      if (error || !data) {
        setError("Erreur lors de la génération du QR code.");
        setEnrolling(false);
        return;
      }

      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setFactorId(data.id);
      setEnrolling(false);
    };

    enroll();
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId) return;

    setLoading(true);
    setError(null);

    const supabase = getSupabaseBrowserClient();

    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId,
    });

    if (challengeError) {
      setError("Erreur lors du défi.");
      setLoading(false);
      return;
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.replace(/\s/g, ""),
    });

    if (verifyError) {
      setError("Code incorrect. Vérifiez votre application.");
      setLoading(false);
      return;
    }

    setDone(true);
    // Rediriger après 1.5s
    setTimeout(() => {
      const { data: { session } } = { data: { session: null } };
      router.push("/admin/dashboard");
    }, 1500);
  };

  if (done) {
    return (
      <div className="rounded border border-green-100 bg-green-50 p-6 text-center">
        <CheckCircle className="mx-auto mb-3 h-8 w-8 text-green-500" />
        <p className="font-medium text-green-900">Double authentification activée</p>
        <p className="mt-1 text-sm text-green-700">Redirection en cours...</p>
      </div>
    );
  }

  if (enrolling) {
    return (
      <div className="py-8 text-center text-sm text-gray-400">
        Génération du QR code...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-gray-100 p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          1. Scanner avec votre application
        </p>
        <p className="mb-4 text-xs text-gray-500">
          Utilisez Google Authenticator, Authy ou toute app TOTP compatible.
        </p>
        {qrCode && (
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrCode}
              alt="QR Code 2FA"
              width={180}
              height={180}
              className="rounded"
            />
          </div>
        )}
        {secret && (
          <div className="mt-3 rounded bg-gray-50 p-2 text-center">
            <p className="text-xs text-gray-400">Code manuel</p>
            <p className="font-mono text-sm tracking-widest text-gray-700">{secret}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
            2. Entrer le code généré
          </p>
          <Input
            light
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="000 000"
            maxLength={7}
            autoFocus
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button type="submit" loading={loading} size="lg" className="w-full">
          Activer la double authentification
        </Button>
      </form>
    </div>
  );
}
