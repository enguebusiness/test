"use client";

import { useState, useTransition } from "react";
import { Plus, X, ChevronRight, ClipboardList } from "lucide-react";

interface Props {
  initialTags: string[];
}

// ─── Structure 3 niveaux ─────────────────────────────────────────────────────

interface TagNode {
  parent: string;
  children: { name: string; grandchildren: string[] }[];
}

function flatToTree(flat: string[]): TagNode[] {
  const map = new Map<string, Map<string, string[]>>();
  for (const tag of flat) {
    const parts = tag.split(/\s*>\s*/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) continue;
    const p = parts[0];
    if (!map.has(p)) map.set(p, new Map());
    if (parts.length === 2) {
      const c = parts[1];
      if (!map.get(p)!.has(c)) map.get(p)!.set(c, []);
    } else if (parts.length >= 3) {
      const c = parts[1];
      const g = parts.slice(2).join(" > ");
      if (!map.get(p)!.has(c)) map.get(p)!.set(c, []);
      if (!map.get(p)!.get(c)!.includes(g)) map.get(p)!.get(c)!.push(g);
    }
  }
  return Array.from(map.entries()).map(([parent, childMap]) => ({
    parent,
    children: Array.from(childMap.entries()).map(([name, grandchildren]) => ({ name, grandchildren })),
  }));
}

function treeToFlat(tree: TagNode[]): string[] {
  const flat: string[] = [];
  for (const { parent, children } of tree) {
    if (children.length === 0) {
      flat.push(parent);
    } else {
      for (const { name: child, grandchildren } of children) {
        if (grandchildren.length === 0) {
          flat.push(`${parent} > ${child}`);
        } else {
          for (const gc of grandchildren) {
            flat.push(`${parent} > ${child} > ${gc}`);
          }
        }
      }
    }
  }
  return flat;
}

// Fusionne un arbre importé dans l'arbre existant (union, pas remplacement)
function mergeTree(base: TagNode[], incoming: TagNode[]): TagNode[] {
  const result = [...base];
  for (const inc of incoming) {
    const existing = result.find((n) => n.parent.toLowerCase() === inc.parent.toLowerCase());
    if (!existing) {
      result.push(inc);
    } else {
      for (const incChild of inc.children) {
        const existingChild = existing.children.find(
          (c) => c.name.toLowerCase() === incChild.name.toLowerCase()
        );
        if (!existingChild) {
          existing.children.push(incChild);
        } else {
          for (const gc of incChild.grandchildren) {
            if (!existingChild.grandchildren.some((g) => g.toLowerCase() === gc.toLowerCase())) {
              existingChild.grandchildren.push(gc);
            }
          }
        }
      }
    }
  }
  return result;
}

// ─── Composant ───────────────────────────────────────────────────────────────

