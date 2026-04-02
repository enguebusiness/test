"use client";

import { useState } from "react";
import { Pencil, Check, X } from "lucide-react";

interface Props {
  customerId: string;
  firstName: string | null;
  lastName: string | null;
}

export function CustomerNameEdit({ customerId, firstName, lastName }: Props) {
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState(firstName ?? "");
  const [last, setLast] = useState(lastName ?? "");
  const [saving, setSaving] = useState(false);
  const [displayFirst, setDisplayFirst] = useState(firstName ?? "");
  const [displayLast, setDisplayLast] = useState(lastName ?? "");

  const displayName = [displayFirst, displayLast].filter(Boolean).join(" ") || "—";

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ first_name: first, last_name: last }),
      });
      if (res.ok) {
        setDisplayFirst(first);
        setDisplayLast(last);
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <input
          autoFocus
          value={first}
          onChange={e => setFirst(e.target.value)}
          placeholder="Prénom"
          className="rounded-xl px-3 py-1.5 text-lg font-bold focus:outline-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E", minWidth: 0, width: 120 }}
        />
        <input
          value={last}
          onChange={e => setLast(e.target.value)}
          placeholder="Nom"
          className="rounded-xl px-3 py-1.5 text-lg font-bold focus:outline-none"
          style={{ background: "#F2F2F7", color: "#1C1C1E", minWidth: 0, width: 130 }}
          onKeyDown={e => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setEditing(false); }}
        />
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg p-1.5 transition-colors"
          style={{ background: "#EEF0FF", color: "#5865F2" }}
        >
          {saving
            ? <span className="h-4 w-4 block animate-spin rounded-full border-2" style={{ borderColor: "#5865F2", borderTopColor: "transparent" }} />
            : <Check className="h-4 w-4" />}
        </button>
        <button
          onClick={() => { setFirst(displayFirst); setLast(displayLast); setEditing(false); }}
          className="rounded-lg p-1.5 transition-colors hover:bg-[#F2F2F7]"
        >
          <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="group flex items-center gap-2 text-left"
    >
      <h1 className="text-xl font-bold" style={{ color: "#1C1C1E" }}>{displayName}</h1>
      <Pencil className="h-3.5 w-3.5 opacity-0 group-hover:opacity-40 transition-opacity" style={{ color: "#8E8E93" }} />
    </button>
  );
}
