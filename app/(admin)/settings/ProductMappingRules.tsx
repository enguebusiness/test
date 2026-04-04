"use client";

import { useState, useEffect, useTransition } from "react";
import { Plus, X, Check, TestTube } from "lucide-react";

interface Rule {
  category: string;
  keywords: string[];
}

interface Props {
  visitTags: string[];
}

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

export function ProductMappingRules({ visitTags }: Props) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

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
          // Generate defaults from visit tags
          setRules(visitTags.map(tag => ({ category: tag, keywords: [tag.toLowerCase()] })));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [visitTags]);

  const updateKeywords = (idx: number, value: string) => {
    setRules(prev => prev.map((r, i) =>
      i === idx ? { ...r, keywords: value.split(",").map(k => k.trim()).filter(Boolean) } : r
    ));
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
    <div className="space-y-4">
      <p className="text-xs" style={{ color: T.textTer }}>
        Quand un article arrive de la caisse, ces mots-clés déterminent dans quelle catégorie il est classé.
      </p>

      {/* Rules list */}
      <div className="space-y-2">
        {rules.map((rule, i) => (
          <div key={rule.category} className="rounded-2xl px-4 py-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <p className="text-sm font-semibold mb-1.5" style={{ color: T.text }}>{rule.category}</p>
            <input
              type="text"
              value={rule.keywords.join(", ")}
              onChange={e => updateKeywords(i, e.target.value)}
              placeholder="robe, dress, jupe longue"
              className="w-full rounded-lg px-3 py-1.5 text-xs outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
            />
            <p className="mt-1 text-[10px]" style={{ color: "#AEAEB2" }}>
              Séparez les mots-clés par des virgules
            </p>
          </div>
        ))}
      </div>

      {/* Test simulator */}
      <div className="rounded-2xl px-4 py-3" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}>
        <p className="text-xs font-semibold mb-2" style={{ color: T.textTer }}>Tester un nom de produit</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={testInput}
            onChange={e => { setTestInput(e.target.value); setTestResult(null); }}
            onKeyDown={e => e.key === "Enter" && testMapping()}
            placeholder="Ex: Robe fleurie bleue taille M"
            className="flex-1 rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
          />
          <button
            onClick={testMapping}
            className="shrink-0 flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
            style={{ background: "#EEF0FF", color: T.accent }}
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
  );
}
