"use client";

import { useState, useEffect } from "react";
import { Loader2, AlertCircle, Check, CreditCard, Lock } from "lucide-react";

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
  interval_weeks: number;
  stripe_price_id: string | null;
}

function fmt(cents: number) {
  return (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

export function SubscribeView({ shopSlug }: { shopSlug: string }) {
  const [shopName,  setShopName]  = useState("");
  const [plans,     setPlans]     = useState<Plan[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [firstName,    setFirstName]    = useState("");
  const [lastName,     setLastName]     = useState("");
  const [email,        setEmail]        = useState("");
  const [petName,      setPetName]      = useState("");
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/book/${shopSlug}/subscribe`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setInitError(data.error); return; }
        setShopName(data.shopName ?? "");
        setPlans(data.plans ?? []);
        if (data.plans?.length === 1) setSelectedPlan(data.plans[0]);
      })
      .catch(() => setInitError("Impossible de charger les abonnements."))
      .finally(() => setLoading(false));
  }, [shopSlug]);

  const handleSubscribe = async () => {
    if (!selectedPlan || !email.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/book/${shopSlug}/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId:    selectedPlan.id,
          firstName: firstName.trim() || null,
          lastName:  lastName.trim()  || null,
          email:     email.trim(),
          petName:   petName.trim()   || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      window.location.href = data.url;
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8F9FA" }}>
        <Loader2 className="h-10 w-10 animate-spin" style={{ color: "#5865F2" }} />
      </div>
    );
  }

  if (initError || plans.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#F8F9FA" }}>
        <div className="w-full max-w-sm text-center space-y-4">
          <AlertCircle className="h-12 w-12 mx-auto" style={{ color: "#AEAEB2" }} />
          <p className="text-xl font-black" style={{ color: "#1C1C1E" }}>
            {initError ?? "Aucun abonnement disponible"}
          </p>
          <p className="text-sm" style={{ color: "#8E8E93" }}>
            Cette boutique ne propose pas encore d&apos;abonnement en ligne.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "#F8F9FA" }}>
      <div className="mx-auto w-full max-w-sm px-4 py-8 space-y-6">
        {/* Header */}
        <div>
          <p className="text-sm font-semibold" style={{ color: "#8E8E93" }}>{shopName}</p>
          <h1 className="text-2xl font-black mt-1" style={{ color: "#1C1C1E" }}>Abonnement toilettage</h1>
          <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
            Payez chaque mois et bénéficiez d&apos;une séance régulière.
          </p>
        </div>

        {/* Plans */}
        {plans.length > 1 && (
          <div className="space-y-3">
            {plans.map(plan => {
              const sel = selectedPlan?.id === plan.id;
              return (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan)}
                  className="w-full rounded-2xl px-5 py-4 text-left transition-all active:scale-95"
                  style={sel
                    ? { background: "#EEF0FF", border: "2px solid #5865F2" }
                    : { background: "#FFFFFF", border: "2px solid #E5E5EA" }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>{plan.name}</p>
                      {plan.description && (
                        <p className="text-sm mt-0.5" style={{ color: "#8E8E93" }}>{plan.description}</p>
                      )}
                      <p className="text-xs mt-1" style={{ color: "#AEAEB2" }}>
                        1 séance toutes les {plan.interval_weeks} semaines
                      </p>
                    </div>
                    <p className="text-lg font-black shrink-0 ml-4" style={{ color: "#5865F2" }}>
                      {fmt(plan.price_cents)}<span className="text-xs font-normal">/mois</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Single plan display */}
        {plans.length === 1 && selectedPlan && (
          <div className="rounded-2xl px-5 py-5" style={{ background: "#EEF0FF", border: "2px solid #5865F2" }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-base font-bold" style={{ color: "#1C1C1E" }}>{selectedPlan.name}</p>
                {selectedPlan.description && (
                  <p className="text-sm mt-0.5" style={{ color: "#48484A" }}>{selectedPlan.description}</p>
                )}
                <p className="text-xs mt-1" style={{ color: "#8E8E93" }}>
                  1 séance toutes les {selectedPlan.interval_weeks} semaines
                </p>
              </div>
              <p className="text-xl font-black shrink-0 ml-4" style={{ color: "#5865F2" }}>
                {fmt(selectedPlan.price_cents)}<span className="text-sm font-normal">/mois</span>
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        {selectedPlan && (
          <div className="space-y-3">
            <p className="text-sm font-semibold" style={{ color: "#48484A" }}>Vos informations</p>
            {[
              { value: firstName, setter: setFirstName, placeholder: "Prénom",      type: "text"  },
              { value: lastName,  setter: setLastName,  placeholder: "Nom",          type: "text"  },
              { value: email,     setter: setEmail,     placeholder: "Email *",      type: "email" },
              { value: petName,   setter: setPetName,   placeholder: "Nom du chien", type: "text"  },
            ].map(({ value, setter, placeholder, type }) => (
              <input
                key={placeholder}
                type={type}
                value={value}
                onChange={e => setter(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-2xl px-5 py-4 text-base outline-none placeholder:text-[#AEAEB2]"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 rounded-2xl px-4 py-4" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
            <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "#FF3B30" }} />
            <span className="text-base" style={{ color: "#FF3B30" }}>{error}</span>
          </div>
        )}

        {selectedPlan && (
          <>
            <button
              onClick={handleSubscribe}
              disabled={saving || !email.trim()}
              className="w-full rounded-2xl py-5 text-lg font-black text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
              style={{ background: "#5865F2" }}
            >
              {saving
                ? <Loader2 className="h-6 w-6 animate-spin" />
                : <><Lock className="h-5 w-5" /> S&apos;abonner — {fmt(selectedPlan.price_cents)}/mois</>}
            </button>
            <p className="text-center text-xs" style={{ color: "#AEAEB2" }}>
              Paiement sécurisé via Stripe. Résiliable à tout moment.
              <br />Votre premier RDV sera pris directement avec le salon.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
