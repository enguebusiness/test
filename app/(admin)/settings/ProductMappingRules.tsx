"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { Plus, X, Check, TestTube, ChevronDown, Upload } from "lucide-react";

interface Rule {
  category: string;
  keywords: string[];
}

interface Props {
  visitTags: string[];
}

const T = { text: "#1C1C1E", textSec: "#3C3C43", textTer: "#8E8E93", accent: "#5865F2", accentLight: "#EEF0FF", border: "#E5E5EA", bg: "#F8F9FA" };

// ─── Chip ────────────────────────────────────────────────────────────────────

function Chip({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
      style={{ background: T.accentLight, color: T.accent, border: `1px solid #D4D8FD` }}>
      {label}
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity">
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
}

// ─── Bulk Import Modal ────────────────────────────────────────────────────────

function BulkImportModal({
  rules,
  onImport,
  onClose,
}: {
  rules: Rule[];
  onImport: (updated: Rule[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{ kw: string; category: string | null }[]>([]);
  const [selectedCat, setSelectedCat] = useState<Record<number, string>>({});

  const analyze = () => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    const result = lines.map(kw => {
      const nameLc = kw.toLowerCase();
      const match = rules.find(r => r.keywords.some(k => nameLc.includes(k.toLowerCase())));
      return { kw, category: match?.category ?? null };
    });
    setPreview(result);
    // Pre-fill selections
    const sel: Record<number, string> = {};
    result.forEach((r, i) => { if (r.category) sel[i] = r.category; });
    setSelectedCat(sel);
  };

  const apply = () => {
    const updated = rules.map(r => ({ ...r, keywords: [...r.keywords] }));
    preview.forEach((p, i) => {
      const cat = selectedCat[i];
      if (!cat) return;
      const rule = updated.find(r => r.category === cat);
      const kw = p.kw.toLowerCase().trim();
      if (rule && !rule.keywords.includes(kw)) rule.keywords.push(kw);
    });
    onImport(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        style={{ background: "#FFFFFF", maxHeight: "85dvh", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between shrink-0">
          <div>
            <p className="text-base font-bold" style={{ color: T.text }}>Import en masse</p>
            <p className="text-xs mt-0.5" style={{ color: T.textTer }}>Collez une liste de produits, un par ligne</p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 transition-colors hover:bg-[#F2F2F7]">
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-4 min-h-0">
          {/* Textarea */}
          <textarea
            value={text}
            onChange={e => { setText(e.target.value); setPreview([]); }}
            placeholder={"Robe fleurie bleue\nJupe longue noire\nT-shirt blanc oversize\nBaskets blanches…"}
            rows={6}
            className="w-full rounded-2xl px-3.5 py-3 text-sm outline-none resize-none"
            style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text, lineHeight: 1.6 }}
          />
          <button
            onClick={analyze}
            disabled={!text.trim()}
            className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
            style={{ background: T.accent, color: "#fff" }}
          >
            Analyser
          </button>

          {/* Preview */}
          {preview.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold" style={{ color: T.textTer }}>Résultats — choisissez la catégorie pour chaque produit</p>
              {preview.map((p, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl px-3 py-2"
                  style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                  <span className="flex-1 text-xs truncate" style={{ color: T.text }}>{p.kw}</span>
                  <select
                    value={selectedCat[i] ?? ""}
                    onChange={e => setSelectedCat(prev => ({ ...prev, [i]: e.target.value }))}
                    className="rounded-lg px-2 py-1 text-[11px] font-medium outline-none shrink-0"
                    style={{ background: selectedCat[i] ? T.accentLight : "#FFF7ED", color: selectedCat[i] ? T.accent : "#C2410C", border: "1px solid " + (selectedCat[i] ? "#D4D8FD" : "#FED7AA") }}
                  >
                    <option value="">Non classé</option>
                    {rules.map(r => <option key={r.category} value={r.category}>{r.category}</option>)}
                  </select>
                </div>
              ))}
              <button
                onClick={apply}
                className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all"
                style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }}
              >
                Importer {preview.filter((_, i) => selectedCat[i]).length} mots-clés
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function ProductMappingRules({ visitTags }: Props) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [showBulk, setShowBulk] = useState(false);

  // New category form
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const newCatRef = useRef<HTMLInputElement>(null);

  // Per-card keyword input
  const [kwInputs, setKwInputs] = useState<Record<number, string>>({});

  // Test simulator
  const [testInput, setTestInput] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/pos/mapping-rules")
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setRules(data);
        } else {
          setRules(visitTags.map(tag => ({ category: tag, keywords: [tag.toLowerCase()] })));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [visitTags]);

  useEffect(() => {
    if (addingCat) setTimeout(() => newCatRef.current?.focus(), 50);
  }, [addingCat]);

  const removeKeyword = (ruleIdx: number, kwIdx: number) => {
    setRules(prev => prev.map((r, i) =>
      i === ruleIdx ? { ...r, keywords: r.keywords.filter((_, j) => j !== kwIdx) } : r
    ));
    setSaved(false);
  };

  const addKeyword = (ruleIdx: number) => {
    const raw = kwInputs[ruleIdx] ?? "";
    const newKws = raw.split(",").map(k => k.trim().toLowerCase()).filter(Boolean);
    if (!newKws.length) return;
    setRules(prev => prev.map((r, i) =>
      i === ruleIdx ? { ...r, keywords: [...new Set([...r.keywords, ...newKws])] } : r
    ));
    setKwInputs(prev => ({ ...prev, [ruleIdx]: "" }));
    setSaved(false);
  };

  const removeRule = (idx: number) => {
    setRules(prev => prev.filter((_, i) => i !== idx));
    setSaved(false);
  };

  const addCategory = () => {
    const name = newCatName.trim();
    if (!name || rules.some(r => r.category.toLowerCase() === name.toLowerCase())) return;
    setRules(prev => [...prev, { category: name, keywords: [name.toLowerCase()] }]);
    setNewCatName("");
    setAddingCat(false);
    setSaved(false);
  };

  const testMapping = () => {
    if (!testInput.trim()) return;
    const nameLc = testInput.toLowerCase().trim();
    for (const rule of rules) {
      for (const kw of rule.keywords) {
        if (nameLc.includes(kw.toLowerCase())) {
          setTestResult(`✓ "${testInput}" → ${rule.category}`);
          return;
        }
      }
    }
    setTestResult(`✗ "${testInput}" → Autre (aucune règle ne matche)`);
  };

  const save = () => {
    startTransition(async () => {
      const res = await fetch("/api/admin/pos/mapping-rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });
  };

  if (loading) return <p className="text-sm" style={{ color: T.textTer }}>Chargement…</p>;

  return (
    <>
      {showBulk && (
        <BulkImportModal
          rules={rules}
          onImport={updated => { setRules(updated); setSaved(false); }}
          onClose={() => setShowBulk(false)}
        />
      )}

      <div className="space-y-3">
        {/* Toolbar */}
        <div className="flex items-center justify-between">
          <p className="text-xs" style={{ color: T.textTer }}>
            {rules.length} catégorie{rules.length !== 1 ? "s" : ""}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowBulk(true)}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[#F2F2F7]"
              style={{ color: T.textSec, border: `1px solid ${T.border}` }}
            >
              <Upload className="h-3 w-3" /> Import en masse
            </button>
            <button
              onClick={() => setAddingCat(true)}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{ background: T.accentLight, color: T.accent }}
            >
              <Plus className="h-3 w-3" /> Catégorie
            </button>
          </div>
        </div>

        {/* New category inline form */}
        {addingCat && (
          <div className="flex gap-2 rounded-2xl px-3 py-2.5"
            style={{ background: T.accentLight, border: `1px solid #D4D8FD` }}>
            <input
              ref={newCatRef}
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") addCategory(); if (e.key === "Escape") { setAddingCat(false); setNewCatName(""); } }}
              placeholder="Nom de la catégorie (ex: Bijoux)"
              className="flex-1 bg-transparent text-sm outline-none"
              style={{ color: T.text }}
            />
            <button onClick={addCategory} className="rounded-lg p-1 transition-colors hover:bg-white/60">
              <Check className="h-4 w-4" style={{ color: T.accent }} />
            </button>
            <button onClick={() => { setAddingCat(false); setNewCatName(""); }} className="rounded-lg p-1 transition-colors hover:bg-white/60">
              <X className="h-4 w-4" style={{ color: T.textTer }} />
            </button>
          </div>
        )}

        {/* Rule cards */}
        {rules.map((rule, i) => (
          <div key={rule.category} className="rounded-2xl overflow-hidden"
            style={{ border: `1px solid ${T.border}`, background: "#FFFFFF" }}>
            {/* Card header */}
            <div className="flex items-center justify-between px-4 py-3"
              style={{ borderBottom: rule.keywords.length > 0 ? `1px solid ${T.border}` : undefined, background: T.bg }}>
              <p className="text-sm font-bold" style={{ color: T.text }}>{rule.category}</p>
              <button
                onClick={() => removeRule(i)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium transition-colors hover:bg-red-50"
                style={{ color: "#8E8E93" }}
              >
                <X className="h-3 w-3" /> Supprimer
              </button>
            </div>

            {/* Keywords */}
            <div className="px-4 py-3 space-y-2.5">
              {/* Chips */}
              {rule.keywords.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {rule.keywords.map((kw, j) => (
                    <Chip key={kw} label={kw} onRemove={() => removeKeyword(i, j)} />
                  ))}
                </div>
              ) : (
                <p className="text-[11px]" style={{ color: T.textTer }}>Aucun mot-clé — ajoutez-en ci-dessous</p>
              )}

              {/* Inline keyword input */}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={kwInputs[i] ?? ""}
                  onChange={e => setKwInputs(prev => ({ ...prev, [i]: e.target.value }))}
                  onKeyDown={e => { if (e.key === "Enter") addKeyword(i); }}
                  placeholder="robe, dress, jupe…"
                  className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-xs outline-none"
                  style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }}
                />
                <button
                  onClick={() => addKeyword(i)}
                  disabled={!kwInputs[i]?.trim()}
                  className="shrink-0 flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-30"
                  style={{ background: T.accentLight, color: T.accent }}
                >
                  <Plus className="h-3 w-3" /> Ajouter
                </button>
              </div>
            </div>
          </div>
        ))}

        {rules.length === 0 && !addingCat && (
          <div className="rounded-2xl py-8 text-center" style={{ border: `1px dashed ${T.border}` }}>
            <p className="text-sm" style={{ color: T.textTer }}>Aucune catégorie configurée</p>
            <button onClick={() => setAddingCat(true)} className="mt-2 text-xs font-semibold" style={{ color: T.accent }}>
              + Créer la première
            </button>
          </div>
        )}

        {/* Test simulator */}
        <div className="rounded-2xl px-4 py-3" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
          <p className="text-xs font-semibold mb-2" style={{ color: T.textTer }}>Tester un nom de produit</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={testInput}
              onChange={e => { setTestInput(e.target.value); setTestResult(null); }}
              onKeyDown={e => e.key === "Enter" && testMapping()}
              placeholder="Ex: Robe fleurie bleue taille M"
              className="flex-1 rounded-xl px-3 py-1.5 text-xs outline-none"
              style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
            />
            <button
              onClick={testMapping}
              className="shrink-0 flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{ background: T.accentLight, color: T.accent }}
            >
              <TestTube className="h-3 w-3" /> Tester
            </button>
          </div>
          {testResult && (
            <p className="mt-2 text-xs font-medium" style={{ color: testResult.startsWith("✓") ? "#15803D" : "#FF9500" }}>
              {testResult}
            </p>
          )}
        </div>

        {/* Save */}
        <button
          onClick={save}
          disabled={isPending}
          className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
          style={saved
            ? { background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#16A34A" }
            : { background: T.accent, color: "#FFFFFF" }
          }
        >
          {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer les règles"}
        </button>
      </div>
    </>
  );
}
