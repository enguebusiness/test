"use client";

import { useState, useTransition } from "react";
import { Phone, Check } from "lucide-react";

interface Props {
  initial: string;
}

export function RebookingPhoneInput({ initial }: Props) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rebookingPhone: value.trim() || null }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 items-center gap-2 rounded-2xl px-4 py-2.5" style={{ background: "#F2F2F7" }}>
        <Phone className="h-4 w-4 shrink-0" style={{ color: "#8E8E93" }} />
        <input
          type="tel"
          inputMode="tel"
          placeholder="06 12 34 56 78"
          value={value}
          onChange={e => { setValue(e.target.value); setSaved(false); }}
          className="flex-1 bg-transparent text-sm font-medium outline-none"
          style={{ color: "#1C1C1E" }}
        />
      </div>
      <button
        onClick={save}
        disabled={isPending || saved}
        className="shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-60"
        style={{ background: saved ? "#34C759" : "#5865F2" }}
      >
        {saved ? <Check className="h-4 w-4" /> : isPending ? "…" : "Enregistrer"}
      </button>
    </div>
  );
}
