"use client";

import { useState, useTransition } from "react";
import { Plus, Pencil, Trash2, X, GripVertical, Award } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

export interface LoyaltyReward {
  id: string;
  name: string;
  points_cost: number;
  sort_order: number;
}

const EMOJI_PRESETS = ["🎁", "🧴", "💰", "🍖", "✂️", "🛍️", "🐾", "🌟", "🎀", "🍬", "✨", "🎂", "🪮", "💐", "🎊", "🏅"];

const REWARD_COLORS = [
  "linear-gradient(135deg, #22C55E, #16A34A)",
  "linear-gradient(135deg, #6366F1, #4F46E5)",
  "linear-gradient(135deg, #F59E0B, #D97706)",
  "linear-gradient(135deg, #EC4899, #DB2777)",
  "linear-gradient(135deg, #0EA5E9, #0284C7)",
  "linear-gradient(135deg, #14B8A6, #0D9488)",
];

function getColor(idx: number) {
  return REWARD_COLORS[idx % REWARD_COLORS.length];
}

function extractEmoji(name: string): { emoji: string; label: string } {
  const match = name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u);
  if (match) return { emoji: match[1], label: name.slice(match[0].length) };
  return { emoji: "🎁", label: name };
}

interface DraftReward {
  id?: string;
  emoji: string;
  label: string;
  points_cost: number;
}

const EMPTY: DraftReward = { emoji: "🎁", label: "", points_cost: 100 };

