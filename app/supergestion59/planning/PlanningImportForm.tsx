"use client";

import { useState } from "react";
import { Check, AlertCircle, Sparkles, ChevronRight } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Shop { id: string; name: string; slug: string }

interface EntryState {
  date: string;
  title: string;
  notes: string | null;
  checked: boolean;
}

// ─── Parser ───────────────────────────────────────────────────────────────────

const MONTHS_FR: Record<string, number> = {
  janvier: 1, fevrier: 2, février: 2, mars: 3, avril: 4,
  mai: 5, juin: 6, juillet: 7, aout: 8, août: 8,
  septembre: 9, octobre: 10, novembre: 11, decembre: 12, décembre: 12,
};

function parseFrenchDate(datePart: string): { day: number; month: number | null; year: number | null } | null {
  const m = datePart.match(/^~?(\d{1,2})(?:er|ème|e)?\s*([a-zA-ZÀ-ÿ]+)?(?:\s+(\d{4}))?/i);
  if (!m) return null;
  const day = parseInt(m[1]);
  if (day < 1 || day > 31) return null;
  const month = m[2] ? MONTHS_FR[m[2].toLowerCase()] ?? null : null;
  const year  = m[3] ? parseInt(m[3]) : null;
  return { day, month, year };
}

function parseCalendar(text: string): EntryState[] {
  const lines = text.split(/\r?\n/);
  let curYear  = new Date().getFullYear();
  let curMonth = new Date().getMonth() + 1;
  const entries: EntryState[] = [];

  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;

    // Month header: "Avril 2026", "NOVEMBRE 2026"
    const hdr = t.match(/^([A-ZÀ-Ÿa-zà-ÿ]+)\s+(\d{4})\s*$/);
    if (hdr) {
      const mNum = MONTHS_FR[hdr[1].toLowerCase()];
      if (mNum) { curMonth = mNum; curYear = parseInt(hdr[2]); }
      continue;
    }

    // Skip column headers, legend lines, silence lines
    if (/^(date\t|email\t|template|légende|legende|silence)/i.test(t)) continue;

    // Append note to last entry
    if (/^[→>]/.test(t)) {
      const note = t.replace(/^[→>\s-]+/, '').trim();
      if (note && entries.length > 0) {
        const last = entries[entries.length - 1];
        last.notes = last.notes ? `${last.notes} · ${note}` : note;
      }
      continue;
    }

    // Date entry — tab-separated or plain
    const cols = t.split(/\t+/);
    const parsed = parseFrenchDate(cols[0]);
    if (!parsed) continue;

    const { day } = parsed;
    const entryMonth = parsed.month ?? curMonth;
    const entryYear  = parsed.year  ?? curYear;
    const date = `${entryYear}-${String(entryMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    let title = (cols[1] ?? "").trim();
    let notes: string | null = null;

    // Move inline scheduling hints out of title
    const hint = title.match(/\(([^)]{4,})\)/);
    if (hint && /envoyer|avant|applicable|si |semaine|sem\.|j-/i.test(hint[1])) {
      notes = hint[0];
      title = title.replace(hint[0], "").trim();
    }

    // Template name as note suffix
    const tpl = (cols[2] ?? "").trim();
    if (tpl) notes = notes ? `${notes} — Template : ${tpl}` : `Template : ${tpl}`;

    if (!title || title.length < 2) continue;

    entries.push({ date, title, notes, checked: true });
  }

  return entries;
}

// ─── Component ────────────────────────────────────────────────────────────────

const PLACEHOLDER = `Avril 2026
Date\tEmail\tTemplate
~22 avril\t1 an de la boutique\tInvitation événement
→ Email d'anniversaire boutique

Mai 2026
Date\tEmail\tTemplate
~13 mai\tFête des Mères\tFête des Mères
→ Gros enjeu — cadeaux girlys = achat d'impulsion`;

interface Props { shops: Shop[] }

export function PlanningImportForm({ shops }: Props) {
  const [shopId,  setShopId]  = useState(shops[0]?.id ?? "");
  const [text,    setText]    = useState("");
  const [step,    setStep]    = useState<"input" | "preview">("input");
  const [entries, setEntries] = useState<EntryState[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  const [clearExisting, setClearExisting] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState<{ created: number } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const selectedCount = entries.filter(e => e.checked).length;

  // ── Parse ──
  const handleParse = () => {
    setParseError(null);
    if (!text.trim()) { setParseError("Colle le calendrier ci-dessus."); return; }
    const parsed = parseCalendar(text);
    if (parsed.length === 0) { setParseError("Aucune entrée détectée. Vérifie le format (lignes ~JJ mois ou colonnes séparées par tabulations)."); return; }
    setEntries(parsed);
    setResult(null);
    setApiError(null);
    setStep("preview");
  };

  // ── Import ──
  const handleImport = async () => {
    if (!shopId || selectedCount === 0) return;
    setLoading(true);
    setApiError(null);
    setResult(null);
    try {
      const toImport = entries
        .filter(e => e.checked && e.date && e.title.trim())
        .map(e => ({ planned_date: e.date, title: e.title, notes: e.notes }));
      const res = await fetch("/api/supergestion59/campaign-calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId, entries: toImport, clearExisting }),
      });
      if (!res.ok) {
        const d = await res.json() as { error?: string };
        throw new Error(d.error ?? "Erreur serveur");
      }
      const d = await res.json() as { created: number };
      setResult(d);
      setStep("input");
      setText("");
      setEntries([]);
    } catch (err) {
      setApiError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const toggleEntry  = (i: number) => setEntries(p => p.map((e, idx) => idx === i ? { ...e, checked: !e.checked } : e));
  const setEntryDate = (i: number, v: string) => setEntries(p => p.map((e, idx) => idx === i ? { ...e, date: v } : e));
  const setEntryTitle = (i: number, v: string) => setEntries(p => p.map((e, idx) => idx === i ? { ...e, title: v } : e));

  return (
    <div className="space-y-5">

      {/* ── Step indicator ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <span className={step === "input" ? "text-indigo-400 font-semibold" : ""}>1. Coller</span>
        <ChevronRight className="h-3 w-3" />
        <span className={step === "preview" ? "text-indigo-400 font-semibold" : ""}>2. Vérifier</span>
        <ChevronRight className="h-3 w-3" />
        <span>3. Importer</span>
      </div>

      {/* ── Shop selector (always visible) ─────────────────────────────────── */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 space-y-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
            Boutique cible
          </label>
          <select
            value={shopId}
            onChange={e => setShopId(e.target.value)}
            className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
          >
            {shops.map(s => (
              <option key={s.id} value={s.id}>{s.name} — {s.slug}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={clearExisting}
            onChange={e => setClearExisting(e.target.checked)}
            className="rounded border-gray-600 bg-gray-800 accent-indigo-500"
          />
          <span className="text-sm text-gray-300">Vider le planning existant avant import</span>
        </label>
      </div>

      {/* ── Step 1 : Paste ─────────────────────────────────────────────────── */}
      {step === "input" && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
              Calendrier à importer
            </label>
            <textarea
              value={text}
              onChange={e => { setText(e.target.value); setParseError(null); }}
              placeholder={PLACEHOLDER}
              rows={14}
              className="w-full rounded-xl bg-gray-900 border border-gray-700 px-4 py-3 text-sm text-gray-200 outline-none focus:border-indigo-500 resize-y font-mono leading-relaxed placeholder:text-gray-600"
            />
            <p className="mt-1.5 text-xs text-gray-600">
              Format attendu : lignes <code className="text-gray-500">~22 avril[tab]Titre[tab]Template</code>, précédées de <code className="text-gray-500">Mois AAAA</code>. Les lignes <code className="text-gray-500">→</code> s&apos;ajoutent aux notes.
            </p>
          </div>

          {parseError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-950 border border-red-800 px-4 py-3">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-300">{parseError}</p>
            </div>
          )}

          {result && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-950 border border-emerald-800 px-4 py-3">
              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              <p className="text-sm text-emerald-300">
                {result.created} entrée{result.created > 1 ? "s" : ""} importée{result.created > 1 ? "s" : ""} avec succès.
              </p>
            </div>
          )}

          <button
            onClick={handleParse}
            disabled={!text.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all disabled:opacity-40"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            <Sparkles className="h-4 w-4" /> Analyser le calendrier
          </button>
        </div>
      )}

      {/* ── Step 2 : Preview & edit ────────────────────────────────────────── */}
      {step === "preview" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-300">
              <span className="font-bold text-white">{entries.length}</span> entrées détectées —{" "}
              <span className="text-indigo-400 font-semibold">{selectedCount} sélectionnées</span>
            </p>
            <button
              onClick={() => { setStep("input"); setApiError(null); setResult(null); }}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              ← Modifier le texte
            </button>
          </div>

          <div className="rounded-xl border border-gray-800 overflow-hidden">
            <div className="divide-y divide-gray-800">
              {entries.map((e, i) => (
                <div
                  key={i}
                  className={`px-4 py-3 transition-colors ${e.checked ? "bg-gray-900" : "bg-gray-950"}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => toggleEntry(i)}
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        e.checked ? "bg-indigo-600 border-indigo-600" : "border-gray-600 bg-gray-800"
                      }`}
                    >
                      {e.checked && <Check className="h-3 w-3 text-white" />}
                    </button>
                    <div className={`flex-1 space-y-1.5 ${!e.checked ? "opacity-40" : ""}`}>
                      <div className="flex gap-2">
                        <input
                          type="date"
                          value={e.date}
                          onChange={ev => setEntryDate(i, ev.target.value)}
                          disabled={!e.checked}
                          className="rounded-lg bg-gray-800 border border-gray-700 px-2.5 py-1 text-xs text-white outline-none focus:border-indigo-500 disabled:cursor-not-allowed"
                        />
                      </div>
                      <input
                        type="text"
                        value={e.title}
                        onChange={ev => setEntryTitle(i, ev.target.value)}
                        disabled={!e.checked}
                        className="w-full rounded-lg bg-gray-800 border border-gray-700 px-2.5 py-1 text-sm text-white outline-none focus:border-indigo-500 disabled:cursor-not-allowed"
                      />
                      {e.notes && (
                        <p className="text-xs text-gray-500 leading-relaxed">{e.notes}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {apiError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-950 border border-red-800 px-4 py-3">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-300">{apiError}</p>
            </div>
          )}

          <button
            onClick={handleImport}
            disabled={loading || selectedCount === 0 || !shopId}
            className="w-full rounded-xl py-2.5 text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            {loading
              ? "Import en cours…"
              : `Importer ${selectedCount} campagne${selectedCount > 1 ? "s" : ""} → ${shops.find(s => s.id === shopId)?.name ?? shopId}`}
          </button>
        </div>
      )}
    </div>
  );
}
