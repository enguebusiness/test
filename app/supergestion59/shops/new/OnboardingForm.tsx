"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Copy, Check } from "lucide-react";

interface CreatedResult {
  shopId: string;
  slug: string;
  registrationUrl: string;
  emailSent: boolean;
}

const SHOP_TYPES = [
  { value: "retail",   emoji: "👗", label: "Boutique retail / mode" },
  { value: "grooming", emoji: "🐾", label: "Salon de toilettage" },
];

export function OnboardingForm() {
  const [name, setName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [shopType, setShopType] = useState("retail");
  const [setupPaid, setSetupPaid] = useState(false);
  const [priceStr, setPriceStr] = useState("89");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedResult | null>(null);
  const [copied, setCopied] = useState(false);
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
          adminEmail: adminEmail.trim().toLowerCase() || undefined,
          shopType,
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

  const handleCopy = () => {
    if (!created) return;
    navigator.clipboard.writeText(created.registrationUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (created) {
    return (
      <div className="rounded-xl border border-green-800 bg-green-950 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-green-400 shrink-0" />
          <div>
            <p className="font-semibold text-green-300">Boutique créée</p>
            <p className="text-xs text-green-600">Slug : <span className="font-mono">{created.slug}</span></p>
          </div>
        </div>

        {/* Lien d'inscription */}
        <div className="rounded-lg border border-green-700 bg-green-900/50 p-3 space-y-2">
          <p className="text-xs font-medium text-green-400 uppercase tracking-wider">
            Lien d'inscription gérante — à usage unique (7 jours)
          </p>
          <div className="flex items-center gap-2">
            <p className="flex-1 truncate font-mono text-xs text-green-200 bg-green-950 rounded px-2 py-1.5">
              {created.registrationUrl}
            </p>
            <button
              onClick={handleCopy}
              className="shrink-0 rounded bg-green-700 p-1.5 text-green-200 hover:bg-green-600 transition-colors"
              title="Copier"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-green-600">
            {created.emailSent
              ? `Email d'invitation envoyé à ${adminEmail}.`
              : "Envoyez ce lien à la gérante. Il ne fonctionnera qu'une seule fois."}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => router.push(`/supergestion59/shops/${created.shopId}`)}
            className="rounded bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
          >
            Voir la boutique
          </button>
          <button
            onClick={() => { setCreated(null); setName(""); setAdminEmail(""); setCopied(false); }}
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
      {/* Type de boutique */}
      <div>
        <label className="mb-2 block text-xs font-medium text-gray-400">Type d'activité</label>
        <div className="grid grid-cols-2 gap-2">
          {SHOP_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setShopType(t.value)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm text-left transition-colors"
              style={shopType === t.value
                ? { borderColor: "#6366F1", background: "#1E1B4B", color: "#A5B4FC" }
                : { borderColor: "#374151", background: "#111827", color: "#9CA3AF" }}
            >
              <span>{t.emoji}</span>
              <span className="font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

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
        <label className="mb-1 block text-xs font-medium text-gray-400">
          Email de la gérante <span className="text-gray-600">(optionnel — pré-rempli sur le formulaire)</span>
        </label>
        <input
          type="email"
          value={adminEmail}
          onChange={(e) => setAdminEmail(e.target.value)}
          placeholder="gerant@boutique.fr"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-indigo-500 focus:outline-none"
        />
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
        {loading ? "Création en cours…" : "Créer la boutique"}
      </button>
    </form>
  );
}