export function LoyaltyRewardsClient({ initialRewards, loyaltyMode = "points" }: { initialRewards: LoyaltyReward[]; loyaltyMode?: "visits" | "points" }) {
  const unitLabel = loyaltyMode === "visits" ? "visite" : "point";
  const unitLabelPlural = loyaltyMode === "visits" ? "visites" : "points";
  const unitShort = loyaltyMode === "visits" ? "vis." : "pts";
  const [rewards, setRewards] = useState<LoyaltyReward[]>(initialRewards);
  const [draft, setDraft] = useState<DraftReward | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => { setDraft({ ...EMPTY }); setError(null); };
  const openEdit = (r: LoyaltyReward) => {
    const { emoji, label } = extractEmoji(r.name);
    setDraft({ id: r.id, emoji, label, points_cost: r.points_cost });
    setError(null);
  };
  const close = () => { setDraft(null); setError(null); };

  const save = () => {
    if (!draft || !draft.label.trim()) { setError("Nom obligatoire"); return; }
    if (!draft.points_cost || draft.points_cost < 1) { setError("Points invalides"); return; }
    setError(null);
    const name = `${draft.emoji} ${draft.label.trim()}`;
    const isEdit = !!draft.id;
    const url = isEdit ? `/api/admin/loyalty/rewards/${draft.id}` : "/api/admin/loyalty/rewards";

    startTransition(async () => {
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, points_cost: draft.points_cost, sort_order: isEdit ? undefined : rewards.length }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Erreur"); return; }
      const { reward } = await res.json();
      setRewards(prev => isEdit ? prev.map(r => r.id === reward.id ? reward : r) : [...prev, reward]);
      close();
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const res = await fetch(`/api/admin/loyalty/rewards/${id}`, { method: "DELETE" });
      if (res.ok) { setRewards(prev => prev.filter(r => r.id !== id)); setConfirmDeleteId(null); }
    });
  };

  const inputClass = "w-full rounded-xl px-3 py-2.5 text-sm outline-none bg-white placeholder:text-[#AEAEB2]";
  const inputStyle = { border: "1px solid #E5E5EA", color: "#1C1C1E" };
  const labelClass = "block text-[10px] font-semibold uppercase tracking-widest mb-2";

  return (
    <div>
      <motion.div className="space-y-3" variants={listContainer} initial="hidden" animate="show">

        {rewards.length === 0 && (
          <motion.div variants={listItem} className="rounded-2xl p-8 text-center" style={{ border: "1px dashed #E5E5EA", background: "#FAFAFA" }}>
            <div className="flex justify-center mb-3"><Award className="h-8 w-8" style={{ color: "#AEAEB2" }} /></div>
            <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Aucune récompense configurée</p>
            <p className="text-xs mt-1" style={{ color: "#8E8E93" }}>Créez vos premières récompenses</p>
          </motion.div>
        )}

        {rewards.map((r, idx) => {
          const { emoji, label } = extractEmoji(r.name);
          return (
            <motion.div
              key={r.id}
              variants={listItem}
              className="flex items-center gap-4 rounded-2xl p-4"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
            >
              {/* Drag handle hint */}
              <GripVertical className="h-4 w-4 shrink-0 opacity-20" style={{ color: "#8E8E93" }} />

              {/* Emoji circle */}
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl"
                style={{ background: getColor(idx) }}
              >
                {emoji}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate" style={{ color: "#1C1C1E" }}>{label}</p>
                <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{r.points_cost} {unitLabelPlural} nécessaires</p>
              </div>

              {/* Points badge */}
              <div
                className="shrink-0 rounded-full px-3 py-1 text-xs font-bold tabular-nums"
                style={{ background: "#EEF0FF", color: "#5865F2" }}
              >
                {r.points_cost} {unitShort}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => openEdit(r)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl transition-all hover:bg-[#EEF0FF]"
                  style={{ color: "#5865F2" }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {confirmDeleteId === r.id ? (
                  <div className="flex items-center gap-1">
                    <button onClick={() => setConfirmDeleteId(null)} className="rounded-xl px-2 py-1 text-[10px] font-semibold" style={{ border: "1px solid #E5E5EA", color: "#8E8E93" }}>Non</button>
                    <button onClick={() => remove(r.id)} disabled={isPending} className="rounded-xl px-2 py-1 text-[10px] font-semibold" style={{ background: "#FF3B30", color: "#fff" }}>Oui</button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(r.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl transition-all hover:bg-[#FFF5F5]"
                    style={{ color: "#AEAEB2" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* Add button — en mode visits, 1 seule récompense */}
        {(loyaltyMode === "points" || rewards.length === 0) && (
          <motion.button
            variants={listItem}
            onClick={openCreate}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold transition-all hover:opacity-80"
            style={{ border: "1px dashed #C7CCFF", color: "#5865F2", background: "#FAFAFE" }}
          >
            <Plus className="h-4 w-4" />
            {loyaltyMode === "visits" ? "Définir la récompense" : "Ajouter une récompense"}
          </motion.button>
        )}

      </motion.div>

      {/* Edit / Create panel */}
      <AnimatePresence>
        {draft && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/20"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={close}
            />
            <motion.div
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl md:bottom-auto md:left-auto md:right-0 md:top-0 md:h-full md:w-full md:max-w-sm md:rounded-none"
              style={{ background: "#FFFFFF", boxShadow: "0 -4px 32px rgba(0,0,0,0.12)" }}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
                <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>
                  {draft.id ? "Modifier la récompense" : "Nouvelle récompense"}
                </h2>
                <button onClick={close} className="rounded-full p-1.5 hover:bg-[#F2F2F7] transition-colors">
                  <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
                </button>
              </div>

              <div className="flex flex-col gap-5 p-6">
                {/* Preview */}
                <div className="flex items-center gap-3 rounded-2xl p-4" style={{ background: "#F7F7FF", border: "1px solid #E5E5EA" }}>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ background: "linear-gradient(135deg, #6366F1, #4F46E5)" }}>
                    {draft.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: "#1C1C1E" }}>{draft.label || "Nom de la récompense"}</p>
                    <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{draft.points_cost} {unitLabelPlural}</p>
                  </div>
                  <span className="text-xs font-bold rounded-full px-3 py-1" style={{ background: "#EEF0FF", color: "#5865F2" }}>
                    {draft.points_cost} {unitShort}
                  </span>
                </div>

                {/* Emoji picker */}
                <div>
                  <label className={labelClass} style={{ color: "#AEAEB2" }}>Icône</label>
                  <div className="grid grid-cols-8 gap-2">
                    {EMOJI_PRESETS.map(e => (
                      <button
                        key={e}
                        onClick={() => setDraft(prev => prev ? { ...prev, emoji: e } : prev)}
                        className="flex h-10 w-full items-center justify-center rounded-xl text-xl transition-all"
                        style={draft.emoji === e
                          ? { background: "#EEF0FF", border: "2px solid #5865F2" }
                          : { background: "#F2F2F7", border: "2px solid transparent" }}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className={labelClass} style={{ color: "#AEAEB2" }}>Nom de la récompense</label>
                  <input
                    type="text"
                    value={draft.label}
                    onChange={e => setDraft(prev => prev ? { ...prev, label: e.target.value } : prev)}
                    placeholder="ex : Shampoing offert"
                    className={inputClass}
                    style={inputStyle}
                    autoFocus
                  />
                </div>

                {/* Points / Visites */}
                <div>
                  <label className={labelClass} style={{ color: "#AEAEB2" }}>
                    {loyaltyMode === "visits" ? "Offrir après combien de visites ?" : "Points nécessaires"}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      value={draft.points_cost}
                      onChange={e => setDraft(prev => prev ? { ...prev, points_cost: Number(e.target.value) } : prev)}
                      className={inputClass}
                      style={{ ...inputStyle, paddingRight: loyaltyMode === "visits" ? "68px" : "40px" }}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold" style={{ color: "#AEAEB2" }}>{unitShort}</span>
                  </div>
                  {loyaltyMode === "points" && (
                    <p className="mt-1.5 text-[11px]" style={{ color: "#AEAEB2" }}>
                      Équivaut à {draft.points_cost}€ de dépenses cumulées
                    </p>
                  )}
                  {loyaltyMode === "visits" && (
                    <p className="mt-1.5 text-[11px]" style={{ color: "#AEAEB2" }}>
                      La récompense sera déclenchée automatiquement tous les {draft.points_cost} passage{draft.points_cost > 1 ? "s" : ""}
                    </p>
                  )}
                </div>

                {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}

                <button
                  onClick={save}
                  disabled={isPending}
                  className="w-full rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-40"
                  style={{ background: "#5865F2", color: "#fff" }}
                >
                  {isPending ? "Enregistrement…" : draft.id ? "Enregistrer" : "Créer la récompense"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