export function ShopTagsManager({ initialTags }: Props) {
  const [tree, setTree] = useState<TagNode[]>(() => flatToTree(initialTags));
  const [newParent, setNewParent] = useState("");
  const [addingChildFor, setAddingChildFor] = useState<string | null>(null);
  const [newChild, setNewChild] = useState("");
  const [addingGcFor, setAddingGcFor] = useState<{ parent: string; child: string } | null>(null);
  const [newGc, setNewGc] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const addParent = () => {
    const t = newParent.trim();
    if (!t) return;
    if (tree.some((n) => n.parent.toLowerCase() === t.toLowerCase())) {
      setError("Cette catégorie existe déjà"); return;
    }
    setTree((prev) => [...prev, { parent: t, children: [] }]);
    setNewParent("");
    setError(null);
  };

  const removeParent = (parent: string) => {
    setTree((prev) => prev.filter((n) => n.parent !== parent));
    if (addingChildFor === parent) setAddingChildFor(null);
  };

  const addChild = (parent: string) => {
    const t = newChild.trim();
    if (!t) return;
    setTree((prev) =>
      prev.map((n) => {
        if (n.parent !== parent) return n;
        if (n.children.some((c) => c.name.toLowerCase() === t.toLowerCase())) {
          setError("Cette sous-catégorie existe déjà"); return n;
        }
        return { ...n, children: [...n.children, { name: t, grandchildren: [] }] };
      })
    );
    setNewChild("");
    setAddingChildFor(null);
    setError(null);
  };

  const removeChild = (parent: string, child: string) => {
    setTree((prev) =>
      prev.map((n) =>
        n.parent === parent ? { ...n, children: n.children.filter((c) => c.name !== child) } : n
      )
    );
    if (addingGcFor?.parent === parent && addingGcFor?.child === child) setAddingGcFor(null);
  };

  const addGc = (parent: string, child: string) => {
    const t = newGc.trim();
    if (!t) return;
    setTree((prev) =>
      prev.map((n) => {
        if (n.parent !== parent) return n;
        return {
          ...n,
          children: n.children.map((c) => {
            if (c.name !== child) return c;
            if (c.grandchildren.some((g) => g.toLowerCase() === t.toLowerCase())) {
              setError("Ce détail existe déjà"); return c;
            }
            return { ...c, grandchildren: [...c.grandchildren, t] };
          }),
        };
      })
    );
    setNewGc("");
    setAddingGcFor(null);
    setError(null);
  };

  const removeGc = (parent: string, child: string, gc: string) => {
    setTree((prev) =>
      prev.map((n) => {
        if (n.parent !== parent) return n;
        return {
          ...n,
          children: n.children.map((c) =>
            c.name === child ? { ...c, grandchildren: c.grandchildren.filter((g) => g !== gc) } : c
          ),
        };
      })
    );
  };

  const handleImport = () => {
    const lines = importText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) { setError("La liste est vide"); return; }
    const imported = flatToTree(lines);
    const totalLeaves = imported.reduce(
      (acc, n) => acc + (n.children.length === 0 ? 1 : n.children.reduce((a, c) => a + Math.max(c.grandchildren.length, 1), 0)),
      0
    );
    setTree((prev) => mergeTree(prev, imported));
    setImportText("");
    setShowImport(false);
    setError(null);
    setImportSuccess(`${imported.length} catégorie${imported.length > 1 ? "s" : ""} importée${imported.length > 1 ? "s" : ""} (${totalLeaves} entrée${totalLeaves > 1 ? "s" : ""})`);
    setTimeout(() => setImportSuccess(null), 4000);
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitTags: treeToFlat(tree) }),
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

  const inputStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.8)",
  };

  const btnStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "0.5px solid rgba(229,229,229,0.14)",
    color: "rgba(229,229,229,0.45)",
  };

  return (
    <div
      className="rounded-xl p-5 space-y-4"
      style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] text-white/25 leading-relaxed flex-1">
          Jusqu'à 3 niveaux : <span className="text-white/40">Catégorie → Sous-catégorie → Détail</span>.
          Le menu vendeuse s'ouvre en cascade.
        </p>
        <button
          onClick={() => { setShowImport((v) => !v); setError(null); }}
          className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] whitespace-nowrap transition-colors shrink-0"
          style={btnStyle}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          Importer une liste
        </button>
      </div>

      {/* ── Import par collage ── */}
      {showImport && (
        <div
          className="rounded-lg p-4 space-y-3"
          style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
        >
          <p className="text-[10px] text-white/40 leading-relaxed">
            Collez une liste, une entrée par ligne. Utilisez <code className="text-white/60 bg-white/5 px-1 rounded">{">"}</code> pour les sous-niveaux.
          </p>
          <pre
            className="text-[10px] text-white/25 leading-relaxed font-mono"
            style={{ background: "rgba(255,255,255,0.03)", borderRadius: 4, padding: "6px 8px" }}
          >{`Prêt-à-porter
Prêt-à-porter > Robes
Prêt-à-porter > Robes > Longues
Maroquinerie > Sacs à main`}</pre>
          <textarea
            value={importText}
            onChange={(e) => { setImportText(e.target.value); setError(null); }}
            placeholder="Collez votre liste ici…"
            rows={6}
            className="w-full rounded px-3 py-2.5 text-sm font-mono outline-none resize-y"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              onClick={() => { setShowImport(false); setImportText(""); }}
              className="flex-1 rounded py-2 text-xs transition-colors"
              style={btnStyle}
            >
              Annuler
            </button>
            <button
              onClick={handleImport}
              className="flex-1 rounded py-2 text-xs font-medium transition-colors"
              style={{ background: "rgba(229,229,229,0.09)", border: "0.5px solid rgba(229,229,229,0.2)", color: "rgba(229,229,229,0.7)" }}
            >
              Importer et fusionner
            </button>
          </div>
        </div>
      )}

      {/* ── Arbre ── */}
      <div className="space-y-2">
        {tree.map((node) => (
          <div
            key={node.parent}
            className="rounded-lg overflow-hidden"
            style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)" }}
          >
            {/* Niveau 1 : Parent */}
            <div className="flex items-center gap-2 px-3 py-2.5">
              <ChevronRight className="h-3 w-3 shrink-0 text-white/20" />
              <span className="flex-1 text-sm font-semibold text-white/75">{node.parent}</span>
              <button
                onClick={() => {
                  setAddingChildFor(addingChildFor === node.parent ? null : node.parent);
                  setAddingGcFor(null);
                  setNewChild(""); setError(null);
                }}
                className="flex items-center gap-1 rounded px-2 py-1 text-[10px] transition-colors"
                style={btnStyle}
              >
                <Plus className="h-3 w-3" />
                Sous-cat.
              </button>
              <button
                onClick={() => removeParent(node.parent)}
                className="flex h-6 w-6 items-center justify-center rounded text-white/20 hover:text-red-400/60 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Input ajout sous-catégorie */}
            {addingChildFor === node.parent && (
              <div className="flex items-center gap-2 px-3 pb-2.5 pt-2" style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }}>
                <input
                  type="text" value={newChild} autoFocus
                  onChange={(e) => { setNewChild(e.target.value); setError(null); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addChild(node.parent);
                    if (e.key === "Escape") { setAddingChildFor(null); setNewChild(""); }
                  }}
                  placeholder={`Sous-catégorie de "${node.parent}"…`}
                  className="flex-1 rounded px-2.5 py-1.5 text-sm outline-none"
                  style={inputStyle}
                />
                <button onClick={() => addChild(node.parent)} className="rounded px-2.5 py-1.5 text-xs transition-colors" style={btnStyle}>OK</button>
                <button onClick={() => { setAddingChildFor(null); setNewChild(""); }} className="text-white/20 hover:text-white/50"><X className="h-4 w-4" /></button>
              </div>
            )}

            {/* Niveau 2 : Enfants */}
            {node.children.length > 0 && (
              <div style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }}>
                {node.children.map((child) => (
                  <div key={child.name}>
                    <div className="flex items-center gap-2 pl-6 pr-3 py-2">
                      <ChevronRight className="h-3 w-3 shrink-0 text-white/15" />
                      <span className="flex-1 text-sm text-white/55">{child.name}</span>
                      <button
                        onClick={() => {
                          const key = { parent: node.parent, child: child.name };
                          const isOpen = addingGcFor?.parent === node.parent && addingGcFor?.child === child.name;
                          setAddingGcFor(isOpen ? null : key);
                          setAddingChildFor(null);
                          setNewGc(""); setError(null);
                        }}
                        className="flex items-center gap-1 rounded px-2 py-1 text-[10px] transition-colors"
                        style={btnStyle}
                      >
                        <Plus className="h-3 w-3" />
                        Détail
                      </button>
                      <button
                        onClick={() => removeChild(node.parent, child.name)}
                        className="flex h-6 w-6 items-center justify-center rounded text-white/15 hover:text-red-400/60 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Input ajout petit-enfant */}
                    {addingGcFor?.parent === node.parent && addingGcFor?.child === child.name && (
                      <div className="flex items-center gap-2 pl-9 pr-3 pb-2 pt-1.5" style={{ borderTop: "0.5px solid rgba(229,229,229,0.06)" }}>
                        <input
                          type="text" value={newGc} autoFocus
                          onChange={(e) => { setNewGc(e.target.value); setError(null); }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") addGc(node.parent, child.name);
                            if (e.key === "Escape") { setAddingGcFor(null); setNewGc(""); }
                          }}
                          placeholder={`Détail de "${child.name}"…`}
                          className="flex-1 rounded px-2.5 py-1.5 text-sm outline-none"
                          style={inputStyle}
                        />
                        <button onClick={() => addGc(node.parent, child.name)} className="rounded px-2.5 py-1.5 text-xs transition-colors" style={btnStyle}>OK</button>
                        <button onClick={() => { setAddingGcFor(null); setNewGc(""); }} className="text-white/20 hover:text-white/50"><X className="h-4 w-4" /></button>
                      </div>
                    )}

                    {/* Niveau 3 : Petits-enfants */}
                    {child.grandchildren.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-10 pr-3 pb-2.5" style={{ borderTop: "0.5px solid rgba(229,229,229,0.05)" }}>
                        {child.grandchildren.map((gc) => (
                          <div
                            key={gc}
                            className="flex items-center gap-1 rounded px-2 py-0.5"
                            style={{ background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.08)" }}
                          >
                            <span className="text-xs text-white/40">{gc}</span>
                            <button onClick={() => removeGc(node.parent, child.name, gc)} className="text-white/15 hover:text-red-400/60 transition-colors">
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Ajouter catégorie principale */}
      <div className="flex items-center gap-2">
        <input
          type="text" value={newParent}
          onChange={(e) => { setNewParent(e.target.value); setError(null); }}
          onKeyDown={(e) => e.key === "Enter" && addParent()}
          placeholder="Nouvelle catégorie principale…"
          className="flex-1 rounded px-3 py-2 text-sm outline-none"
          style={inputStyle}
        />
        <button onClick={addParent} className="flex items-center gap-1.5 rounded px-3 py-2 text-sm whitespace-nowrap transition-colors" style={btnStyle}>
          <Plus className="h-3.5 w-3.5" />
          Ajouter
        </button>
      </div>

      {importSuccess && <p className="text-xs text-green-400/70">{importSuccess}</p>}
      {error && <p className="text-xs text-red-400/70">{error}</p>}

      <button
        onClick={save} disabled={isPending}
        className="w-full rounded py-2 text-sm font-medium transition-all disabled:opacity-40"
        style={{
          background: saved ? "rgba(34,197,94,0.09)" : "rgba(229,229,229,0.07)",
          border: saved ? "0.5px solid rgba(34,197,94,0.2)" : "0.5px solid rgba(229,229,229,0.15)",
          color: saved ? "rgba(134,239,172,0.8)" : "rgba(229,229,229,0.6)",
        }}
      >
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer les catégories"}
      </button>
    </div>
  );
}
