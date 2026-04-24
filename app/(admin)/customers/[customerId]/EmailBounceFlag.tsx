"use client";
import { useState } from "react";

interface Props {
  customerId: string;
  hasBounce: boolean;
}

export function EmailBounceFlag({ customerId, hasBounce: initialHasBounce }: Props) {
  const [hasBounce, setHasBounce] = useState(initialHasBounce);
  const [saving, setSaving] = useState(false);

  async function flag() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/customers/${customerId}/flag-bounce`, { method: "POST" });
      if (res.ok) setHasBounce(true);
    } finally {
      setSaving(false);
    }
  }

  async function clear() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/customers/${customerId}/flag-bounce`, { method: "DELETE" });
      if (res.ok) setHasBounce(false);
    } finally {
      setSaving(false);
    }
  }

  if (hasBounce) {
    return (
      <div className="flex items-start gap-3 rounded-2xl p-4" style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
        <span className="text-lg leading-none">⚠️</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold" style={{ color: "#DC2626" }}>Email problématique</p>
          <p className="mt-0.5 text-xs" style={{ color: "#B91C1C" }}>
            La boîte de cette cliente est pleine ou l'adresse est incorrecte — les emails ne lui parviennent pas. Demandez-lui son adresse email à jour lors de sa prochaine visite et corrigez-la ici.
          </p>
        </div>
        <button
          onClick={clear}
          disabled={saving}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all"
          style={{ background: "#fff", color: "#DC2626", border: "1px solid #FECACA", opacity: saving ? 0.6 : 1 }}
        >
          {saving ? "…" : "Résolu"}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={flag}
      disabled={saving}
      className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all hover:opacity-80"
      style={{ background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA", opacity: saving ? 0.6 : 1 }}
    >
      {saving ? "…" : "⚠ Signaler email problématique"}
    </button>
  );
}
