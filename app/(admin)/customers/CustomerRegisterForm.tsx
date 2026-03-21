"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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

  if (!open) {
    return (
      <Button
        onClick={() => setOpen(true)}
        size="sm"
        variant="secondary"
        className="flex items-center gap-1.5"
      >
        <UserPlus className="h-3.5 w-3.5" />
        Nouveau client
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-sm rounded-lg border border-gray-100 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-gray-900">Nouveau client</h2>
          <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Prénom"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Enguerrand"
              autoFocus
            />
            <Input
              label="Nom de famille"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="OZANO"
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
              className="mt-0.5 h-4 w-4 rounded border-gray-300"
            />
            <span className="text-xs text-gray-600">
              Le client accepte de recevoir les offres et actualités par email
            </span>
          </label>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <p className="text-xs text-gray-400">
            Un email de confirmation avec le lien de carte de fidélité sera envoyé automatiquement.
          </p>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} className="flex-1">
              Annuler
            </Button>
            <Button type="submit" loading={loading} size="sm" className="flex-1">
              Inscrire
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
