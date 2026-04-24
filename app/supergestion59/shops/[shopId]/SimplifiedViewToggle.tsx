"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

interface Props {
  shopId: string;
  initialValue: boolean;
}

export function SimplifiedViewToggle({ shopId, initialValue }: Props) {
  const [enabled, setEnabled] = useState(initialValue);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !enabled;
    setSaving(true);
    try {
      await fetch(`/api/supergestion59/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simplified_view: next }),
      });
      setEnabled(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-200">Vue simplifiée</p>
        <p className="mt-0.5 text-xs text-gray-500">
          {enabled
            ? "Le gérant voit uniquement les stats et les campagnes lancées. Vous gérez tout le reste."
            : "Le gérant a accès à l'interface complète (campagnes, segments, templates…)."}
        </p>
      </div>
      <button
        onClick={toggle}
        disabled={saving}
        className={`relative flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          enabled ? "bg-indigo-600" : "bg-gray-700"
        } ${saving ? "opacity-60" : ""}`}
        role="switch"
        aria-checked={enabled}
      >
        {saving ? (
          <Loader2 className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" />
        ) : (
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
              enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        )}
      </button>
    </div>
  );
}
