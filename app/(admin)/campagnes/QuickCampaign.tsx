"use client";

import { useState, useEffect, useRef } from "react";
import { X, Send, Check, ChevronRight } from "lucide-react";

interface Props {
  visitTags: string[];
  onClose: () => void;
  onCreated: () => void;
}

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

export function QuickCampaign({ visitTags, onClose, onCreated }: Props) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 1: Article
  const [articleName, setArticleName] = useState("");
  const [category, setCategory] = useState("");

  // Step 2: Message
  const [message, setMessage] = useState("");

  // Step 3: Estimation
  const [estimate, setEstimate] = useState<{ count: number; label: string } | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Auto-generate message when article changes
  useEffect(() => {
    if (articleName && !message) {
      setMessage(`Bonjour {firstName},\n\nOn vient de recevoir ${articleName} — on a pensé à vous ! Passez en boutique pour le découvrir.`);
    }
  }, [articleName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch estimate when reaching step 2
  useEffect(() => {
    if (step === 2) {
      setEstimating(true);
      fetch(`/api/admin/campaigns/estimate?category=${encodeURIComponent(category)}`)
        .then(r => r.json())
        .then(data => { setEstimate(data); setEstimating(false); })
        .catch(() => setEstimating(false));
    }
  }, [step, category]);

  const handleSend = async () => {
    setSaving(true);
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: articleName || "Nouveau message",
        type: "ponctuelle",
        objective: "promouvoir",
        status: "active",
        segment_type: category ? null : "tous",
        segment_rules: category ? { tag_contains: category } : null,
        offer: { title: articleName, message },
        channels: ["email"],
        timing: { immediate: true },
      }),
    });
    setSaving(false);
    if (res.ok) {
      onCreated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", maxHeight: "90vh" }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid #F2F2F7" }}>
          <div>
            <p className="text-sm font-bold" style={{ color: T.text }}>Nouveau message</p>
            <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
              {["Quel article ?", "Votre message", "On envoie ?"][step]}
            </p>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        </div>

        {/* Progress */}
        <div className="flex px-5 pt-3 gap-1">
          {[0, 1, 2].map(i => (
            <div key={i} className="flex-1 h-1 rounded-full" style={{ background: i <= step ? T.accent : "#E5E5EA" }} />
          ))}
        </div>

        {/* Content */}
        <div className="p-5 space-y-4" style={{ maxHeight: "calc(90vh - 160px)", overflowY: "auto" }}>

          {/* Step 0: Quel article ? */}
          {step === 0 && (
            <>
              <div>
                <label className="text-xs font-medium" style={{ color: T.textTer }}>Nom de l'article ou nouveauté</label>
                <input
                  type="text" value={articleName} onChange={e => setArticleName(e.target.value)}
                  placeholder="Ex: Nouvelle robe été, Collection capsule..."
                  autoFocus
                  className="w-full mt-1 rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              {visitTags.length > 0 && (
                <div>
                  <label className="text-xs font-medium" style={{ color: T.textTer }}>
                    Catégorie (les clientes qui achètent ça seront ciblées)
                  </label>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <button
                      onClick={() => setCategory("")}
                      className="rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all"
                      style={!category
                        ? { background: T.accent, color: "#FFFFFF" }
                        : { background: "#F2F2F7", color: "#48484A", border: "1px solid #E5E5EA" }
                      }
                    >
                      Toutes les clientes
                    </button>
                    {visitTags.map(tag => (
                      <button
                        key={tag}
                        onClick={() => setCategory(tag)}
                        className="rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all"
                        style={category === tag
                          ? { background: T.accent, color: "#FFFFFF" }
                          : { background: "#F2F2F7", color: "#48484A", border: "1px solid #E5E5EA" }
                        }
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 1: Message */}
          {step === 1 && (
            <div>
              <label className="text-xs font-medium" style={{ color: T.textTer }}>Message à envoyer</label>
              <textarea
                value={message} onChange={e => setMessage(e.target.value)}
                rows={5}
                className="w-full mt-1 rounded-xl px-4 py-3 text-sm resize-none outline-none"
                style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
              />
              <p className="mt-1 text-[11px]" style={{ color: "#AEAEB2" }}>
                {"{firstName}"} sera remplacé par le prénom de chaque cliente.
              </p>
            </div>
          )}

          {/* Step 2: Résumé + envoi */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-2xl p-4" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs" style={{ color: T.textTer }}>Article</span>
                    <span className="text-xs font-semibold" style={{ color: T.text }}>{articleName || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs" style={{ color: T.textTer }}>Ciblage</span>
                    <span className="text-xs font-semibold" style={{ color: T.text }}>
                      {estimating ? "Calcul..." : estimate?.label ?? "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs" style={{ color: T.textTer }}>Destinataires</span>
                    <span className="text-xs font-bold" style={{ color: T.accent }}>
                      {estimating ? "..." : `${estimate?.count ?? 0} clientes`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs" style={{ color: T.textTer }}>Canal</span>
                    <span className="text-xs font-semibold" style={{ color: T.text }}>Email</span>
                  </div>
                </div>
              </div>

              {/* Aperçu message */}
              <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                <div className="px-4 py-2" style={{ background: T.accent }}>
                  <p className="text-[11px] font-semibold text-white truncate">{articleName || "Nouveau message"}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: "#48484A" }}>
                    {message.replace(/\{firstName\}/g, "Marie")}
                  </p>
                </div>
              </div>

              {estimate && estimate.count === 0 && (
                <div className="rounded-xl px-3 py-2" style={{ background: "#FFF3E0" }}>
                  <p className="text-xs" style={{ color: "#FF9500" }}>
                    Aucune cliente ne correspond à ce ciblage. Essayez "Toutes les clientes" ou une autre catégorie.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderTop: "1px solid #F2F2F7" }}>
          {step > 0 ? (
            <button onClick={() => setStep(s => s - 1)} className="text-sm font-medium" style={{ color: T.textTer }}>
              Précédent
            </button>
          ) : <div />}
          {step < 2 ? (
            <button
              onClick={() => setStep(s => s + 1)}
              disabled={step === 0 && !articleName.trim()}
              className="flex items-center gap-1 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
              style={{ background: T.accent }}
            >
              Suivant <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={saving || (estimate?.count ?? 0) === 0}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40"
              style={{ background: "#34C759" }}
            >
              <Send className="h-4 w-4" />
              {saving ? "Envoi..." : `Envoyer à ${estimate?.count ?? 0} clientes`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
