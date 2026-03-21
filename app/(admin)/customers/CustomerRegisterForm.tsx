"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";

interface CustomerRegisterFormProps {
  shopId: string;
}

export function CustomerRegisterForm({ shopId }: CustomerRegisterFormProps) {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/customers/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, shopId, marketingAccepted: marketing }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Erreur lors de l'inscription");
      setLoading(false);
      return;
    }

    setOpen(false);
    setFirstName("");
    setLastName("");
    setEmail("");
    setMarketing(false);
    router.push(`/admin/customers/${data.customerId}`);
    router.refresh();
  };

  const btnBase = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.5)",
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors hover:text-white/70"
        style={btnBase}
      >
        <UserPlus className="h-3.5 w-3.5" />
        Nouveau client
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div
        className="w-full max-w-sm rounded-2xl shadow-2xl"
        style={{
          background: "#0d0d1a",
          border: "0.5px solid rgba(229,229,229,0.13)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          <h2 className="text-sm font-semibold text-white/80">Nouveau client</h2>
          <button
            onClick={() => setOpen(false)}
            className="text-white/30 hover:text-white/60 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Prénom"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Marie"
              autoFocus
            />
            <Input
              label="Nom"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="DUPONT"
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="marie@exemple.fr"
            required
          />

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded"
              style={{ accentColor: "rgba(229,229,229,0.6)" }}
            />
            <span className="text-xs text-white/35">
              Le client accepte de recevoir des offres personnalisées par email et que ses habitudes d'achat soient utilisées pour adapter le programme de fidélité (RGPD)
            </span>
          </label>

          {error && <p className="text-xs text-red-400/80">{error}</p>}

          <p className="text-xs text-white/20">
            Un email de confirmation avec le lien de carte de fidélité sera envoyé automatiquement.
          </p>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-lg py-2 text-sm transition-colors hover:text-white/60"
              style={btnBase}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg py-2 text-sm font-medium transition-colors disabled:opacity-50"
              style={{
                background: "rgba(229,229,229,0.09)",
                border: "0.5px solid rgba(229,229,229,0.2)",
                color: "rgba(229,229,229,0.75)",
              }}
            >
              {loading ? (
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                "Inscrire"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
