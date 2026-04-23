"use client";

import { useState, useEffect, useRef } from "react";
import {
  X, Plus, Trash2, Send, Check, Search, Users,
  Tag, ShoppingBag, AlertTriangle, Clock, Mail, Zap, BookOpen, Save, Minus, Gift,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { SEGMENT_DEFS, type CustomSegmentDef } from "../segments/segment-definitions";
import { TemplateLibrary } from "../modeles/TemplateLibrary";
import { MailyEditor } from "../modeles/MailyEditor";
import { UI_FEATURES } from "@/lib/ui-flags";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface SegmentCondition {
  type: "rfm" | "tag" | "product";
  value: string;
  label: string;
  icon: string;
}

export interface CustomerInfo {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

function customerDisplayName(c: CustomerInfo): string {
  const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return name || c.email;
}

export interface QuickCampaignInitialData {
  campaignName?: string;
  emailSubject?: string;
  emailPreheader?: string;
  mailyJson?: JSONContent;
  applePush?: { title: string; body: string } | null;
  webPush?: { title: string; body: string } | null;
  segmentConditions?: SegmentCondition[];
  segmentOperators?: ("and" | "or")[];
  specificCustomers?: CustomerInfo[];
  // Legacy compat
  mode?: "email" | "wallet";
  pushTitle?: string;
  pushBody?: string;
  channels?: string[];
}

interface Props {
  visitTags: string[];
  customSegments?: CustomSegmentDef[];
  onClose: () => void;
  onCreated: () => void;
  initialData?: QuickCampaignInitialData;
  lastBroadcastAt?: string | null;
  campaignIntervalDays?: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ACCENT = "#5865F2";
const T = { text: "#1C1C1E", textTer: "#8E8E93" };



function injectVars(text: string) {
  return text
    .replace(/\{firstName\}/g, "Marie")
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{shopName\}/g, "Ma Boutique")
    .replace(/\{points\}/g, "120")
    .replace(/\{reward\}/g, "Shampooing offert");
}

// ─── Wallet Push Preview ─────────────────────────────────────────────────────

function WalletPushPreview({ pushTitle, pushBody }: { pushTitle: string; pushBody: string }) {
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
        <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
        <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
      </div>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
        <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>{today}</p>
      </div>
      <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: ACCENT, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Gift size={18} color="#fff" /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
              <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
              {injectVars(pushTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
            </p>
            {pushBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(pushBody)}</p>}
          </div>
        </div>
      </div>
      <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** "Prêt-à-porter > Bas > Jupes" → { path: "Prêt-à-porter > Bas", leaf: "Jupes" } */
function splitTagLabel(tag: string): { path: string; leaf: string } {
  const parts = tag.split(" > ").map(s => s.trim()).filter(Boolean);
  if (parts.length <= 1) return { path: "", leaf: tag };
  return { path: parts.slice(0, -1).join(" > "), leaf: parts[parts.length - 1] };
}

// ─── Compound Segment Builder ─────────────────────────────────────────────────

function SegmentBuilder({
  conditions, operators, visitTags, customSegments, posProducts,
  onChange, onOperatorToggle, estimate, estimating,
}: {
  conditions: SegmentCondition[];
  operators: ("and" | "or")[];   // length = conditions.length - 1, one per gap
  visitTags: string[];
  customSegments: CustomSegmentDef[];
  posProducts: string[];
  onChange: (c: SegmentCondition[], ops: ("and" | "or")[]) => void;
  onOperatorToggle: (gapIndex: number) => void;
  estimate: number | null;
  estimating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close picker on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const addCondition = (c: SegmentCondition) => {
    if (conditions.some(x => x.type === c.type && x.value === c.value)) return;
    // Inherit the last operator as default for the new gap
    const newOps = [...operators, operators[operators.length - 1] ?? "and"];
    onChange([...conditions, c], newOps);
    setOpen(false);
  };

  const remove = (idx: number) => {
    const newConds = conditions.filter((_, i) => i !== idx);
    // Remove the operator at gap idx (or idx-1 if last)
    const newOps = operators.filter((_, i) => i !== (idx === 0 ? 0 : idx - 1)).slice(0, newConds.length - 1);
    onChange(newConds, newOps);
  };

  const existingKeys = new Set(conditions.map(c => `${c.type}:${c.value}`));

  return (
    <div>
      <p className="text-xs font-semibold mb-2" style={{ color: T.textTer }}>Audience</p>

      {/* Pills with inline operators between them */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {conditions.length === 0 ? (
          <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ background: "#F2F2F7", color: T.textTer }}>
            <Users className="h-3 w-3" /> Tous les clients
          </span>
        ) : (
          conditions.map((c, i) => {
            const leaf = c.type === "tag" ? splitTagLabel(c.label).leaf : c.label;
            const op = operators[i - 1]; // operator BEFORE this condition
            return (
              <span key={i} className="contents">
                {/* Inline operator badge between conditions */}
                {i > 0 && (
                  <button
                    onClick={() => onOperatorToggle(i - 1)}
                    className="rounded-full px-2 py-0.5 text-xs font-black uppercase tracking-wide transition-all hover:opacity-80 active:scale-95"
                    style={op === "and"
                      ? { background: ACCENT, color: "#fff" }
                      : { background: "#34C759", color: "#fff" }}
                    title="Cliquer pour basculer ET / OU"
                  >
                    {op === "and" ? "ET" : "OU"}
                  </button>
                )}
                <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{ background: c.type === "tag" ? "#F0FDF4" : c.type === "product" ? "#FFF7ED" : "#EEF0FF", color: c.type === "tag" ? "#15803D" : c.type === "product" ? "#C2410C" : ACCENT }}>
                  {c.type === "tag" ? <Tag className="h-3 w-3 shrink-0" /> : c.type === "product" ? <ShoppingBag className="h-3 w-3 shrink-0" /> : <Users className="h-3 w-3 shrink-0" />}
                  {leaf}
                  <button onClick={() => remove(i)} className="ml-0.5 text-sm leading-none hover:opacity-60"><X className="h-2.5 w-2.5" /></button>
                </span>
              </span>
            );
          })
        )}

        {/* Add condition button */}
        <div className="relative" ref={pickerRef}>
          <button onClick={() => setOpen(v => !v)}
            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
            style={{ background: open ? ACCENT : "#F2F2F7", color: open ? "#fff" : T.textTer, border: "1px dashed #C7C7CC" }}>
            <Plus className="h-3 w-3" /> Filtre
          </button>

          {open && (
            <div className="absolute left-0 top-full z-30 mt-1 w-72 rounded-xl overflow-hidden"
              style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}>
              <div className="p-3 space-y-3 max-h-72 overflow-y-auto">

                {/* Predefined segments */}
                <div>
                  <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>SEGMENTS</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SEGMENT_DEFS.map(s => {
                      const key = `rfm:${s.id}`;
                      const already = existingKeys.has(key);
                      return (
                        <button key={s.id}
                          onClick={() => !already && addCondition({ type: "rfm", value: s.id, label: s.label, icon: s.icon })}
                          className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                          style={already
                            ? { background: "#EEF0FF", color: ACCENT, opacity: 0.5, cursor: "default" }
                            : { background: "#F2F2F7", color: T.text }}>
                          {s.label}
                          {already && <Check className="inline h-3 w-3 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom segments */}
                {customSegments.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>MES SEGMENTS</p>
                    <div className="flex flex-wrap gap-1.5">
                      {customSegments.map(s => {
                        const key = `rfm:custom_segment:${s.id}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={s.id}
                            onClick={() => !already && addCondition({ type: "rfm", value: `custom_segment:${s.id}`, label: s.label, icon: s.icon })}
                            className="rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: s.badgeBg, color: s.badgeColor, opacity: 0.5, cursor: "default" }
                              : { background: s.badgeBg, color: s.badgeColor }}>
                            {s.label}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tag affinities */}
                {visitTags.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>AFFINITÉ CATÉGORIE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {visitTags.map(tag => {
                        const key = `tag:${tag}`;
                        const already = existingKeys.has(key);
                        const { leaf } = splitTagLabel(tag);
                        return (
                          <button key={tag}
                            onClick={() => !already && addCondition({ type: "tag", value: tag, label: tag, icon: "" })}
                            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#F0FDF4", color: "#15803D", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            <Tag className="h-3 w-3" /> {leaf}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Articles SumUp */}
                {posProducts.length > 0 && (
                  <div>
                    <p className="text-xs font-bold tracking-wide mb-1.5" style={{ color: T.textTer }}>A ACHETÉ L'ARTICLE</p>
                    <div className="flex flex-wrap gap-1.5">
                      {posProducts.map(product => {
                        const key = `product:${product}`;
                        const already = existingKeys.has(key);
                        return (
                          <button key={product}
                            onClick={() => !already && addCondition({ type: "product", value: product, label: product, icon: "" })}
                            className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all"
                            style={already
                              ? { background: "#FFF7ED", color: "#C2410C", opacity: 0.5, cursor: "default" }
                              : { background: "#F2F2F7", color: T.text }}>
                            <ShoppingBag className="h-3 w-3" /> {product}
                            {already && <Check className="inline h-3 w-3 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => setOpen(false)}
                className="w-full py-2 text-xs text-center"
                style={{ borderTop: "1px solid #F2F2F7", color: T.textTer }}>
                Fermer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hint when 2+ conditions */}
      {conditions.length >= 2 && (
        <p className="text-xs mb-1.5" style={{ color: "#AEAEB2" }}>
          Cliquez sur ET / OU pour changer la logique entre deux filtres.
        </p>
      )}

      {/* Estimate */}
      <p className="text-xs" style={{ color: ACCENT, minHeight: 16 }}>
        {estimating ? "Calcul…" : estimate !== null
          ? `≈ ${estimate} client${estimate > 1 ? "s" : ""} ciblé${estimate > 1 ? "s" : ""}`
          : ""}
      </p>
    </div>
  );
}

// ─── Customer Selector ────────────────────────────────────────────────────────

function CustomerSelector({
  selected, onAdd, onRemove,
}: {
  selected: CustomerInfo[];
  onAdd: (c: CustomerInfo) => void;
  onRemove: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedIds = new Set(selected.map(c => c.id));

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length < 2) { setResults([]); return; }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(query)}&limit=8`);
        const data = await res.json() as { customers: CustomerInfo[] };
        setResults((data.customers ?? []).filter(c => !selectedIds.has(c.id)));
      } catch { /* ignore */ }
      setLoading(false);
    }, 280);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-2">
      {/* Pills clients sélectionnés */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map(c => (
            <span
              key={c.id}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{ background: "#EEF0FF", color: ACCENT }}
            >
              <Users className="h-3 w-3 shrink-0" /> {customerDisplayName(c)}
              <button
                onClick={() => onRemove(c.id)}
                className="ml-0.5 text-sm leading-none hover:opacity-60"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Champ de recherche */}
      <div className="relative">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
            style={{ color: T.textTer }}
          />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher par nom ou email…"
            className="w-full rounded-xl py-2.5 pl-8 pr-9 text-sm outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          {loading && (
            <div
              className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-transparent"
              style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }}
            />
          )}
        </div>

        {/* Dropdown résultats */}
        {results.length > 0 && (
          <div
            className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl overflow-hidden"
            style={{ border: "1px solid #E5E5EA", background: "#FFFFFF", boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}
          >
            {results.map(c => (
              <button
                key={c.id}
                onClick={() => { onAdd(c); setQuery(""); setResults([]); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F8F9FA]"
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "#EEF0FF", color: ACCENT }}
                >
                  {(c.first_name?.[0] ?? c.email[0] ?? "?").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate" style={{ color: T.text }}>
                    {customerDisplayName(c)}
                  </p>
                  <p className="text-xs truncate" style={{ color: T.textTer }}>{c.email}</p>
                </div>
                <Plus className="h-3.5 w-3.5 shrink-0" style={{ color: ACCENT }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {selected.length === 0 && (
        <p className="text-xs" style={{ color: "#AEAEB2" }}>
          Tapez au moins 2 caractères pour chercher un client.
        </p>
      )}
    </div>
  );
}

// ─── Layout Components (module-level to avoid focus loss on re-render) ────────

function StepProgressBar({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { n: 1, label: "Email" },
    ...(UI_FEATURES.wallet ? [{ n: 2, label: "Apple" }] : []),
    ...(UI_FEATURES.webPush ? [{ n: 3, label: "Web" }] : []),
  ];
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <span key={s.n} className="contents">
          {i > 0 && (
            <div className="h-px w-8" style={{ background: current > s.n - 1 ? ACCENT : "#E5E5EA" }} />
          )}
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={
              s.n === current
                ? { background: ACCENT, color: "#fff" }
                : s.n < current
                  ? { background: "#EEF0FF", color: ACCENT }
                  : { background: "#F2F2F7", color: T.textTer }
            }
          >
            {s.n < current && <Check className="h-3 w-3" />}
            {s.label}
          </div>
        </span>
      ))}
    </div>
  );
}

function FullScreenShell({ children, onClose, campaignName }: { children: React.ReactNode; onClose: () => void; campaignName: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F5F5F5" }}>
      {/* Top bar */}
      <div className="flex items-center gap-3 px-5 py-3 shrink-0"
        style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
        <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: "#F2F2F7" }}>
          <X className="h-4 w-4" style={{ color: T.textTer }} />
        </button>
        <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
          {campaignName.trim() || "Nouvelle campagne"}
        </p>
      </div>
      {children}
    </div>
  );
}

function CenteredBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-start justify-center overflow-y-auto py-10 px-4">
      <div className="w-full max-w-2xl">
        {children}
      </div>
    </div>
  );
}

function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4"
      style={{ background: "#FFFFFF", borderTop: "1px solid #E5E5EA" }}>
      {children}
    </div>
  );
}

function BtnBack({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ background: "#F2F2F7", color: T.text }}>
      ← Retour
    </button>
  );
}

