"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Zap, TrendingDown, Gift, UserPlus, Star, Calendar,
  ChevronRight, X, Send, Loader2, CheckCircle, AlertTriangle,
  ShoppingBag, Scissors, Users, Mail,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import type { ShopPilotage, SegmentCounts, Recommendation } from "./types";

const MailyEditor = dynamic(
  () => import("@/app/(admin)/modeles/MailyEditor").then((m) => m.MailyEditor),
  { ssr: false, loading: () => <div className="h-64 rounded-lg bg-gray-800 animate-pulse" /> }
);

// ─── Constantes ───────────────────────────────────────────────────────────────

const SEGMENT_LABELS: Record<string, string> = {
  fantomes:        "Clients perdus (60j+)",
  a_risque:        "Clients à risque (30-60j)",
  proches_graal:   "Proches de la récompense",
  nouveaux:        "Nouveaux clients",
  champions:       "Clients VIP",
  actifs:          "Clients récents",
};

const CAP_OPTIONS = [
  { value: "queue",    label: "Mettre en file",    desc: "Différé si le client a déjà reçu trop d'emails" },
  { value: "override", label: "Forcer l'envoi",     desc: "Ignorer le cap — à utiliser pour les offres importantes" },
  { value: "exclude",  label: "Exclure les surexposés", desc: "Ne pas envoyer aux clients au cap" },
] as const;

// ─── Segment pills ────────────────────────────────────────────────────────────

