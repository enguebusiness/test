"use client";

import { useState, useTransition } from "react";
import { Plus, Pencil, X, Trash2, Star, Moon, Award, Gem, Sprout, type LucideIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";
import type { RewardRule } from "@/lib/loyalty/evaluate-rules";

const SEGMENT_META: Record<string, { Icon: LucideIcon; label: string; thresholdLabel: string; thresholdUnit: string }> = {
  all:       { Icon: Star,    label: "Toutes les clientes",      thresholdLabel: "", thresholdUnit: "" },
  dormant:   { Icon: Moon,    label: "Clientes endormies",       thresholdLabel: "Absente depuis plus de", thresholdUnit: "jours" },
  loyal:     { Icon: Award,   label: "Grandes fidèles",          thresholdLabel: "À partir de", thresholdUnit: "passages" },
  vip_spend: { Icon: Gem,     label: "Grandes acheteuses",       thresholdLabel: "Dépenses estimées ≥", thresholdUnit: "€" },
  new:       { Icon: Sprout,  label: "Nouvelles clientes",       thresholdLabel: "Maximum", thresholdUnit: "passages au total" },
};

function segmentDescription(rule: RewardRule): string {
  const meta = SEGMENT_META[rule.segment_type];
  if (!meta) return "";
  if (rule.segment_type === "all") return "S'applique à toutes vos clientes";
  if (!rule.segment_threshold) return meta.label;
  return `${meta.thresholdLabel} ${rule.segment_threshold} ${meta.thresholdUnit}`;
}

function rewardDescription(rule: RewardRule): string {
  const threshold = `Après ${rule.visit_threshold} passage${rule.visit_threshold > 1 ? "s" : ""}`;
  let reward = "";
  if (rule.reward_type === "voucher_pct") {
    reward = `→ -${rule.reward_pct ?? 0}% de remise`;
  } else if (rule.reward_type === "voucher_fixed") {
    reward = rule.reward_min_purchase_euros
      ? `→ -${rule.reward_amount_euros}€ à partir de ${rule.reward_min_purchase_euros}€`
      : `→ ${rule.reward_amount_euros}€ offerts`;
  } else {
    reward = `→ ${rule.reward_label ?? "un cadeau"}`;
  }
  if (rule.reward_label && rule.reward_type !== "gift") reward += ` (${rule.reward_label})`;
  return `${threshold} ${reward}`;
}

const EMPTY_RULE: Omit<RewardRule, "id" | "shop_id" | "active" | "created_at" | "updated_at"> = {
  name: "",
  is_default: false,
  priority: 0,
  segment_type: "all",
  segment_threshold: null,
  visit_threshold: 10,
  reward_type: "voucher_pct",
  reward_pct: 20,
  reward_amount_euros: 10,
  reward_min_purchase_euros: null,
  reward_label: null,
};

type DraftRule = typeof EMPTY_RULE & { id?: string };

interface Props {
  initialRules: RewardRule[];
}

export function LoyaltyRulesClient({ initialRules }: Props) {
  const [rules, setRules] = useState<RewardRule[]>(initialRules);
  const [draft, setDraft] = useState<DraftRule | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none bg-white placeholder:text-[#AEAEB2]";
  const inputStyle = { border: "1px solid #E5E5EA", color: "#1C1C1E" };
  const labelClass = "block text-[10px] font-semibold uppercase tracking-widest mb-1.5";
  const labelStyle = { color: "#AEAEB2" };

  const openEdit = (rule: RewardRule) => {
    setDraft({ ...rule });
    setError(null);
  };

  const openCreate = () => {
    setDraft({ ...EMPTY_RULE });
    setError(null);
  };

  const closePanel = () => {
    setDraft(null);
    setError(null);
  };

  const setD = <K extends keyof DraftRule>(key: K, value: DraftRule[K]) =>
    setDraft(prev => prev ? { ...prev, [key]: value } : prev);

  const save = () => {
    if (!draft) return;
    setError(null);
    const isEdit = !!draft.id;
    const url = isEdit ? `/api/admin/loyalty/rules/${draft.id}` : "/api/admin/loyalty/rules";
    const method = isEdit ? "PATCH" : "POST";

    startTransition(async () => {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name || (SEGMENT_META[draft.segment_type]?.label ?? "Nouvelle règle"),
          is_default: draft.segment_type === "all",
          segment_type: draft.segment_type,
          segment_threshold: draft.segment_threshold,
          visit_threshold: draft.visit_threshold,
          reward_type: draft.reward_type,
          reward_pct: draft.reward_type === "voucher_pct" ? draft.reward_pct : null,
          reward_amount_euros: draft.reward_type === "voucher_fixed" ? draft.reward_amount_euros : null,
          reward_min_purchase_euros: draft.reward_type === "voucher_fixed" ? draft.reward_min_purchase_euros : null,
          reward_label: draft.reward_label || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Erreur");
        return;
      }
      const { rule } = await res.json();
      setRules(prev =>
        isEdit ? prev.map(r => r.id === rule.id ? rule : r) : [...prev, rule]
      );
      closePanel();
    });
  };

  const deleteRule = (id: string) => {
    startTransition(async () => {
      const res = await fetch(`/api/admin/loyalty/rules/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRules(prev => prev.filter(r => r.id !== id));
        setConfirmDeleteId(null);
      }
    });
  };

  const defaultRule = rules.find(r => r.segment_type === "all");
  const otherRules = rules.filter(r => r.segment_type !== "all");

  return (
    <motion.div className="space-y-4" variants={listContainer} initial="hidden" animate="show">
      {/* Règle par défaut */}
      {defaultRule ? (
        <motion.div variants={listItem} className="bento-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl mt-0.5" style={{ background: "#FFF9E6" }}><Star className="h-4 w-4" style={{ color: "#D97706" }} /></div>
              <div>
                <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{defaultRule.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{segmentDescription(defaultRule)}</p>
                <p className="text-sm font-medium mt-1.5" style={{ color: "#5865F2" }}>{rewardDescription(defaultRule)}</p>
              </div>
            </div>
            <button
              onClick={() => openEdit(defaultRule)}
              className="shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all hover:bg-[#F2F2F7]"
              style={{ color: "#5865F2", border: "1px solid #C7CCFF", background: "#EEF0FF" }}
            >
              <Pencil className="h-3 w-3" /> Modifier
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div variants={listItem}
          className="rounded-2xl p-5 flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
          style={{ background: "#FFF9E6", border: "1px dashed #FDE68A" }}
          onClick={() => setDraft({ ...EMPTY_RULE, segment_type: "all", name: "Programme standard" })}
        >
          <Star className="h-5 w-5 shrink-0" style={{ color: "#D97706" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#92610A" }}>Ajouter une règle par défaut</p>
            <p className="text-xs" style={{ color: "#B07A20" }}>S'applique à toutes les clientes sans autre règle</p>
          </div>
        </motion.div>
      )}

      {/* Autres règles */}
      {otherRules.map(rule => {
        const meta = SEGMENT_META[rule.segment_type];
        return (
          <motion.div key={rule.id} variants={listItem} className="bento-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {meta && <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl mt-0.5" style={{ background: "#F2F2F7" }}><meta.Icon className="h-4 w-4" style={{ color: "#8E8E93" }} /></div>}
                <div>
                  <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>{rule.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{segmentDescription(rule)}</p>
                  <p className="text-sm font-medium mt-1.5" style={{ color: "#5865F2" }}>{rewardDescription(rule)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => openEdit(rule)}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all hover:bg-[#F2F2F7]"
                  style={{ color: "#5865F2", border: "1px solid #C7CCFF", background: "#EEF0FF" }}
                >
                  <Pencil className="h-3 w-3" /> Modifier
                </button>
                {confirmDeleteId === rule.id ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px]" style={{ color: "#8E8E93" }}>Supprimer ?</span>
                    <button onClick={() => setConfirmDeleteId(null)} className="rounded-xl px-2 py-1.5 text-[10px] font-semibold" style={{ border: "1px solid #E5E5EA", color: "#8E8E93" }}>Non</button>
                    <button onClick={() => deleteRule(rule.id)} disabled={isPending} className="rounded-xl px-2 py-1.5 text-[10px] font-semibold" style={{ background: "#FF3B30", color: "#fff", border: "none" }}>Oui</button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(rule.id)}
                    className="flex items-center justify-center h-8 w-8 rounded-xl transition-all hover:bg-[#FFF5F5]"
                    style={{ color: "#AEAEB2" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* Ajouter */}
      <button
        onClick={openCreate}
        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition-all hover:opacity-80"
        style={{ border: "1px dashed #C7C7CC", color: "#5865F2", background: "#FAFAFA" }}
      >
        <Plus className="h-4 w-4" /> Ajouter un programme
      </button>

      {/* Explication du score */}
      <div className="rounded-2xl px-4 py-3" style={{ background: "#F2F2F7" }}>
        <p className="text-xs" style={{ color: "#8E8E93" }}>
          Si une cliente correspond à plusieurs programmes, elle reçoit automatiquement <strong style={{ color: "#1C1C1E" }}>la meilleure offre</strong>.
        </p>
      </div>

      {/* Panneau d'édition */}
      <AnimatePresence>
        {draft && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/20"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closePanel}
            />
            <motion.div
              className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col overflow-y-auto"
              style={{ background: "#fff", boxShadow: "-4px 0 24px rgba(0,0,0,0.10)" }}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
            >
            {/* Header panneau */}
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
              <h2 className="text-base font-bold" style={{ color: "#1C1C1E" }}>
                {draft.id ? "Modifier le programme" : "Nouveau programme"}
              </h2>
              <button onClick={closePanel} className="rounded-full p-1.5 hover:bg-[#F2F2F7] transition-colors">
                <X className="h-4 w-4" style={{ color: "#8E8E93" }} />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-6 flex-1">
              {/* Pour qui ? */}
              <div>
                <label className={labelClass} style={labelStyle}>Pour qui ?</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(["all", "dormant", "loyal", "vip_spend", "new"] as const).map(seg => {
                    const meta = SEGMENT_META[seg];
                    const active = draft.segment_type === seg;
                    return (
                      <button
                        key={seg}
                        onClick={() => { setD("segment_type", seg); if (seg === "all") setD("segment_threshold", null); }}
                        className="flex flex-col items-center gap-1 rounded-xl p-3 text-center transition-all"
                        style={active
                          ? { background: "#EEF0FF", border: "1px solid #C7CCFF" }
                          : { background: "#FAFAFA", border: "1px solid #E5E5EA" }}
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: active ? "#EEF0FF" : "#F2F2F7" }}><meta.Icon className="h-3.5 w-3.5" style={{ color: active ? "#5865F2" : "#8E8E93" }} /></div>
                        <span className="text-[11px] font-semibold leading-tight" style={{ color: active ? "#5865F2" : "#1C1C1E" }}>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seuil de segment */}
              {draft.segment_type !== "all" && (
                <div>
                  <label className={labelClass} style={labelStyle}>
                    {SEGMENT_META[draft.segment_type]?.thresholdLabel ?? "Valeur"}{" "}
                    <span style={{ color: "#D1D1D6", textTransform: "lowercase" }}>({SEGMENT_META[draft.segment_type]?.thresholdUnit})</span>
                  </label>
                  <input
                    type="number" min={1}
                    value={draft.segment_threshold ?? ""}
                    onChange={e => setD("segment_threshold", e.target.value ? Number(e.target.value) : null)}
                    className={inputClass} style={inputStyle}
                    placeholder="ex : 60"
                  />
                </div>
              )}

              {/* Passages */}
              <div>
                <label className={labelClass} style={labelStyle}>Après combien de passages ?</label>
                <div className="relative">
                  <input
                    type="number" min={1} max={100}
                    value={draft.visit_threshold}
                    onChange={e => setD("visit_threshold", Number(e.target.value))}
                    className={inputClass} style={inputStyle}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#AEAEB2" }}>passages</span>
                </div>
              </div>

              {/* Récompense */}
              <div>
                <label className={labelClass} style={labelStyle}>Quelle récompense ?</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: "voucher_pct",   label: "Remise %"    },
                    { value: "voucher_fixed", label: "Bon fixe €"  },
                    { value: "gift",          label: "Cadeau"      },
                  ] as const).map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setD("reward_type", value)}
                      className="rounded-xl py-2.5 text-sm font-semibold transition-all"
                      style={draft.reward_type === value
                        ? { background: "#EEF0FF", border: "1px solid #C7CCFF", color: "#5865F2" }
                        : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Montant selon type */}
              {draft.reward_type === "voucher_pct" && (
                <div>
                  <label className={labelClass} style={labelStyle}>Pourcentage de remise</label>
                  <div className="relative">
                    <input
                      type="number" min={1} max={80}
                      value={draft.reward_pct ?? ""}
                      onChange={e => setD("reward_pct", Number(e.target.value))}
                      className={inputClass} style={inputStyle}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#AEAEB2" }}>%</span>
                  </div>
                </div>
              )}

              {draft.reward_type === "voucher_fixed" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} style={labelStyle}>Montant offert</label>
                    <div className="relative">
                      <input
                        type="number" min={1}
                        value={draft.reward_amount_euros ?? ""}
                        onChange={e => setD("reward_amount_euros", Number(e.target.value))}
                        className={inputClass} style={inputStyle}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#AEAEB2" }}>€</span>
                    </div>
                  </div>
                  <div>
                    <label className={labelClass} style={labelStyle}>À partir de <span style={{ color: "#D1D1D6" }}>optionnel</span></label>
                    <div className="relative">
                      <input
                        type="number" min={0}
                        value={draft.reward_min_purchase_euros ?? ""}
                        onChange={e => setD("reward_min_purchase_euros", e.target.value ? Number(e.target.value) : null)}
                        placeholder="100"
                        className={inputClass} style={inputStyle}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: "#AEAEB2" }}>€</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Libellé */}
              <div>
                <label className={labelClass} style={labelStyle}>
                  Libellé personnalisé <span style={{ color: "#D1D1D6" }}>— optionnel</span>
                </label>
                <input
                  type="text"
                  value={draft.reward_label ?? ""}
                  onChange={e => setD("reward_label", e.target.value || null)}
                  placeholder={
                    draft.reward_type === "voucher_pct" ? `-${draft.reward_pct ?? 20}% sur votre prochaine visite`
                    : draft.reward_type === "voucher_fixed" ? `${draft.reward_amount_euros ?? 10}€ offerts`
                    : "ex : une bougie offerte"
                  }
                  className={inputClass} style={inputStyle}
                />
              </div>

              {/* Nom de la règle */}
              <div>
                <label className={labelClass} style={labelStyle}>Nom du programme</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={e => setD("name", e.target.value)}
                  placeholder={SEGMENT_META[draft.segment_type]?.label ?? "Nouveau programme"}
                  className={inputClass} style={inputStyle}
                />
              </div>

              {error && <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>}

              <button
                onClick={save}
                disabled={isPending}
                className="w-full rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-40"
                style={{ background: "#5865F2", color: "#fff" }}
              >
                {isPending ? "Enregistrement…" : draft.id ? "Enregistrer les modifications" : "Créer le programme"}
              </button>
            </div>
          </motion.div>
        </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
