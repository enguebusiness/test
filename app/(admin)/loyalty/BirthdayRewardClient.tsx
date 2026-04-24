"use client";

import { useState, useTransition } from "react";
import { Gift } from "lucide-react";

interface Props {
  initialValue: string;
}

export function BirthdayRewardClient({ initialValue }: Props) {
  const [value, setValue] = useState(initialValue);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = () => {
    startTransition(async () => {
      await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ birthdayReward: value.trim() || null }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={e => { setValue(e.target.value); setSaved(false); }}
          placeholder="ex : -20% sur votre prochaine visite"
          maxLength={200}
          className="flex-1 rounded-xl border px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#0F1B2E]/20"
          style={{ background: "#F5F5F7", borderColor: "transparent", color: "#1C1C1E" }}
        />
        <button
          onClick={handleSave}
          disabled={isPending}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity disabled:opacity-50"
          style={{ background: "#0F1B2E", color: "#FFFFFF" }}
        >
          {saved ? "Enregistré ✓" : "Enregistrer"}
        </button>
      </div>
      <p className="text-xs" style={{ color: "#8E8E93" }}>
        Ce texte sera injecté dans vos e-mails d'anniversaire via la variable <code className="rounded px-1 py-0.5 text-xs" style={{ background: "#F5F5F7" }}>{"{birthdayReward}"}</code>.
      </p>
    </div>
  );
}