function SegmentPills({ segments, shopType }: { segments: SegmentCounts; shopType: string }) {
  const pills: { icon: React.ReactNode; label: string; count: number; color: string }[] = [];

  if (shopType === "grooming") {
    if (segments.recent_appointments > 0)
      pills.push({ icon: <Calendar className="h-3 w-3" />, label: "Post-RDV", count: segments.recent_appointments, color: "bg-blue-900/60 text-blue-300 border-blue-800" });
    if (segments.vip > 0)
      pills.push({ icon: <Star className="h-3 w-3" />, label: "Fidèles", count: segments.vip, color: "bg-amber-900/60 text-amber-300 border-amber-800" });
    if (segments.nouveaux > 0)
      pills.push({ icon: <UserPlus className="h-3 w-3" />, label: "Nouveaux", count: segments.nouveaux, color: "bg-emerald-900/60 text-emerald-300 border-emerald-800" });
  } else {
    if (segments.inactifs_60 > 0)
      pills.push({ icon: <TrendingDown className="h-3 w-3" />, label: "Perdus 60j+", count: segments.inactifs_60, color: "bg-red-900/60 text-red-300 border-red-800" });
    if (segments.inactifs_30 > 0)
      pills.push({ icon: <AlertTriangle className="h-3 w-3" />, label: "À risque 30-60j", count: segments.inactifs_30, color: "bg-orange-900/60 text-orange-300 border-orange-800" });
    if (segments.proches_recompense > 0)
      pills.push({ icon: <Gift className="h-3 w-3" />, label: "Proches récompense", count: segments.proches_recompense, color: "bg-purple-900/60 text-purple-300 border-purple-800" });
    if (segments.nouveaux > 0)
      pills.push({ icon: <UserPlus className="h-3 w-3" />, label: "Nouveaux", count: segments.nouveaux, color: "bg-emerald-900/60 text-emerald-300 border-emerald-800" });
    if (segments.vip > 0)
      pills.push({ icon: <Star className="h-3 w-3" />, label: "VIP", count: segments.vip, color: "bg-amber-900/60 text-amber-300 border-amber-800" });
  }

  if (pills.length === 0) return <p className="text-xs text-gray-600">Aucun segment avec données</p>;

  return (
    <div className="flex flex-wrap gap-1.5">
      {pills.map((p) => (
        <span key={p.label} className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${p.color}`}>
          {p.icon}
          <span className="font-semibold">{p.count}</span>
          <span className="opacity-75">{p.label}</span>
        </span>
      ))}
    </div>
  );
}

// ─── Urgency badge ────────────────────────────────────────────────────────────

function UrgencyBadge({ urgency }: { urgency: Recommendation["urgency"] }) {
  const config = {
    high:   { label: "Urgent",    cls: "bg-red-900/60 text-red-300 border-red-800" },
    medium: { label: "À faire",   cls: "bg-amber-900/60 text-amber-300 border-amber-800" },
    low:    { label: "OK",        cls: "bg-gray-800 text-gray-500 border-gray-700" },
  };
  const c = config[urgency];
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${c.cls}`}>
      {c.label}
    </span>
  );
}

// ─── Shop card ────────────────────────────────────────────────────────────────

function ShopCard({ shop, onLaunch }: { shop: ShopPilotage; onLaunch: (shop: ShopPilotage) => void }) {
  const { recommendation: rec } = shop;
  const isGrooming = shop.shopType === "grooming";

  return (
    <div className="flex flex-col rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isGrooming ? "bg-blue-900/60" : "bg-indigo-900/60"}`}>
            {isGrooming ? <Scissors className="h-4 w-4 text-blue-400" /> : <ShoppingBag className="h-4 w-4 text-indigo-400" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-100">{shop.shopName}</p>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Users className="h-3 w-3" />
              {shop.totalCustomers} clients avec email
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${isGrooming ? "bg-blue-900/40 text-blue-400 border-blue-800" : "bg-indigo-900/40 text-indigo-400 border-indigo-800"}`}>
            {isGrooming ? "Grooming" : "Retail"}
          </span>
          <UrgencyBadge urgency={rec.urgency} />
        </div>
      </div>

      {/* Segments */}
      <div className="px-5 py-3 border-b border-gray-800">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-600">
          {isGrooming ? "Opportunités produits" : "Segments clients"}
        </p>
        <SegmentPills segments={shop.segments} shopType={shop.shopType} />
      </div>

      {/* Dernières campagnes */}
      {shop.recentCampaigns.length > 0 && (
        <div className="px-5 py-3 border-b border-gray-800">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-600">Derniers envois</p>
          <div className="space-y-1">
            {shop.recentCampaigns.map((c) => {
              const openRate = c.sent > 0 ? Math.round((c.opened / c.sent) * 100) : 0;
              const date = c.sent_at
                ? new Date(c.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
                : "—";
              return (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-gray-400 flex items-center gap-1.5">
                    <Mail className="h-3 w-3 shrink-0 text-gray-600" />
                    {c.name}
                  </p>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-gray-600">
                    <span>{c.sent} envois</span>
                    {openRate > 0 && (
                      <span className={openRate >= 30 ? "text-emerald-500" : openRate >= 15 ? "text-amber-500" : "text-red-500"}>
                        {openRate}% ouv.
                      </span>
                    )}
                    <span>{date}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recommandation */}
      <div className="flex-1 px-5 py-4">
        {rec.segment ? (
          <>
            <div className={`mb-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 ${rec.urgency === "high" ? "border-amber-800 bg-amber-900/20" : "border-gray-700 bg-gray-800/60"}`}>
              <Zap className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${rec.urgency === "high" ? "text-amber-400" : "text-gray-500"}`} />
              <div>
                <p className="text-xs font-semibold text-gray-200">{rec.label}</p>
                <p className="mt-0.5 text-xs text-gray-500">{rec.reason}</p>
              </div>
            </div>
            <button
              onClick={() => onLaunch(shop)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              Créer la campagne
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-gray-800 bg-gray-800/40 px-3 py-2.5">
            <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
            <p className="text-xs text-gray-500">{rec.reason}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Modal de création de campagne ────────────────────────────────────────────

interface ModalProps {
  shop: ShopPilotage;
  onClose: () => void;
  onSent: () => void;
}

function CampaignModal({ shop, onClose, onSent }: ModalProps) {
  const rec = shop.recommendation;
  const [subject, setSubject] = useState(rec.subject || "");
  const [campaignName, setCampaignName] = useState(rec.label || "");
  const [segment, setSegment] = useState<string>(rec.segment ?? "");
  const [mailyJson, setMailyJson] = useState<JSONContent | undefined>();
  const [showEditor, setShowEditor] = useState(false);
  const [capDecision, setCapDecision] = useState<"queue" | "override" | "exclude">("queue");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ sent: number; queued: number; skipped: number } | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const isGrooming = shop.shopType === "grooming";

  // Segments disponibles selon le type de boutique
  const availableSegments = isGrooming
    ? [
        { value: "actifs", label: "Clients récents (post-RDV)" },
        { value: "champions", label: "Clients fidèles (VIP)" },
        { value: "nouveaux", label: "Nouveaux clients" },
        { value: "", label: "Tous les clients" },
      ]
    : [
        { value: "fantomes", label: "Clients perdus (60j+)" },
        { value: "a_risque", label: "Clients à risque (30-60j)" },
        { value: "proches_graal", label: "Proches de la récompense" },
        { value: "nouveaux", label: "Nouveaux clients" },
        { value: "champions", label: "Clients VIP" },
        { value: "", label: "Tous les clients" },
      ];

  async function handleSend() {
    if (!subject.trim()) { setErrMsg("Le sujet est requis"); return; }
    if (!mailyJson) { setErrMsg("Composez l'email avant d'envoyer"); return; }
    setErrMsg(null);
    setSending(true);
    try {
      const res = await fetch("/api/supergestion59/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: shop.shopId,
          segment: segment || null,
          subject,
          maily_json: mailyJson,
          campaign_name: campaignName,
          cap_decision: capDecision,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setErrMsg(data.error ?? "Erreur lors de l'envoi"); return; }
      setResult({ sent: data.sent ?? 0, queued: data.queued ?? 0, skipped: data.skipped ?? 0 });
    } catch (e: any) {
      setErrMsg(e?.message ?? "Erreur réseau");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-gray-100">Nouvelle campagne</h2>
            <p className="text-xs text-gray-500">{shop.shopName}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-800 hover:text-gray-300">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Succès */}
        {result ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10">
            <CheckCircle className="h-12 w-12 text-emerald-500" />
            <p className="text-lg font-semibold text-gray-100">Campagne envoyée !</p>
            <div className="flex gap-6 text-center">
              <div><p className="text-2xl font-bold text-emerald-400">{result.sent}</p><p className="text-xs text-gray-500">envoyés</p></div>
              {result.queued > 0 && <div><p className="text-2xl font-bold text-amber-400">{result.queued}</p><p className="text-xs text-gray-500">en file</p></div>}
              {result.skipped > 0 && <div><p className="text-2xl font-bold text-gray-500">{result.skipped}</p><p className="text-xs text-gray-500">ignorés</p></div>}
            </div>
            <button onClick={() => { onSent(); onClose(); }} className="mt-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Fermer
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="space-y-5 px-6 py-5">

              {/* Nom + segment */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-400">Nom de la campagne</label>
                  <input
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Ex. Réengagement mars"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-400">Segment ciblé</label>
                  <select
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 focus:border-indigo-500 focus:outline-none"
                  >
                    {availableSegments.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sujet */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-400">Objet de l'email</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Objet de l'email…"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Éditeur Maily */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowEditor((v) => !v)}
                  className="flex items-center gap-2 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {showEditor ? "Masquer l'éditeur" : "Composer l'email"}
                  {!mailyJson && !showEditor && <span className="rounded-full bg-red-900/60 px-1.5 py-0.5 text-[10px] text-red-400 border border-red-800">requis</span>}
                  {mailyJson && <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />}
                </button>
                {showEditor && (
                  <div className="mt-3 rounded-xl border border-gray-700 overflow-hidden">
                    <MailyEditor
                      contentJson={mailyJson}
                      onChange={setMailyJson}
                    />
                  </div>
                )}
              </div>

              {/* Cap de fréquence */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Cap de fréquence ({shop.frequencyCap} emails/30 jours)
                </label>
                <div className="space-y-2">
                  {CAP_OPTIONS.map((opt) => (
                    <label key={opt.value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${capDecision === opt.value ? "border-indigo-600 bg-indigo-900/30" : "border-gray-700 bg-gray-800/60 hover:border-gray-600"}`}>
                      <input
                        type="radio"
                        name="capDecision"
                        value={opt.value}
                        checked={capDecision === opt.value}
                        onChange={() => setCapDecision(opt.value)}
                        className="mt-0.5 accent-indigo-500"
                      />
                      <div>
                        <p className="text-xs font-medium text-gray-200">{opt.label}</p>
                        <p className="text-xs text-gray-500">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {errMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-red-800 bg-red-900/20 px-3 py-2.5 text-xs text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {errMsg}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        {!result && (
          <div className="flex items-center justify-end gap-3 border-t border-gray-800 px-6 py-4">
            <button onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-gray-400 hover:text-gray-200">
              Annuler
            </button>
            <button
              onClick={handleSend}
              disabled={sending || !subject.trim() || !mailyJson}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {sending ? "Envoi en cours…" : "Envoyer maintenant"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export function PilotageClient({ initialShops }: { initialShops: ShopPilotage[] }) {
  const [shops] = useState(initialShops);
  const [activeModal, setActiveModal] = useState<ShopPilotage | null>(null);

  const urgent = shops.filter((s) => s.recommendation.urgency === "high");
  const medium = shops.filter((s) => s.recommendation.urgency === "medium");
  const low = shops.filter((s) => s.recommendation.urgency === "low");

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-white">Pilotage campagnes</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {shops.length} boutique{shops.length !== 1 ? "s" : ""}
          {urgent.length > 0 && <> — <span className="text-red-400 font-medium">{urgent.length} urgente{urgent.length !== 1 ? "s" : ""}</span></>}
          {medium.length > 0 && <>, <span className="text-amber-400 font-medium">{medium.length} à traiter</span></>}
        </p>
      </div>

      {shops.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-gray-800">
          <p className="text-sm text-gray-600">Aucune boutique configurée</p>
        </div>
      ) : (
        <div className="space-y-8">
          {urgent.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-500">
                <Zap className="h-3.5 w-3.5" /> Actions urgentes
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {urgent.map((s) => <ShopCard key={s.shopId} shop={s} onLaunch={setActiveModal} />)}
              </div>
            </section>
          )}
          {medium.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <TrendingDown className="h-3.5 w-3.5" /> À traiter cette semaine
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {medium.map((s) => <ShopCard key={s.shopId} shop={s} onLaunch={setActiveModal} />)}
              </div>
            </section>
          )}
          {low.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
                <CheckCircle className="h-3.5 w-3.5" /> Tout va bien
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                {low.map((s) => <ShopCard key={s.shopId} shop={s} onLaunch={setActiveModal} />)}
              </div>
            </section>
          )}
        </div>
      )}

      {activeModal && (
        <CampaignModal
          shop={activeModal}
          onClose={() => setActiveModal(null)}
          onSent={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