function BtnSkip({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="rounded-xl px-4 py-2 text-sm font-semibold"
      style={{ color: T.textTer }}>
      Passer cette étape
    </button>
  );
}

function BtnNext({ onClick, label = "Continuer →" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white"
      style={{ background: "#34C759" }}>
      {label}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function QuickCampaign({ visitTags, customSegments = [], onClose, onCreated, initialData, lastBroadcastAt, campaignIntervalDays = 21 }: Props) {
  const [step, setStep] = useState(0); // 0=audience, 1=email, 2=apple, 3=web, 4=summary
  const [campaignName, setCampaignName] = useState(initialData?.campaignName ?? "");

  // Email
  const [emailSubject, setEmailSubject] = useState(initialData?.emailSubject ?? "");
  const [emailPreheader, setEmailPreheader] = useState(initialData?.emailPreheader ?? "");
  const [emailEnabled, setEmailEnabled] = useState(!initialData?.mode || initialData.mode === "email");
  const [mailyJson, setMailyJson] = useState<JSONContent | null>(initialData?.mailyJson ?? null);
  const [editorKey, setEditorKey] = useState(0);
  const [showMailyLibrary, setShowMailyLibrary] = useState(false);
  // Sauvegarder comme modèle
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveCategory, setSaveCategory] = useState("custom");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "done">("idle");

  // Apple push
  const [applePushEnabled, setApplePushEnabled] = useState(initialData?.applePush != null || initialData?.pushTitle != null);
  const [appleTitle, setAppleTitle] = useState(initialData?.applePush?.title ?? initialData?.pushTitle ?? "");
  const [appleBody, setAppleBody] = useState(initialData?.applePush?.body ?? initialData?.pushBody ?? "");

  // Web push
  const [webPushEnabled, setWebPushEnabled] = useState(initialData?.webPush != null);
  const [webTitle, setWebTitle] = useState(initialData?.webPush?.title ?? "");
  const [webBody, setWebBody] = useState(initialData?.webPush?.body ?? "");

  // Audience
  const [segmentConditions, setSegmentConditions] = useState<SegmentCondition[]>(initialData?.segmentConditions ?? []);
  const [segmentOperators, setSegmentOperators] = useState<("and" | "or")[]>(initialData?.segmentOperators ?? []);
  const [targeting, setTargeting] = useState<"segment" | "specific">(
    (initialData?.specificCustomers?.length ?? 0) > 0 ? "specific" : "segment"
  );
  const [specificCustomers, setSpecificCustomers] = useState<CustomerInfo[]>(initialData?.specificCustomers ?? []);
  const [estimate, setEstimate] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Channel availability (checked at mount via preview API)
  const [channelsAvailable, setChannelsAvailable] = useState<{ apple: boolean; web: boolean }>({ apple: true, web: true });

  // Articles SumUp (chargés au mount)
  const [posProducts, setPosProducts] = useState<string[]>([]);

  // Scheduling
  const [sendMode, setSendMode] = useState<"immediate" | "scheduled">("immediate");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("10:00");

  // Summary / send
  const [channelPreview, setChannelPreview] = useState<{
    total: number; email: number; apple: number; web: number; none: number;
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [sentScheduled, setSentScheduled] = useState(false);
  const [sentTotal, setSentTotal] = useState(0);

  // Frequency cap
  const [capPreview, setCapPreview] = useState<{ email_eligible: number; email_at_cap: number; cap: number } | null>(null);
  const [capDecision, setCapDecision] = useState<'queue' | 'override' | 'exclude'>('queue');
  const [capExpiresAt, setCapExpiresAt] = useState<string>('');  // ISO date string

  // Objective (used for timing suggestions)
  const [objective] = useState<string>('promouvoir');

  // Event date (optional — links campaign to a calendar entry for RSVP)
  const [eventDate, setEventDate] = useState("");
  const [calendarEntryId, setCalendarEntryId] = useState<string | null>(null);
  const [calendarEntries, setCalendarEntries] = useState<Array<{ id: string; title: string; planned_date: string }>>([]);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const effectiveOperator = (ops: ("and" | "or")[]): "and" | "or" => {
    const orCount = ops.filter(o => o === "or").length;
    return orCount > ops.length / 2 ? "or" : "and";
  };

  const fetchEstimate = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setEstimating(true);
    if (conditions.length === 0) {
      fetch("/api/admin/campaigns/estimate?segment=tous")
        .then(r => r.json())
        .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
        .catch(() => setEstimating(false));
      return;
    }
    fetch("/api/admin/campaigns/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conditions: conditions.map(c => ({ type: c.type, value: c.value })),
        operator: effectiveOperator(ops),
      }),
    })
      .then(r => r.json())
      .then((d: { count: number }) => { setEstimate(d.count); setEstimating(false); })
      .catch(() => setEstimating(false));
  };

  useEffect(() => {
    fetchEstimate([], []);
    // Check channel availability (apple + web) with empty segment
    fetch("/api/admin/campaigns/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment_type: "tous", segment_rules: null, has_email: false, has_apple: true, has_web: true }),
    })
      .then(r => r.ok ? r.json() : null)
      .then((d: { apple: number; web: number } | null) => {
        if (d) setChannelsAvailable({ apple: d.apple > 0, web: d.web > 0 });
      })
      .catch(() => null);
    // Charger les articles SumUp pour le picker d'audience
    fetch("/api/admin/pos/products")
      .then(r => r.ok ? r.json() : [])
      .then((d: string[]) => { if (Array.isArray(d)) setPosProducts(d); })
      .catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConditionsChange = (conditions: SegmentCondition[], ops: ("and" | "or")[]) => {
    setSegmentConditions(conditions);
    setSegmentOperators(ops);
    fetchEstimate(conditions, ops);
  };

  const handleOperatorToggle = (gapIndex: number) => {
    const newOps = segmentOperators.map((op, i) => i === gapIndex ? (op === "and" ? "or" : "and") : op);
    setSegmentOperators(newOps);
    fetchEstimate(segmentConditions, newOps);
  };

  const buildSegmentParams = () => {
    const isSpecific = targeting === "specific";
    if (isSpecific) {
      return { segment_type: "specific", segment_rules: { customer_ids: specificCustomers.map(c => c.id), customer_names: specificCustomers.map(c => customerDisplayName(c)) } };
    }
    const hasCompound = segmentConditions.length > 1 || (segmentConditions.length === 1 && segmentConditions[0].type === "tag");
    const segment_type = segmentConditions.length === 0
      ? "tous"
      : segmentConditions.length === 1 && segmentConditions[0].type === "rfm"
        ? segmentConditions[0].value
        : "custom";
    const segment_rules = hasCompound
      ? {
          conditions: segmentConditions.map(c => ({ type: c.type, value: c.value })),
          operators: segmentOperators,
          operator: effectiveOperator(segmentOperators),
        }
      : null;
    return { segment_type, segment_rules };
  };

  const fetchChannelPreview = async () => {
    setLoadingPreview(true);
    setChannelPreview(null);
    try {
      const { segment_type, segment_rules } = buildSegmentParams();
      const res = await fetch("/api/admin/campaigns/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment_type,
          segment_rules,
          has_email: emailEnabled,
          has_apple: false,
          has_web: false,
        }),
      });
      const data = await res.json() as { total: number; email: number; apple: number; web: number; none: number; email_eligible?: number; email_at_cap?: number; cap?: number };
      setChannelPreview(data);
      // The preview API may return cap info
      if (data.email_at_cap !== undefined) {
        setCapPreview({
          email_eligible: data.email_eligible ?? data.email,
          email_at_cap: data.email_at_cap ?? 0,
          cap: data.cap ?? 3,
        });
      }
    } catch { /* ignore */ }
    setLoadingPreview(false);
  };

  useEffect(() => {
    if (step === 4) {
      fetchChannelPreview();
      // Charger les entrées du planning sans campagne liée
      fetch("/api/admin/campaign-calendar")
        .then(r => r.ok ? r.json() : [])
        .then((rows: Array<{ id: string; title: string; planned_date: string; campaign_id: string | null }>) => {
          const today = new Date().toISOString().slice(0, 10);
          setCalendarEntries(rows.filter(r => !r.campaign_id && r.planned_date >= today));
        })
        .catch(() => {});
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const openSaveModal = () => {
    setSaveName(campaignName.trim() || "Mon modèle");
    setSaveCategory("custom");
    setSaveStatus("idle");
    setShowSaveModal(true);
  };

  const handleSaveAsTemplate = async () => {
    if (!mailyJson) return;
    setSaveStatus("saving");
    await fetch("/api/admin/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: saveName.trim() || "Mon modèle",
        subject: emailSubject.trim(),
        category: saveCategory,
        content_json: mailyJson,
      }),
    });
    setSaveStatus("done");
    setTimeout(() => setShowSaveModal(false), 1400);
  };

  const handleSend = async () => {
    setSaving(true);
    setSendError(null);

    const emailOffer = emailEnabled && mailyJson ? { maily_json: mailyJson } : null;

    const offer = {
      ...(emailOffer ? { email: { subject: emailSubject.trim() || undefined, preheader: emailPreheader.trim() || undefined, ...emailOffer } } : {}),
    };

    const channels = [
      ...(emailEnabled && mailyJson ? ["email"] : []),
    ];

    const timing = sendMode === "immediate"
      ? { immediate: true }
      : { immediate: false, scheduledDate, scheduledTime };

    const { segment_type, segment_rules } = buildSegmentParams();

    try {
      const res = await fetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName.trim() || "Nouveau message",
          type: "ponctuelle",
          objective: objective,
          status: "active",
          segment_type,
          segment_rules,
          offer,
          channels,
          timing,
          capDecision: capDecision,
          expiresAt: capExpiresAt || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendError(data?.error ?? `Erreur ${res.status}`);
        setSaving(false);
        return;
      }
      // Lier la campagne à un événement du planning
      if (data?.id) {
        try {
          if (calendarEntryId) {
            // Entrée existante → PATCH pour lier
            await fetch(`/api/admin/campaign-calendar/${calendarEntryId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ campaign_id: data.id }),
            });
          } else if (eventDate) {
            // Nouvelle date → créer une entrée
            await fetch("/api/admin/campaign-calendar", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                planned_date: eventDate,
                title: campaignName.trim() || "Événement",
                campaign_id: data.id,
              }),
            });
          }
        } catch { /* non-blocking */ }
      }

      // Show success overlay then close
      const total = channelPreview?.total ?? estimate ?? 0;
      setSentTotal(total);
      setSentScheduled(sendMode === "scheduled");
      setSentSuccess(true);
      onCreated();
      setTimeout(() => { onClose(); }, 2800);
    } catch {
      setSendError("Erreur réseau — veuillez réessayer.");
      setSaving(false);
    }
  };

  const TIMING_SUGGESTIONS: Record<string, { days: string; time: string; reason: string }> = {
    promouvoir:  { days: "Jeudi ou vendredi", time: "10h–12h", reason: "L'intention d'achat du week-end se forme en fin de semaine" },
    reactiver:   { days: "Mardi ou mercredi", time: "9h–11h",  reason: "Énergie de début de semaine, sans la surcharge du lundi" },
    fideliser:   { days: "Mercredi",          time: "10h–12h", reason: "Milieu de semaine, moment calme pour lire ses emails" },
    recompenser: { days: "Mardi ou jeudi",    time: "10h–12h", reason: "Bon engagement en milieu de semaine" },
  };
  const timingSuggestion = TIMING_SUGGESTIONS[objective] ?? { days: "Mardi ou mercredi", time: "10h", reason: "Bon taux d'ouverture en milieu de semaine" };

  const canSendFinal =
    !saving &&
    (emailEnabled ? !!mailyJson : true) &&
    (sendMode === "scheduled" ? scheduledDate.trim() !== "" && scheduledTime.trim() !== "" : true);

  // ── Step navigation — saute Apple (2) et Web (3) si features désactivées ──
  const nextAfterEmail = UI_FEATURES.wallet ? 2 : (UI_FEATURES.webPush ? 3 : 4);
  const nextAfterApple = UI_FEATURES.webPush ? 3 : 4;
  const prevOfSummary  = UI_FEATURES.webPush ? 3 : (UI_FEATURES.wallet ? 2 : 1);
  const prevOfWeb      = UI_FEATURES.wallet ? 2 : 1;

  // ── Success overlay ───────────────────────────────────────────────────────
  if (sentSuccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)" }}>
        <div className="flex flex-col items-center gap-4 rounded-3xl px-10 py-10" style={{ background: "#FFFFFF" }}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: sentScheduled ? "#EEF0FF" : "#E8F8EE" }}>
            {sentScheduled
              ? <Clock className="h-8 w-8" style={{ color: ACCENT }} />
              : <Check className="h-8 w-8" style={{ color: "#15803D" }} />}
          </div>
          <p className="text-xl font-bold text-center" style={{ color: "#1C1C1E" }}>
            {sentScheduled ? "Campagne planifiée !" : "Message envoyé !"}
          </p>
          <p className="text-sm text-center" style={{ color: "#8E8E93" }}>
            {sentScheduled
              ? `Envoi programmé le ${new Date(scheduledDate + "T" + scheduledTime).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}.`
              : sentTotal > 0
                ? `${sentTotal} cliente${sentTotal > 1 ? "s" : ""} vont recevoir ce message.`
                : "Votre campagne est en cours d'envoi."
            }
          </p>
        </div>
      </div>
    );
  }

  // ── Step 0 — Audience ─────────────────────────────────────────────────────

  // ── Intervalle entre campagnes ───────────────────────────────────────────
  const daysSinceLast = lastBroadcastAt
    ? Math.floor((Date.now() - new Date(lastBroadcastAt).getTime()) / 86_400_000)
    : null;
  const daysUntilOk = daysSinceLast !== null ? Math.max(0, campaignIntervalDays - daysSinceLast) : 0;
  const recommendedDate = lastBroadcastAt
    ? new Date(new Date(lastBroadcastAt).getTime() + campaignIntervalDays * 86_400_000)
    : null;
  const recommendedDateStr = recommendedDate
    ? recommendedDate.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    : null;
  const recommendedInputDate = recommendedDate
    ? recommendedDate.toISOString().slice(0, 10)
    : null;

  if (step === 0) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>À qui envoyer ?</h2>
          <p className="text-sm mb-6" style={{ color: T.textTer }}>Définissez le nom et l&apos;audience de votre campagne.</p>

          {/* Bannière intervalle */}
          {daysUntilOk > 0 && (
            <div className="mb-5 rounded-2xl p-4" style={{ background: "#FFFBEB", border: "1px solid #FCD34D" }}>
              <p className="text-sm font-semibold mb-1" style={{ color: "#92610A" }}>
                Dernier envoi il y a {daysSinceLast} jour{daysSinceLast !== 1 ? "s" : ""}
              </p>
              <p className="text-xs mb-3" style={{ color: "#B45309" }}>
                Intervalle recommandé : {campaignIntervalDays} jours. Prochain envoi conseillé le <strong>{recommendedDateStr}</strong>.
              </p>
              <button
                onClick={() => {
                  setSendMode("scheduled");
                  if (recommendedInputDate) setScheduledDate(recommendedInputDate);
                  setScheduledTime("10:00");
                }}
                className="rounded-xl px-4 py-2 text-xs font-bold transition-all active:scale-95"
                style={sendMode === "scheduled" && scheduledDate === recommendedInputDate
                  ? { background: "#15803D", color: "#FFFFFF" }
                  : { background: "#FEF3C7", color: "#92610A", border: "1px solid #FCD34D" }}
              >
                {sendMode === "scheduled" && scheduledDate === recommendedInputDate
                  ? "✓ Programmé pour le " + recommendedDateStr
                  : "Programmer pour le " + recommendedDateStr}
              </button>
            </div>
          )}

          {/* Campaign name */}
          <div className="mb-6">
            <label className="text-xs font-semibold block mb-1.5" style={{ color: T.textTer }}>Nom de la campagne</label>
            <input
              type="text"
              value={campaignName}
              onChange={e => setCampaignName(e.target.value)}
              placeholder="Ex : Promo printemps 2026…"
              autoFocus
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
            />
          </div>

          {/* Audience toggle */}
          <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setTargeting("segment")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "segment"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Users className="h-3 w-3" /> Par segment
              </button>
              <button
                onClick={() => setTargeting("specific")}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={targeting === "specific"
                  ? { background: ACCENT, color: "#fff" }
                  : { background: "#F2F2F7", color: T.textTer, border: "1px solid #E5E5EA" }}
              >
                <Search className="h-3 w-3" /> Clients spécifiques
              </button>
            </div>

            {targeting === "segment" ? (
              <SegmentBuilder
                conditions={segmentConditions}
                operators={segmentOperators}
                visitTags={visitTags}
                customSegments={customSegments}
                posProducts={posProducts}
                onChange={handleConditionsChange}
                onOperatorToggle={handleOperatorToggle}
                estimate={estimate}
                estimating={estimating}
              />
            ) : (
              <>
                <CustomerSelector
                  selected={specificCustomers}
                  onAdd={c => setSpecificCustomers(prev => [...prev, c])}
                  onRemove={id => setSpecificCustomers(prev => prev.filter(c => c.id !== id))}
                />
                <p className="text-xs mt-1" style={{ color: ACCENT, minHeight: 16 }}>
                  {specificCustomers.length > 0
                    ? `${specificCustomers.length} client${specificCustomers.length > 1 ? "s" : ""} sélectionné${specificCustomers.length > 1 ? "s" : ""}`
                    : ""}
                </p>
              </>
            )}
          </div>
        </CenteredBody>
        <BottomBar>
          <div />
          <BtnNext onClick={() => setStep(1)} label="Suivant →" />
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 1 — Email ────────────────────────────────────────────────────────

  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "#F0F0F5" }}>
        {/* Top bar */}
        <div className="flex items-center gap-3 px-5 py-3 shrink-0"
          style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
          <button onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            style={{ background: "#F2F2F7" }}>
            <X className="h-4 w-4" style={{ color: T.textTer }} />
          </button>
          <p className="flex-1 text-sm font-semibold truncate" style={{ color: T.text }}>
            {campaignName.trim() || "Nouvelle campagne"}
          </p>
          <StepProgressBar current={1} />
        </div>

        {/* Subject + preheader + actions bar */}
        <div className="flex flex-col gap-0 px-5 pt-2.5 pb-2 shrink-0"
          style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E5EA" }}>
          <div className="flex items-center gap-3 mb-1.5">
          <input
            type="text"
            value={emailSubject}
            onChange={e => setEmailSubject(e.target.value)}
            placeholder="Objet de l'email…"
            className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          <button
            onClick={() => setShowMailyLibrary(true)}
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shrink-0 transition-colors"
            style={mailyJson
              ? { background: "#E8F8EE", color: "#15803D", border: "1.5px solid #BBF7D0" }
              : { background: "#EEF0FF", color: "#5865F2", border: "1.5px solid #C7D2FE" }
            }>
            {mailyJson ? <><Check className="h-3 w-3" /> Modèle chargé</> : <><BookOpen className="h-3 w-3" /> Bibliothèque</>}
          </button>
          {mailyJson && (
            <>
              <button
                onClick={openSaveModal}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shrink-0 transition-colors"
                style={{ background: "#F5F3FF", color: "#7C3AED", border: "1.5px solid #DDD6FE" }}
                title="Sauvegarder comme modèle réutilisable">
                <Save className="h-3 w-3" /> Sauvegarder
              </button>
              <button
                onClick={() => { setMailyJson(null); setEditorKey(k => k + 1); }}
                className="flex items-center justify-center h-8 w-8 rounded-xl text-xs shrink-0"
                style={{ background: "#FEF2F2", color: "#EF4444" }}
                title="Effacer le contenu">
                ✕
              </button>
            </>
          )}
          </div>
          {/* Preheader — aperçu affiché sous l'objet dans la boîte mail */}
          <input
            type="text"
            value={emailPreheader}
            onChange={e => setEmailPreheader(e.target.value)}
            placeholder="Aperçu (optionnel) — texte affiché sous l'objet dans la boîte mail"
            maxLength={140}
            className="w-full rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.textTer }}
          />
        </div>

        {/* Maily editor — full remaining height */}
        <div className="flex-1 overflow-y-auto py-6">
          <div className="max-w-2xl mx-auto px-4">
            <MailyEditor
              key={editorKey}
              contentJson={mailyJson ?? undefined}
              onChange={(json) => setMailyJson(json)}
            />
          </div>
        </div>

        <BottomBar>
          <BtnBack onClick={() => setStep(0)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setEmailEnabled(false); setStep(nextAfterEmail); }} />
            <BtnNext onClick={() => { setEmailEnabled(true); setStep(nextAfterEmail); }} />
          </div>
        </BottomBar>

        {/* Bibliothèque Maily modal */}
        {showMailyLibrary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
              <TemplateLibrary
                onSelect={(t) => {
                  setMailyJson(t.content_json as JSONContent);
                  setEditorKey(k => k + 1);
                  if (t.subject && !emailSubject) setEmailSubject(t.subject);
                  if (t.preheader && !emailPreheader) setEmailPreheader(t.preheader);
                  setShowMailyLibrary(false);
                }}
              />
              <button
                onClick={() => setShowMailyLibrary(false)}
                className="mt-4 w-full rounded-xl py-2 text-sm font-medium"
                style={{ background: "#F2F2F7", color: "#8E8E93" }}>
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Modal sauvegarder comme modèle */}
        {showSaveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 space-y-4">
              {saveStatus === "done" ? (
                <div className="text-center py-4 space-y-2">
                  <div className="flex justify-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full" style={{ background: "#E8F8EE" }}>
                      <Check className="h-5 w-5" style={{ color: "#15803D" }} />
                    </div>
                  </div>
                  <p className="text-sm font-semibold" style={{ color: "#15803D" }}>Modèle sauvegardé !</p>
                  <p className="text-xs" style={{ color: "#8E8E93" }}>Accessible dans Modèles → Bibliothèque</p>
                </div>
              ) : (
                <>
                  <div>
                    <h3 className="text-base font-bold mb-1" style={{ color: T.text }}>Sauvegarder comme modèle</h3>
                    <p className="text-xs" style={{ color: T.textTer }}>Ce modèle sera disponible dans votre bibliothèque pour vos prochaines campagnes.</p>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Nom du modèle</label>
                      <input
                        value={saveName}
                        onChange={e => setSaveName(e.target.value)}
                        className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                        style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Catégorie</label>
                      <select
                        value={saveCategory}
                        onChange={e => setSaveCategory(e.target.value)}
                        className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                        style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}>
                        <option value="custom">Mes modèles</option>
                        <option value="promo">Promo</option>
                        <option value="saisonnier">Saisonnier</option>
                        <option value="actualite">Actualité</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setShowSaveModal(false)}
                      className="flex-1 rounded-xl py-2 text-sm font-medium"
                      style={{ background: "#F2F2F7", color: "#8E8E93" }}>
                      Annuler
                    </button>
                    <button
                      onClick={handleSaveAsTemplate}
                      disabled={saveStatus === "saving" || !saveName.trim()}
                      className="flex-1 rounded-xl py-2 text-sm font-semibold disabled:opacity-50"
                      style={{ background: "#7C3AED", color: "#fff" }}>
                      {saveStatus === "saving" ? "Enregistrement…" : "Sauvegarder"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Step 2 — Apple Wallet Push (masqué si UI_FEATURES.wallet = false) ──────

  if (step === 2 && UI_FEATURES.wallet) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 2/3
            </span>
          </div>

          <StepProgressBar current={2} />

          <div className="rounded-xl px-4 py-3 mb-4 text-sm font-medium"
            style={{ background: "#FFF8ED", border: "1px solid #FECF7A", color: "#92400E" }}>
            🍎 Notification sur l&apos;écran de verrouillage des clients iPhone qui ont installé leur carte
          </div>
          {channelsAvailable.apple === false && (
            <div className="rounded-xl px-4 py-2.5 mb-4 text-xs" style={{ background: "#F2F2F7", color: T.textTer }}>
              Aucun client dans votre base n&apos;a Apple Wallet configuré pour l&apos;instant — vous pouvez quand même préparer la notification.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: appleTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {appleTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={appleTitle}
                  onChange={e => setAppleTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: appleBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {appleBody.length}/180
                  </span>
                </div>
                <textarea
                  value={appleBody}
                  onChange={e => setAppleBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview */}
            <div className="flex justify-center">
              <WalletPushPreview pushTitle={appleTitle} pushBody={appleBody} />
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(1)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setApplePushEnabled(false); setStep(nextAfterApple); }} />
            <BtnNext onClick={() => { setApplePushEnabled(true); setStep(nextAfterApple); }} />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 3 — Web Push (masqué si UI_FEATURES.webPush = false) ─────────────

  if (step === 3 && UI_FEATURES.webPush) {
    return (
      <FullScreenShell onClose={onClose} campaignName={campaignName}>
        <CenteredBody>
          <div className="flex items-center gap-2 mb-4">
            <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#EEF0FF", color: ACCENT }}>
              Étape 3/3
            </span>
          </div>

          <StepProgressBar current={3} />

          <div className="rounded-xl px-4 py-3 mb-4 text-sm font-medium"
            style={{ background: "#F0F9FF", border: "1px solid #BAE6FD", color: "#075985" }}>
            📲 Notification navigateur (Android Chrome, desktop) pour les clients qui ont activé les notifications
          </div>
          {channelsAvailable.web === false && (
            <div className="rounded-xl px-4 py-2.5 mb-4 text-xs" style={{ background: "#F2F2F7", color: T.textTer }}>
              Aucun client n&apos;a activé les notifications web pour l&apos;instant — vous pouvez quand même préparer la notification.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Titre</label>
                  <span className="text-xs tabular-nums" style={{ color: webTitle.length > 60 ? "#FF3B30" : T.textTer }}>
                    {webTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={webTitle}
                  onChange={e => setWebTitle(e.target.value.slice(0, 60))}
                  placeholder="Votre offre exclusive…"
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" style={{ color: T.textTer }}>Message</label>
                  <span className="text-xs tabular-nums" style={{ color: webBody.length > 180 ? "#FF3B30" : T.textTer }}>
                    {webBody.length}/180
                  </span>
                </div>
                <textarea
                  value={webBody}
                  onChange={e => setWebBody(e.target.value.slice(0, 180))}
                  placeholder="Bonjour {firstName}, votre récompense vous attend…"
                  rows={4}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none resize-none"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <p className="text-xs" style={{ color: "#AEAEB2" }}>
                Variables : {"{firstName}"} {"{points}"}
              </p>
            </div>

            {/* Preview — web push uses bell icon */}
            <div className="flex justify-center">
              <div style={{ width: "100%", maxWidth: 320, background: "#1C1C1E", borderRadius: 40, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.4)", padding: "40px 20px 28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, padding: "0 4px" }}>
                  <span style={{ color: "#fff", fontSize: 13, fontWeight: 600, fontFamily: "system-ui, sans-serif" }}>9:41</span>
                  <span style={{ color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "system-ui, sans-serif" }}>●●● 100%</span>
                </div>
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                  <p style={{ margin: 0, color: "#fff", fontSize: 60, fontWeight: 200, fontFamily: "system-ui, sans-serif", letterSpacing: -2, lineHeight: 1 }}>9:41</p>
                  <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 14, fontFamily: "system-ui, sans-serif" }}>
                    {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                </div>
                <div style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(20px)", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.18)" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: "#34C759", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 18 }}>🔔</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif" }}>Ma Boutique</p>
                        <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)", fontFamily: "system-ui, sans-serif" }}>À l&apos;instant</p>
                      </div>
                      <p style={{ margin: "3px 0 0", fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "system-ui, sans-serif", lineHeight: 1.3 }}>
                        {injectVars(webTitle) || <span style={{ color: "rgba(255,255,255,0.35)" }}>Titre de la notification</span>}
                      </p>
                      {webBody && <p style={{ margin: "3px 0 0", fontSize: 12, color: "rgba(255,255,255,0.72)", fontFamily: "system-ui, sans-serif", lineHeight: 1.4 }}>{injectVars(webBody)}</p>}
                    </div>
                  </div>
                </div>
                <div style={{ width: 120, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.35)", margin: "24px auto 0" }} />
              </div>
            </div>
          </div>
        </CenteredBody>
        <BottomBar>
          <BtnBack onClick={() => setStep(prevOfWeb)} />
          <div className="flex items-center gap-2">
            <BtnSkip onClick={() => { setWebPushEnabled(false); setStep(4); }} />
            <BtnNext onClick={() => { setWebPushEnabled(true); setStep(4); }} label="Voir le récapitulatif →" />
          </div>
        </BottomBar>
      </FullScreenShell>
    );
  }

  // ── Step 4 — Récapitulatif ────────────────────────────────────────────────

  return (
    <FullScreenShell onClose={onClose} campaignName={campaignName}>
      <CenteredBody>
        <h2 className="text-2xl font-bold mb-1" style={{ color: T.text }}>Récapitulatif</h2>
        <p className="text-sm mb-6" style={{ color: T.textTer }}>Vérifiez avant d&apos;envoyer.</p>

        {/* Campaign name */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-1" style={{ color: T.textTer }}>Campagne</p>
          <p className="text-base font-bold" style={{ color: T.text }}>{campaignName.trim() || "Nouveau message"}</p>
        </div>

        {/* Contenu */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Contenu</p>
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {emailEnabled && mailyJson ? (
                <Check className="h-4 w-4 shrink-0" style={{ color: "#15803D" }} />
              ) : (
                <Minus className="h-4 w-4 shrink-0" style={{ color: T.textTer }} />
              )}
              <span style={{ color: emailEnabled && mailyJson ? T.text : T.textTer }}>
                {emailEnabled && mailyJson
                  ? <>Email — <span style={{ color: T.textTer }}>{emailSubject.trim() || "Sans objet"}</span></>
                  : "Email (ignoré)"}
              </span>
            </div>
            <button
              onClick={() => setStep(1)}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg"
              style={{ background: "#EEF0FF", color: ACCENT }}
            >
              Modifier
            </button>
          </div>
        </div>

        {/* Event date (optional) */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-1" style={{ color: T.textTer }}>
            Lier à un événement <span style={{ color: "#AEAEB2", fontWeight: 400 }}>(optionnel)</span>
          </p>
          <p className="text-xs mb-3" style={{ color: "#AEAEB2" }}>
            Si votre email contient un bouton RSVP, liez-le à un événement du planning pour afficher le widget sur la page fidélité.
          </p>

          {/* Entrées du planning sans campagne */}
          {calendarEntries.length > 0 && (
            <div className="space-y-1.5 mb-3">
              {calendarEntries.map(e => {
                const label = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" })
                  .format(new Date(e.planned_date + "T12:00:00"));
                const selected = calendarEntryId === e.id;
                return (
                  <button
                    key={e.id}
                    onClick={() => { setCalendarEntryId(selected ? null : e.id); setEventDate(""); }}
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors"
                    style={selected
                      ? { background: "#EEF0FF", border: "1.5px solid #5865F2" }
                      : { background: "#F8F9FA", border: "1px solid #E5E5EA" }
                    }
                  >
                    <span className="text-base">📅</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate" style={{ color: "#1C1C1E" }}>{e.title}</p>
                    </div>
                    <span className="shrink-0 text-xs font-medium" style={{ color: selected ? "#5865F2" : "#AEAEB2" }}>{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Autre date manuelle */}
          {!calendarEntryId && (
            <input
              type="date"
              value={eventDate}
              onChange={e => setEventDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
              placeholder={calendarEntries.length > 0 ? "Autre date…" : "Date de l'événement"}
            />
          )}
        </div>

        {/* Channel preview */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Portée estimée</p>
          {loadingPreview ? (
            <div className="flex items-center gap-2 py-4 justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-t-transparent"
                style={{ borderColor: "#E5E5EA", borderTopColor: ACCENT }} />
              <span className="text-sm" style={{ color: T.textTer }}>Calcul en cours…</span>
            </div>
          ) : channelPreview ? (
            <div className="space-y-1.5 text-sm">
              {emailEnabled && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span className="flex items-center gap-1.5" style={{ color: T.text }}><Mail className="h-3.5 w-3.5" /> Email</span>
                  <span className="font-semibold tabular-nums" style={{ color: T.text }}>
                    {channelPreview.email} client{channelPreview.email !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              {channelPreview.none > 0 && (
                <div className="flex items-center justify-between py-1.5"
                  style={{ borderBottom: "1px solid #F2F2F7" }}>
                  <span className="flex items-center gap-1.5" style={{ color: "#FF9500" }}><AlertTriangle className="h-3.5 w-3.5" /> Sans email</span>
                  <span className="font-semibold tabular-nums" style={{ color: "#FF9500" }}>
                    {channelPreview.none} client{channelPreview.none !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <span className="font-bold" style={{ color: T.text }}>Total audience</span>
                <span className="font-bold tabular-nums" style={{ color: T.text }}>
                  {channelPreview.total} client{channelPreview.total !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm py-2 text-center" style={{ color: T.textTer }}>
              Impossible de charger l&apos;estimation.
            </p>
          )}
        </div>

        {/* Envoi */}
        <div className="rounded-2xl p-5 mb-4" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <p className="text-xs font-semibold mb-3" style={{ color: T.textTer }}>Envoi</p>

          {/* Cap awareness */}
          {capPreview && capPreview.email_at_cap > 0 && (
            <div className="rounded-xl px-4 py-3 mb-4" style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
              <p className="text-xs font-semibold mb-2" style={{ color: "#92400E" }}>
                {capPreview.email_at_cap} client{capPreview.email_at_cap > 1 ? "s" : ""} au cap — déjà {capPreview.cap} emails ce mois
              </p>
              <div className="flex flex-col gap-1.5">
                {[
                  { value: 'queue' as const, label: "Mettre en file d'attente", desc: "Envoi dès qu'ils repassent sous le cap" },
                  { value: 'override' as const, label: 'Envoyer quand même', desc: 'Cette campagne est importante — passer outre' },
                  { value: 'exclude' as const, label: 'Les exclure', desc: `Seuls les ${capPreview.email_eligible} autres clients recevront l'email` },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setCapDecision(opt.value)}
                    className="flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors"
                    style={capDecision === opt.value
                      ? { background: "#EEF0FF", border: "1px solid #C7D2FE" }
                      : { background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                  >
                    <span className="mt-0.5 h-4 w-4 rounded-full flex-shrink-0 flex items-center justify-center"
                      style={{ border: `2px solid ${capDecision === opt.value ? "#5865F2" : "#C7C7CC"}` }}>
                      {capDecision === opt.value && <span className="h-2 w-2 rounded-full" style={{ background: "#5865F2" }} />}
                    </span>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: "#1C1C1E" }}>{opt.label}</p>
                      <p className="text-[11px]" style={{ color: "#8E8E93" }}>{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              {capDecision === 'queue' && (
                <div className="mt-3">
                  <label className="text-[11px] font-medium block mb-1" style={{ color: "#92400E" }}>Date limite d&apos;envoi (optionnel)</label>
                  <input
                    type="date"
                    value={capExpiresAt ? capExpiresAt.split('T')[0] : ''}
                    onChange={e => setCapExpiresAt(e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : '')}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
                  />
                  <p className="text-[10px] mt-1" style={{ color: "#8E8E93" }}>Passée cette date, les emails non envoyés seront annulés</p>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setSendMode("immediate")}
              className="flex-1 rounded-xl py-2 text-sm font-semibold transition-colors"
              style={sendMode === "immediate"
                ? { background: ACCENT, color: "#fff" }
                : { background: "#F2F2F7", color: T.textTer }}
            >
              <Zap className="h-3.5 w-3.5" /> Envoyer maintenant
            </button>
            <button
              onClick={() => setSendMode("scheduled")}
              className="flex-1 rounded-xl py-2 text-sm font-semibold transition-colors"
              style={sendMode === "scheduled"
                ? { background: ACCENT, color: "#fff" }
                : { background: "#F2F2F7", color: T.textTer }}
            >
              <Clock className="h-3.5 w-3.5" /> Programmer
            </button>
          </div>
          {sendMode === "scheduled" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Date</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={e => setScheduledDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: T.textTer }}>Heure</label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={e => setScheduledTime(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
                />
              </div>
            </div>
          )}

          {/* Timing suggestion */}
          <div className="mt-3 rounded-xl px-3 py-2.5" style={{ background: "#EEF0FF", border: "1px solid #C7D2FE" }}>
            <p className="text-xs font-semibold mb-0.5" style={{ color: "#3730A3" }}>Recommandation</p>
            <p className="text-xs" style={{ color: "#4338CA" }}>
              <span className="font-semibold">{timingSuggestion.days}</span> · {timingSuggestion.time}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "#6366F1" }}>{timingSuggestion.reason}</p>
          </div>
        </div>

        {/* Error banner */}
        {sendError && (
          <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 mb-4"
            style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
            <p className="text-sm font-medium" style={{ color: "#DC2626" }}>{sendError}</p>
            <button onClick={() => setSendError(null)} style={{ color: "#DC2626" }}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </CenteredBody>
      <BottomBar>
        <BtnBack onClick={() => setStep(prevOfSummary)} />
        <button
          onClick={handleSend}
          disabled={!canSendFinal}
          className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
          style={{ background: "#34C759" }}
        >
          <Send className="h-4 w-4" />
          {saving
            ? (sendMode === "scheduled" ? "Planification…" : "Envoi…")
            : (sendMode === "scheduled" ? "Planifier la campagne" : "Envoyer la campagne")
          }
        </button>
      </BottomBar>
    </FullScreenShell>
  );
}
