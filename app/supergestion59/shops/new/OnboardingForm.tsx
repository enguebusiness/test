"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [setupPaid, setSetupPaid] = useState(false);
  const [priceStr, setPriceStr] = useState("89");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ shopId: string; slug: string } | null>(null);
  const router = useRouter();

  const slugify = (s: string) =>
    s.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/supergestion59/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slugify(name),
          adminEmail: adminEmail.trim().toLowerCase(),
          setupPaid,
          planPriceCents: Math.round(parseFloat(priceStr) * 100),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const data = await res.json();
      setCreated(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur serveur");
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <div className="rounded-xl border border-green-800 bg-green-950 p-6 text-center space-y-3">
        <CheckCircle2 className="mx-auto h-10 w-10 text-green-400" />
        <p className="font-semibold text-green-300">Boutique créée</p>
        <p className="text-sm text-green-500">
          Slug : <span className="font-mono">{created.slug}</span><br />
          Un email d'invitation a été envoyé à l'admin.
        </p>
        <div className="flex gap-2 justify-center mt-4">
          <button
            onClick={() => router.push(`/supergestion59/shops/${created.shopId}`)}
            className="rounded bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
          >
            Voir la boutique
          </button>
          <button
            onClick={() => { setCreated(null); setName(""); setAdminEmail(""); }}
            className="rounded border border-gray-700 px-4 py-2 text-sm text-gray-400 hover:bg-gray-800"
          >
            Nouvelle boutique
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-gray-400">Nom de la boutique</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Ex: Atelier Léa"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-indigo-500 focus:outline-none"
        />
        {name && (
          <p className="mt-1 text-xs text-gray-500">
            Slug: <span className="font-mono">{slugify(name)}</span>
          </p>
        )}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-400">Email de l'administratrice</label>
        <input
          type="email"
          value={adminEmail}
          onChange={(e) => setAdminEmail(e.target.value)}
          required
          placeholder="gerant@boutique.fr"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-indigo-500 focus:outline-none"
        />
        <p className="mt-1 text-xs text-gray-500">Un lien de connexion lui sera envoyé par email.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400">Tarif mensuel (€)</label>
          <input
            type="number"
            value={priceStr}
            onChange={(e) => setPriceStr(e.target.value)}
            min="0"
            step="1"
            className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-col justify-end pb-1">
          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              checked={setupPaid}
              onChange={(e) => setSetupPaid(e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-500"
            />
            Frais de setup payés (150 €)
          </label>
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors"
      >
        {loading ? "Création en cours…" : "Créer la boutique et envoyer l'invitation"}
      </button>
    </form>
  );
}
