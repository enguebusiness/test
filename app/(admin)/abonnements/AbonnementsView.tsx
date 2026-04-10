"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Plus, Check, AlertCircle, ToggleLeft, ToggleRight, CreditCard, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  interval_weeks: number;
  stripe_price_id: string | null;
  active: boolean;
  created_at: string;
}

function fmt(cents: number) {
  return (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

export function AbonnementsView() {
  const [plans,   setPlans]   = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  // New plan form
  const [showForm,      setShowForm]      = useState(false);
  const [name,          setName]          = useState("");
  const [description,   setDescription]   = useState("");
  const [priceEuros,    setPriceEuros]    = useState("");
  const [intervalWeeks, setIntervalWeeks] = useState("6");
  const [saving,        setSaving]        = useState(false);
  const [formError,     setFormError]     = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/admin/subscription-plans")
      .then(r => r.json())
      .then(setPlans)
      .catch(() => setError("Erreur de chargement"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    const priceCents = Math.round(parseFloat(priceEuros) * 100);
    if (!name.trim() || isNaN(priceCents) || priceCents <= 0) {
      setFormError("Nom et prix valide requis.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/admin/subscription-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null, price_cents: priceCents, interval_weeks: parseInt(intervalWeeks) || 6 }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error ?? "Erreur"); return; }
      setPlans(prev => [...prev, data]);
      setShowForm(false);
      setName(""); setDescription(""); setPriceEuros(""); setIntervalWeeks("6");
    } catch {
      setFormError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (plan: Plan) => {
    const res = await fetch("/api/admin/subscription-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: plan.id, active: !plan.active }),
    });
    if (res.ok) {
      const updated = await res.json();
      setPlans(prev => prev.map(p => p.id === updated.id ? updated : p));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: "#5865F2" }} />
      </div>
    );
  }

  return (
    <motion.div
      className="max-w-2xl space-y-8"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Abonnements</h1>
          <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
            Proposez à vos clientes un abonnement mensuel avec une séance toutes les N semaines.
          </p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-all active:scale-95"
          style={{ background: "#5865F2" }}
        >
          <Plus className="h-4 w-4" />
          Nouveau plan
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
          <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#FF3B30" }} />
          <span className="text-sm" style={{ color: "#FF3B30" }}>{error}</span>
        </div>
      )}

      {/* New plan form */}
      <AnimatePresence>
      {showForm && (
        <motion.div
          key="new-plan-form"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ type: "spring", damping: 30, stiffness: 200 }}
          className="rounded-2xl p-6 space-y-4"
          style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
        >
          <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>Nouveau plan d&apos;abonnement</p>
          <div className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Nom du plan (ex: Abonnement Standard)"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Description (optionnel)"
              rows={2}
              className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1.5" style={{ color: "#48484A" }}>Prix / mois (€)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={priceEuros}
                  onChange={e => setPriceEuros(e.target.value)}
                  placeholder="ex: 29.90"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1.5" style={{ color: "#48484A" }}>Fréquence (semaines)</label>
                <input
                  type="number"
                  min="1"
                  max="26"
                  value={intervalWeeks}
                  onChange={e => setIntervalWeeks(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                />
              </div>
            </div>
          </div>

          {formError && (
            <div className="flex items-center gap-2 text-sm" style={{ color: "#FF3B30" }}>
              <AlertCircle className="h-4 w-4 shrink-0" />{formError}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleCreate}
              disabled={saving}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-all disabled:opacity-50 active:scale-95"
              style={{ background: "#5865F2" }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Créer le plan
            </button>
            <button
              onClick={() => { setShowForm(false); setFormError(null); }}
              className="rounded-xl px-5 py-2.5 text-sm font-medium transition-all active:scale-95"
              style={{ background: "#F2F2F7", color: "#48484A" }}
            >
              Annuler
            </button>
          </div>

          <p className="text-xs" style={{ color: "#AEAEB2" }}>
            Un produit et un prix Stripe seront créés automatiquement dans votre compte.
            Assurez-vous que vos clés Stripe sont configurées dans les Réglages.
          </p>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Plans list */}
      {plans.length === 0 && !showForm ? (
        <div className="rounded-2xl px-6 py-12 text-center" style={{ background: "#F8F9FA", border: "1px dashed #E5E5EA" }}>
          <CreditCard className="h-10 w-10 mx-auto mb-3" style={{ color: "#AEAEB2" }} />
          <p className="text-base font-semibold" style={{ color: "#48484A" }}>Aucun plan d&apos;abonnement</p>
          <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>Créez votre premier plan pour commencer à proposer des abonnements.</p>
        </div>
      ) : (
        <motion.div
          className="space-y-3"
          variants={listContainer}
          initial="hidden"
          animate="show"
        >
          {plans.map(plan => (
            <motion.div
              key={plan.id}
              variants={listItem}
              className="rounded-2xl px-5 py-5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", opacity: plan.active ? 1 : 0.6 }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>{plan.name}</p>
                    {!plan.active && (
                      <span className="rounded-md px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#F2F2F7", color: "#8E8E93" }}>
                        Inactif
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-sm" style={{ color: "#8E8E93" }}>{plan.description}</p>
                  )}
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-xl font-black" style={{ color: "#5865F2" }}>{fmt(plan.price_cents)}<span className="text-sm font-normal">/mois</span></span>
                    <span className="text-sm" style={{ color: "#AEAEB2" }}>· 1 séance / {plan.interval_weeks} sem.</span>
                  </div>
                  {plan.stripe_price_id ? (
                    <p className="text-[11px]" style={{ color: "#34C759" }}>✓ Paiement Stripe configuré</p>
                  ) : (
                    <p className="flex items-center gap-1 text-[11px]" style={{ color: "#FF9500" }}><AlertTriangle className="h-3 w-3" /> Clé Stripe manquante — configurez-la dans Réglages</p>
                  )}
                </div>
                <button
                  onClick={() => toggleActive(plan)}
                  className="shrink-0 transition-all"
                  title={plan.active ? "Désactiver" : "Activer"}
                >
                  {plan.active
                    ? <ToggleRight className="h-7 w-7" style={{ color: "#5865F2" }} />
                    : <ToggleLeft  className="h-7 w-7" style={{ color: "#AEAEB2" }} />}
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
