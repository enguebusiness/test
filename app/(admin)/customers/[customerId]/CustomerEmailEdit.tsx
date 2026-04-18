"use client";

import { useState } from "react";
import { Mail, Pencil, Check, X } from "lucide-react";

interface Props {
  customerId: string;
  email: string | null;
}

export function CustomerEmailEdit({ customerId, email }: Props) {
  const [editing, setEditing]           = useState(false);
  const [value, setValue]               = useState(email ?? "");
  const [display, setDisplay]           = useState(email ?? "");
  const [saving, setSaving]             = useState(false);
  const [welcomeSent, setWelcomeSent]   = useState(false);
  const [error, setError]               = useState<string | null>(null);

  async function handleSave() {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || trimmed === display.toLowerCase()) { setEditing(false); return; }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        setDisplay(data.email ?? trimmed);
        setValue(data.email ?? trimmed);
        setEditing(false);
        if (data.welcomeSent) {
          setWelcomeSent(true);
          setTimeout(() => setWelcomeSent(false), 4000);
        }
      } else {
        setError("Erreur lors de la mise à jour");
      }
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1.5 flex-wrap">
        <Mail className="h-3 w-3 shrink-0" style={{ color: "#8E8E93" }} aria-hidden="true" />
        <input
          autoFocus
          type="email"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="email@exemple.com"
          className="rounded-lg px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#5865F2]"
          style={{ background: "#F2F2F7", color: "#1C1C1E", minWidth: 0, width: 200 }}
          onKeyDown={e => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") { setValue(display); setEditing(false); } }}
        />
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded p-1 transition-colors"
          style={{ background: "#EEF0FF", color: "#5865F2" }}
        >
          {saving
            ? <span className="h-3 w-3 block animate-spin rounded-full border-2" style={{ borderColor: "#5865F2", borderTopColor: "transparent" }} />
            : <Check className="h-3 w-3" />}
        </button>
        <button
          onClick={() => { setValue(display); setEditing(false); setError(null); }}
          className="rounded p-1 transition-colors hover:bg-[#F2F2F7]"
        >
          <X className="h-3 w-3" style={{ color: "#8E8E93" }} />
        </button>
        {error && <span className="text-[11px]" style={{ color: "#DC2626" }}>{error}</span>}
      </div>
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="group flex items-center gap-1 text-xs text-left"
      style={{ color: "#8E8E93" }}
    >
      <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="group-hover:underline">{display || "—"}</span>
      <Pencil className="h-2.5 w-2.5 opacity-0 group-hover:opacity-40 transition-opacity" />
      {welcomeSent && (
        <span className="ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "#E8FAF0", color: "#15803D" }}>
          ✓ Email de bienvenue envoyé
        </span>
      )}
    </button>
  );
}
