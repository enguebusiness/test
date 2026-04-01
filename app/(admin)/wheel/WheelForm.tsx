"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Send, Save, ChevronLeft } from "lucide-react";
import { motion } from "framer-motion";

const PALETTE = [
  "#5865F2", "#22C55E", "#FF9500", "#FF375F",
  "#AF52DE", "#FF6B00", "#0EA5E9", "#F59E0B",
];

interface Prize {
  label: string;
  description: string;
  weight: number;
  color: string;
}

interface WheelFormProps {
  campaignId?: string;
  initialTitle?: string;
  initialPrizes?: Prize[];
  onSaved?: (id: string) => void;
  onCancel?: () => void;
}

function WheelPreview({ prizes }: { prizes: Prize[] }) {
  const totalWeight = prizes.reduce((s, p) => s + (p.weight || 1), 0);
  const cx = 80, cy = 80, r = 70;

  let segments: Array<{ d: string; color: string; label: string; midAngle: number }> = [];
  let startAngle = -90; // start from top

  for (const prize of prizes) {
    const weight = prize.weight || 1;
    const angle = (weight / totalWeight) * 360;
    const endAngle = startAngle + angle;
    const midAngle = startAngle + angle / 2;

    const toRad = (a: number) => (a * Math.PI) / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle));
    const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(endAngle));
    const y2 = cy + r * Math.sin(toRad(endAngle));
    const largeArc = angle > 180 ? 1 : 0;

    segments.push({
      d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
      color: prize.color || "#E5E5EA",
      label: prize.label || "?",
      midAngle,
    });

    startAngle = endAngle;
  }

  return (
    <div className="flex items-center justify-center">
      <div className="relative">
        {/* Arrow indicator */}
        <div className="absolute left-1/2 -top-2 -translate-x-1/2 text-[#1C1C1E] text-lg z-10">▼</div>
        <svg width={160} height={160} viewBox="0 0 160 160">
          {prizes.length === 0 ? (
            <circle cx={cx} cy={cy} r={r} fill="#F2F2F7" />
          ) : (
            segments.map((seg, i) => (
              <g key={i}>
                <path d={seg.d} fill={seg.color} stroke="#FFFFFF" strokeWidth={1.5} />
              </g>
            ))
          )}
          {/* Hub */}
          <circle cx={cx} cy={cy} r={16} fill="#FFFFFF" stroke="#E5E5EA" strokeWidth={2} />
          <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#8E8E93" fontWeight="700">🎡</text>
        </svg>
      </div>
    </div>
  );
}

