"use client";

import { useState, useTransition } from "react";
import { Plus, X, GripVertical } from "lucide-react";

interface Props {
  initialTags: string[];
}

export function ShopTagsManager({ initialTags }: Props) {
  const [tags, setTags] = useState<string[]>(initialTags);
  const [newTag, setNewTag] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const addTag = () => {
    const t = newTag.trim();
    if (!t) return;
    if (tags.includes(t)) { setError("Ce tag existe déjà"); return; }
    setTags((prev) => [...prev, t]);
    setNewTag("");
    setError(null);
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitTags: tags }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur");
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  return (
    <div
      className="rounded-xl p-5 space-y-4"
      style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
    >
      {/* Tags actuels */}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <div
            key={tag}
            className="flex items-center gap-1.5 rounded px-3 py-1.5"
            style={{
              background: "rgba(229,229,229,0.06)",
              border: "0.5px solid rgba(229,229,229,0.14)",
            }}
          >
            <GripVertical className="h-3 w-3 text-white/20" />
            <span className="text-sm text-white/70">{tag}</span>
            <button
              onClick={() => removeTag(tag)}
              className="ml-1 text-white/25 hover:text-white/60 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Ajouter un tag */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => { setNewTag(e.target.value); setError(null); }}
          onKeyDown={(e) => e.key === "Enter" && addTag()}
          placeholder="Nouveau tag…"
          className="flex-1 rounded px-3 py-2 text-sm outline-none"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "0.5px solid rgba(229,229,229,0.13)",
            color: "rgba(229,229,229,0.8)",
          }}
        />
        <button
          onClick={addTag}
          className="flex items-center gap-1.5 rounded px-3 py-2 text-sm transition-colors"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "0.5px solid rgba(229,229,229,0.14)",
            color: "rgba(229,229,229,0.5)",
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter
        </button>
      </div>

      {error && <p className="text-xs text-red-400/70">{error}</p>}

      {/* Sauvegarder */}
      <button
        onClick={save}
        disabled={isPending}
        className="w-full rounded py-2 text-sm font-medium transition-all disabled:opacity-40"
        style={{
          background: saved ? "rgba(34,197,94,0.09)" : "rgba(229,229,229,0.07)",
          border: saved ? "0.5px solid rgba(34,197,94,0.2)" : "0.5px solid rgba(229,229,229,0.15)",
          color: saved ? "rgba(134,239,172,0.8)" : "rgba(229,229,229,0.6)",
        }}
      >
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer les tags"}
      </button>
    </div>
  );
}
