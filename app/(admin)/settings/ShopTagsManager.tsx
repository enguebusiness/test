"use client";

import { useState, useTransition } from "react";
import { Plus, X, ChevronRight, ClipboardList } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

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

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text };
const btnStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer };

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
    const lines = importText.split("\n").map((l) => l.trim()).filter(Boolean);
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

  return (
    <div className="bento-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed flex-1" style={{ color: T.textQ }}>
          Jusqu'à 3 niveaux :{" "}
          <span style={{ color: T.textTer }}>Catégorie → Sous-catégorie → Détail</span>.
          Le menu vendeur(euse) s'ouvre en cascade.
        </p>
        <button
          onClick={() => { setShowImport((v) => !v); setError(null); }}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] whitespace-nowrap transition-colors shrink-0"
          style={btnStyle}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          Importer une liste
        </button>
      </div>

      {/* ── Import par collage ── */}
      <AnimatePresence>
      {showImport && (
        <motion.div
          key="import-panel"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl p-4 space-y-3"
          style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}
        >
          <p className="text-[10px] leading-relaxed" style={{ color: T.textTer }}>
            Collez une liste, une entrée par ligne. Utilisez{" "}
            <code className="rounded px-1" style={{ background: "#F2F2F7", color: T.textSec }}>{">"}</code>{" "}
            pour les sous-niveaux.
          </p>
          <pre
            className="text-[10px] leading-relaxed font-mono rounded-lg px-3 py-2"
            style={{ background: "#F2F2F7", color: T.textQ }}
          >{`Prêt-à-porter
Prêt-à-porter > Robes
Prêt-à-porter > Robes > Longues
Maroquinerie > Sacs à main`}</pre>
          <textarea
            value={importText}
            onChange={(e) => { setImportText(e.target.value); setError(null); }}
            placeholder="Collez votre liste ici…"
            rows={6}
            className="w-full rounded-xl px-3 py-2.5 text-sm font-mono outline-none resize-y placeholder:text-[#AEAEB2]"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              onClick={() => { setShowImport(false); setImportText(""); }}
              className="flex-1 rounded-xl py-2 text-xs transition-colors"
              style={btnStyle}
            >
              Annuler
            </button>
            <button
              onClick={handleImport}
              className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors"
              style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
            >
              Importer et fusionner
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* ── Arbre ── */}
      <motion.div className="space-y-2" variants={listContainer} initial="hidden" animate="show">
        {tree.map((node) => (
          <motion.div
            key={node.parent}
            variants={listItem}
            className="rounded-xl overflow-hidden"
            style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}
          >
            {/* Niveau 1 : Parent */}
            <div className="flex items-center gap-2 px-3 py-2.5">
              <ChevronRight className="h-3 w-3 shrink-0" style={{ color: T.textQ }} />
              <span className="flex-1 text-sm font-semibold" style={{ color: T.text }}>{node.parent}</span>
              <button
                onClick={() => {
                  setAddingChildFor(addingChildFor === node.parent ? null : node.parent);
                  setAddingGcFor(null);
                  setNewChild(""); setError(null);
                }}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] transition-colors"
                style={btnStyle}
              >
                <Plus className="h-3 w-3" />
                Sous-cat.
              </button>
              <button
                onClick={() => removeParent(node.parent)}
                className="flex h-6 w-6 items-center justify-center rounded-lg transition-colors hover:bg-[#FFE5E5]"
                style={{ color: T.textQ }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Input ajout sous-catégorie */}
            <AnimatePresence>
            {addingChildFor === node.parent && (
              <motion.div
                key="add-child"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                style={{ overflow: "hidden", borderTop: "1px solid #F2F2F7" }}
              >
              <div className="flex items-center gap-2 px-3 pb-2.5 pt-2">
                <input
                  type="text" value={newChild} autoFocus
                  onChange={(e) => { setNewChild(e.target.value); setError(null); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addChild(node.parent);
                    if (e.key === "Escape") { setAddingChildFor(null); setNewChild(""); }
                  }}
                  placeholder={`Sous-catégorie de "${node.parent}"…`}
                  className="flex-1 rounded-xl px-2.5 py-1.5 text-sm outline-none placeholder:text-[#AEAEB2]"
                  style={inputStyle}
                />
                <button onClick={() => addChild(node.parent)} className="rounded-lg px-2.5 py-1.5 text-xs transition-colors" style={btnStyle}>OK</button>
                <button onClick={() => { setAddingChildFor(null); setNewChild(""); }} style={{ color: T.textQ }} className="hover:text-[#1C1C1E]"><X className="h-4 w-4" /></button>
              </div>
              </motion.div>
            )}
            </AnimatePresence>

            {/* Niveau 2 : Enfants */}
            {node.children.length > 0 && (
              <div style={{ borderTop: "1px solid #F2F2F7" }}>
                {node.children.map((child) => (
                  <div key={child.name}>
                    <div className="flex items-center gap-2 pl-6 pr-3 py-2">
                      <ChevronRight className="h-3 w-3 shrink-0" style={{ color: "#D1D1D6" }} />
                      <span className="flex-1 text-sm" style={{ color: T.textSec }}>{child.name}</span>
                      <button
                        onClick={() => {
                          const key = { parent: node.parent, child: child.name };
                          const isOpen = addingGcFor?.parent === node.parent && addingGcFor?.child === child.name;
                          setAddingGcFor(isOpen ? null : key);
                          setAddingChildFor(null);
                          setNewGc(""); setError(null);
                        }}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] transition-colors"
                        style={btnStyle}
                      >
                        <Plus className="h-3 w-3" />
                        Détail
                      </button>
                      <button
                        onClick={() => removeChild(node.parent, child.name)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg transition-colors hover:bg-[#FFE5E5]"
                        style={{ color: T.textQ }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Input ajout petit-enfant */}
                    <AnimatePresence>
                    {addingGcFor?.parent === node.parent && addingGcFor?.child === child.name && (
                      <motion.div
                        key="add-gc"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        style={{ overflow: "hidden", borderTop: "1px solid #F2F2F7" }}
                      >
                      <div className="flex items-center gap-2 pl-9 pr-3 pb-2 pt-1.5">
                        <input
                          type="text" value={newGc} autoFocus
                          onChange={(e) => { setNewGc(e.target.value); setError(null); }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") addGc(node.parent, child.name);
                            if (e.key === "Escape") { setAddingGcFor(null); setNewGc(""); }
                          }}
                          placeholder={`Détail de "${child.name}"…`}
                          className="flex-1 rounded-xl px-2.5 py-1.5 text-sm outline-none placeholder:text-[#AEAEB2]"
                          style={inputStyle}
                        />
                        <button onClick={() => addGc(node.parent, child.name)} className="rounded-lg px-2.5 py-1.5 text-xs transition-colors" style={btnStyle}>OK</button>
                        <button onClick={() => { setAddingGcFor(null); setNewGc(""); }} style={{ color: T.textQ }} className="hover:text-[#1C1C1E]"><X className="h-4 w-4" /></button>
                      </div>
                      </motion.div>
                    )}
                    </AnimatePresence>

                    {/* Niveau 3 : Petits-enfants */}
                    {child.grandchildren.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-10 pr-3 pb-2.5" style={{ borderTop: "1px solid #F2F2F7" }}>
                        {child.grandchildren.map((gc) => (
                          <div
                            key={gc}
                            className="flex items-center gap-1 rounded-full px-2 py-0.5"
                            style={{ background: "#F2F2F7", border: "1px solid #E5E5EA" }}
                          >
                            <span className="text-xs" style={{ color: T.textTer }}>{gc}</span>
                            <button onClick={() => removeGc(node.parent, child.name, gc)} className="transition-colors hover:text-[#FF3B30]" style={{ color: T.textQ }}>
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
          </motion.div>
        ))}
      </motion.div>

      {/* Ajouter catégorie principale */}
      <div className="flex items-center gap-2">
        <input
          type="text" value={newParent}
          onChange={(e) => { setNewParent(e.target.value); setError(null); }}
          onKeyDown={(e) => e.key === "Enter" && addParent()}
          placeholder="Nouvelle catégorie principale…"
          className="flex-1 rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
          style={inputStyle}
        />
        <button onClick={addParent} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm whitespace-nowrap font-semibold transition-colors" style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}>
          <Plus className="h-3.5 w-3.5" />
          Ajouter
        </button>
      </div>

      {importSuccess && <p className="text-xs" style={{ color: "#15803D" }}>{importSuccess}</p>}
      {error && <p className="text-xs" style={{ color: "#DC2626" }}>{error}</p>}

      <button
        onClick={save} disabled={isPending}
        className="w-full rounded-xl py-2.5 text-sm font-semibold transition-all disabled:opacity-40"
        style={saved
          ? { background: "#E8FAF0", border: "1px solid #BBF7D0", color: "#15803D" }
          : { background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
      >
        {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer les catégories"}
      </button>
    </div>
  );
}