export function WheelForm({ campaignId, initialTitle = "", initialPrizes = [], onSaved, onCancel }: WheelFormProps) {
  const [title, setTitle] = useState(initialTitle || "Roue de la Fortune");
  const [prizes, setPrizes] = useState<Prize[]>(
    initialPrizes.length > 0
      ? initialPrizes
      : [
          { label: "Café offert", description: "", weight: 30, color: PALETTE[0] },
          { label: "-10% sur votre prochain achat", description: "", weight: 40, color: PALETTE[1] },
          { label: "Livraison offerte", description: "", weight: 20, color: PALETTE[2] },
          { label: "Cadeau mystère", description: "", weight: 10, color: PALETTE[3] },
        ]
  );
  const [isPending, startTransition] = useTransition();
  const [isSending, setIsSending] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(campaignId ?? null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const totalWeight = prizes.reduce((s, p) => s + (p.weight || 1), 0);

  const addPrize = () => {
    const usedColors = new Set(prizes.map((p) => p.color));
    const nextColor = PALETTE.find((c) => !usedColors.has(c)) ?? PALETTE[prizes.length % PALETTE.length];
    setPrizes([...prizes, { label: "", description: "", weight: 10, color: nextColor }]);
  };

  const removePrize = (i: number) => setPrizes(prizes.filter((_, idx) => idx !== i));

  const updatePrize = (i: number, field: keyof Prize, value: string | number) => {
    setPrizes(prizes.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)));
  };

  const handleSave = () => {
    if (prizes.length === 0) { setMessage({ type: "error", text: "Ajoutez au moins un lot" }); return; }
    if (prizes.some((p) => !p.label.trim())) { setMessage({ type: "error", text: "Chaque lot doit avoir un nom" }); return; }
    setMessage(null);

    startTransition(async () => {
      const method = savedId ? "PATCH" : "POST";
      const url = savedId ? `/api/wheel/campaigns/${savedId}` : "/api/wheel/campaigns";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, prizes }),
      });
      const data = await res.json();
      if (!res.ok) { setMessage({ type: "error", text: data.error }); return; }
      const id = data.id ?? savedId;
      setSavedId(id);
      setMessage({ type: "success", text: "Brouillon enregistré ✓" });
      onSaved?.(id);
    });
  };

  const handleSend = async () => {
    if (!savedId) { setMessage({ type: "error", text: "Enregistrez d'abord le brouillon" }); return; }
    if (!confirm(`Envoyer la roue "${title}" à tous(tes) vos client(e)s par email ?`)) return;

    setIsSending(true);
    setMessage(null);
    const res = await fetch(`/api/wheel/campaigns/${savedId}/send`, { method: "POST" });
    const data = await res.json();
    setIsSending(false);

    if (!res.ok) { setMessage({ type: "error", text: data.error }); return; }
    setMessage({ type: "success", text: `✓ Envoyé à ${data.sentCount} client(e)${data.sentCount > 1 ? "s" : ""}` });
  };

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        {onCancel && (
          <button onClick={onCancel} className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[#F2F2F7] transition-colors" style={{ color: "#8E8E93" }}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <div>
          <h2 className="text-lg font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
            {savedId ? "Modifier la roue" : "Nouvelle roue"}
          </h2>
          <p className="text-xs" style={{ color: "#8E8E93" }}>Configurez les lots et envoyez par email</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form — 3/5 */}
        <div className="space-y-5 lg:col-span-3">

          {/* Titre */}
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Titre de la campagne</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-2xl px-4 py-3 text-sm outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
            />
          </div>

          {/* Lots */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Lots à gagner</label>
              <button
                onClick={addPrize}
                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[#F2F2F7]"
                style={{ color: "#5865F2" }}
              >
                <Plus className="h-3.5 w-3.5" /> Ajouter un lot
              </button>
            </div>

            <div className="space-y-3">
              {prizes.map((prize, i) => (
                <div key={i} className="rounded-2xl p-4 space-y-3" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                  <div className="flex items-center gap-3">
                    {/* Color picker */}
                    <div className="flex gap-1.5 flex-wrap shrink-0">
                      {PALETTE.map((c) => (
                        <button
                          key={c}
                          onClick={() => updatePrize(i, "color", c)}
                          className="h-5 w-5 rounded-full transition-transform"
                          style={{
                            background: c,
                            outline: prize.color === c ? `2px solid ${c}` : "none",
                            outlineOffset: "2px",
                            transform: prize.color === c ? "scale(1.15)" : "scale(1)",
                          }}
                        />
                      ))}
                    </div>
                    <button onClick={() => removePrize(i)} className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-[#FFE5E5] transition-colors" style={{ color: "#FF3B30" }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={prize.label}
                      onChange={(e) => updatePrize(i, "label", e.target.value)}
                      placeholder="Nom du lot *"
                      className="rounded-xl px-3 py-2.5 text-sm outline-none col-span-2"
                      style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                    />
                    <input
                      value={prize.description}
                      onChange={(e) => updatePrize(i, "description", e.target.value)}
                      placeholder="Description (optionnel)"
                      className="rounded-xl px-3 py-2.5 text-sm outline-none col-span-2"
                      style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                    />
                    <div>
                      <label className="mb-1 block text-[10px] font-medium" style={{ color: "#8E8E93" }}>
                        Poids : {prize.weight} ({Math.round((prize.weight / totalWeight) * 100)}%)
                      </label>
                      <input
                        type="range" min={1} max={100} value={prize.weight}
                        onChange={(e) => updatePrize(i, "weight", Number(e.target.value))}
                        className="w-full"
                        style={{ accentColor: prize.color }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message */}
          {message && (
            <p className="rounded-xl px-4 py-3 text-sm font-medium"
              style={message.type === "success"
                ? { background: "#E8FAF0", color: "#15803D", border: "1px solid #BBF7D0" }
                : { background: "#FFE5E5", color: "#DC2626", border: "1px solid #FECACA" }
              }
            >
              {message.text}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={isPending}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold transition-all disabled:opacity-60"
              style={{ background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFF" }}
            >
              <Save className="h-4 w-4" />
              {isPending ? "Enregistrement…" : "Enregistrer le brouillon"}
            </button>
            <button
              onClick={handleSend}
              disabled={isSending || !savedId}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white transition-all disabled:opacity-60"
              style={{ background: savedId ? "linear-gradient(90deg, #22C55E, #16A34A)" : "#E5E5EA" }}
            >
              <Send className="h-4 w-4" />
              {isSending ? "Envoi…" : "Envoyer par email"}
            </button>
          </div>
        </div>

        {/* Preview — 2/5 */}
        <div className="lg:col-span-2">
          <div className="rounded-3xl p-5 sticky top-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>Aperçu de la roue</p>
            <WheelPreview prizes={prizes} />
            <div className="mt-4 space-y-1.5">
              {prizes.map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color || "#E5E5EA" }} />
                  <span className="flex-1 truncate" style={{ color: "#48484A" }}>{p.label || "—"}</span>
                  <span className="shrink-0 font-semibold tabular-nums" style={{ color: "#AEAEB2" }}>
                    {Math.round(((p.weight || 1) / totalWeight) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
