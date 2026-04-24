"use client";

import { useState, useEffect } from "react";
import { Loader2, Check, AlertCircle, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { pageEnter } from "@/lib/motion";

const SERVICES = [
  { value: "toilettage_complet", label: "Toilettage complet" },
  { value: "bain_coupe",         label: "Bain + Coupe" },
  { value: "bain_seul",          label: "Bain seul" },
  { value: "coupe_seule",        label: "Coupe seule" },
  { value: "griffes",            label: "Coupe griffes" },
  { value: "autre",              label: "Autre" },
];

interface PriceRow {
  service: string;
  price_cents: number;
  require_payment: boolean;
}

export function StripeSettings() {
  const [publishableKey, setPublishableKey] = useState("");
  const [secretKey,      setSecretKey]      = useState("");
  const [secretKeySet,   setSecretKeySet]   = useState(false);
  const [showSecret,     setShowSecret]     = useState(false);
  const [prices,         setPrices]         = useState<PriceRow[]>(
    SERVICES.map(s => ({ service: s.value, price_cents: 0, require_payment: false }))
  );

  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/stripe-settings")
      .then(r => r.json())
      .then(data => {
        setPublishableKey(data.stripePublishableKey ?? "");
        setSecretKeySet(!!data.stripeSecretKeySet);
        // Merge loaded prices into SERVICES list
        setPrices(SERVICES.map(s => {
          const found = data.prices?.find((p: PriceRow) => p.service === s.value);
          return found
            ? { service: s.value, price_cents: found.price_cents, require_payment: found.require_payment }
            : { service: s.value, price_cents: 0, require_payment: false };
        }));
      })
      .catch(() => {/* silently ignore on load */})
      .finally(() => setLoading(false));
  }, []);

  const updatePrice = (service: string, field: "price_cents" | "require_payment", value: number | boolean) => {
    setPrices(prev => prev.map(p => p.service === service ? { ...p, [field]: value } : p));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const body: Record<string, unknown> = {
        stripePublishableKey: publishableKey.trim() || null,
        prices,
      };
      if (secretKey.trim()) body.stripeSecretKey = secretKey.trim();

      const res = await fetch("/api/admin/stripe-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      setSaved(true);
      if (secretKey.trim()) { setSecretKeySet(true); setSecretKey(""); }
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" style={{ color: "#5865F2" }} /></div>;
  }

  return (
    <motion.div {...pageEnter} className="space-y-6">
      {/* Clés API Stripe */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Clés API Stripe</p>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: "#48484A" }}>Clé publique (pk_…)</label>
          <input
            type="text"
            value={publishableKey}
            onChange={e => setPublishableKey(e.target.value)}
            placeholder="pk_live_..."
            className="w-full rounded-xl px-4 py-3 text-sm outline-none font-mono"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: "#48484A" }}>
            Clé secrète (sk_…){secretKeySet && <span className="ml-2 text-[10px] font-normal" style={{ color: "#34C759" }}>✓ déjà configurée</span>}
          </label>
          <div className="relative">
            <input
              type={showSecret ? "text" : "password"}
              value={secretKey}
              onChange={e => setSecretKey(e.target.value)}
              placeholder={secretKeySet ? "Laisser vide pour conserver l'actuelle" : "sk_live_..."}
              className="w-full rounded-xl px-4 py-3 text-sm outline-none font-mono pr-12"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
            <button
              type="button"
              onClick={() => setShowSecret(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              {showSecret
                ? <EyeOff className="h-4 w-4" style={{ color: "#8E8E93" }} />
                : <Eye     className="h-4 w-4" style={{ color: "#8E8E93" }} />}
            </button>
          </div>
          <p className="mt-1 text-[11px]" style={{ color: "#AEAEB2" }}>
            La clé secrète est chiffrée et ne sera jamais réaffichée.
          </p>
        </div>
      </div>

      {/* Prix par prestation */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Tarifs par prestation</p>
        <p className="text-xs" style={{ color: "#8E8E93" }}>
          Activez le paiement en ligne pour les prestations que vous souhaitez facturer à la réservation.
        </p>
        <div className="space-y-2">
          {SERVICES.map(s => {
            const row = prices.find(p => p.service === s.value)!;
            return (
              <div
                key={s.value}
                className="flex items-center gap-3 rounded-xl px-4 py-3"
                style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}
              >
                <div style={{ flex: 1 }}>
                  <p className="text-sm font-medium" style={{ color: "#1C1C1E" }}>{s.label}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.price_cents > 0 ? (row.price_cents / 100).toFixed(2) : ""}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      updatePrice(s.value, "price_cents", isNaN(val) ? 0 : Math.round(val * 100));
                    }}
                    placeholder="Prix €"
                    className="rounded-lg px-3 py-2 text-sm text-right outline-none w-24"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                  />
                  <span className="text-sm" style={{ color: "#8E8E93" }}>€</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updatePrice(s.value, "require_payment", !row.require_payment)}
                    className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                    style={{ background: row.require_payment ? "#5865F2" : "#E5E5EA" }}
                    disabled={row.price_cents === 0}
                    title={row.price_cents === 0 ? "Entrez un prix d'abord" : "Paiement obligatoire à la réservation"}
                  >
                    <span
                      className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                      style={{ transform: row.require_payment ? "translateX(24px)" : "translateX(4px)" }}
                    />
                  </button>
                  <span className="text-xs w-16" style={{ color: row.require_payment ? "#5865F2" : "#AEAEB2" }}>
                    {row.require_payment ? "En ligne" : "Sur place"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
      {error && (
        <motion.div
          key="stripe-error"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-3 rounded-xl px-4 py-3"
          style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}
        >
          <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#FF3B30" }} />
          <span className="text-sm" style={{ color: "#FF3B30" }}>{error}</span>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-all disabled:opacity-50 active:scale-95"
        style={{ background: "#5865F2" }}
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <><Check className="h-4 w-4" /> Enregistré</> : "Enregistrer"}
      </button>
    </motion.div>
  );
}
