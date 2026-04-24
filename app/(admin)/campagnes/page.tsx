"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Settings, BarChart2, Copy, X, Send, Users, ChevronRight, Trash2, Inbox, Gift, Megaphone, Gem, Cake, UserPlus, Clock, AlertTriangle, Trophy, CreditCard, Search, type LucideIcon } from "lucide-react";
import { QuickCampaign } from "./QuickCampaign";
import { CampaignCalendar } from "./CampaignCalendar";
import { TemplateEditor, type TemplateConfig, type LoyaltyTier } from "../modeles/TemplateEditor";
import { TEMPLATE_DEFINITIONS } from "../modeles/template-definitions";

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

const STATUS_STYLES: Record<string, { label: string; bg: string; color: string }> = {
  active:    { label: "Active",     bg: "#E8F8EE", color: "#15803D" },
  draft:     { label: "Brouillon",  bg: "#F2F2F7", color: "#8E8E93" },
  scheduled: { label: "Programmée", bg: "#EEF0FF", color: "#5865F2" },
  paused:    { label: "En pause",   bg: "#FFF3E0", color: "#FF9500" },
  completed: { label: "Terminée",   bg: "#F2F2F7", color: "#8E8E93" },
};

const OBJECTIVE_ICON_MAP: Record<string, LucideIcon> = {
  reactiver: Inbox, recompenser: Gift, promouvoir: Megaphone, fideliser: Gem, anniversaire: Cake,
};

const TEMPLATE_ICON_MAP: Record<string, LucideIcon> = {
  UserPlus, Cake, Inbox, Gift, Clock, AlertTriangle, Trophy, CreditCard, Megaphone,
};

interface CampaignOffer {
  mode?: "email" | "wallet";
  email?: { subject?: string; maily_json?: unknown };
  pushTitle?: string;
  pushBody?: string;
}

interface SegmentRules {
  conditions?: { type: "rfm" | "tag"; value: string; label?: string; icon?: string }[];
  operators?: ("and" | "or")[];
  operator?: "and" | "or";
}

interface Campaign {
  id: string;
  name: string;
  type: string;
  objective: string;
  status: string;
  stats: { sent?: number; opened?: number; clicked?: number; redeemed?: number } | null;
  created_at: string;
  sent_at: string | null;
  offer: CampaignOffer | null;
  segment_type: string | null;
  segment_rules: SegmentRules | null;
  channels: string[] | null;
}

// ─── Campaign Detail Panel ────────────────────────────────────────────────────

function CampaignDetailPanel({ campaign, onClose, onReuse, onDeleted }: {
  campaign: Campaign;
  onClose: () => void;
  onReuse: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    await fetch(`/api/admin/campaigns/${campaign.id}`, { method: "DELETE" });
    onDeleted();
  };

  const s = STATUS_STYLES[campaign.status] ?? STATUS_STYLES.draft;
  const ObjectiveIcon = OBJECTIVE_ICON_MAP[campaign.objective] ?? Megaphone;
  const stats = campaign.stats ?? {};
  const isSent = campaign.status === "completed" || !!campaign.sent_at;
  const sentAt = campaign.sent_at
    ? new Date(campaign.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : null;

  const segmentLabel = (() => {
    const { segment_type, segment_rules } = campaign;
    if (!segment_type || segment_type === "tous") return "Toutes les clientes";
    if (segment_type === "specific") {
      const names = (segment_rules as any)?.customer_names as string[] | undefined;
      if (names?.length) {
        const shown = names.slice(0, 4).join(", ");
        return names.length > 4 ? `${shown} +${names.length - 4}` : shown;
      }
      const ids = (segment_rules as any)?.customer_ids as string[] | undefined;
      return ids?.length ? `${ids.length} cliente${ids.length > 1 ? "s" : ""}` : "Clientes spécifiques";
    }
    if (segment_type === "custom" && segment_rules?.conditions?.length) {
      return segment_rules.conditions.map((c, i) => {
        const label = c.label ?? c.value;
        const op = segment_rules.operators?.[i - 1] ?? segment_rules.operator;
        return i === 0 ? label : `${op === "or" ? " OU " : " ET "}${label}`;
      }).join("");
    }
    return segment_type;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-[32px] overflow-hidden"
        style={{ background: "#FFFFFF" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full" style={{ background: "#E5E5EA" }} />
        </div>

        <div className="px-6 pt-2 pb-8 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
                <ObjectiveIcon className="h-4 w-4" style={{ color: "#5865F2" }} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-base truncate" style={{ color: "#1C1C1E" }}>{campaign.name}</p>
                {sentAt && (
                  <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Envoyée le {sentAt}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: s.bg, color: s.color }}>
                {s.label}
              </span>
              <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {(() => {
              const sent = stats.sent ?? 0;
              const opened = stats.opened ?? 0;
              const clicked = stats.clicked ?? 0;
              const openRate = isSent && sent > 0 ? `${Math.round(opened / sent * 100)} %` : null;
              const clickRate = isSent && sent > 0 ? `${Math.round(clicked / sent * 100)} %` : null;
              return [
                { label: "Envoyés",       display: isSent ? sent.toLocaleString("fr-FR") : "—",    sub: null,       icon: <Send className="h-4 w-4" /> },
                { label: "Ouverts",       display: isSent ? opened.toLocaleString("fr-FR") : "—",  sub: openRate,   icon: <BarChart2 className="h-4 w-4" /> },
                { label: "Cliqués",       display: isSent ? clicked.toLocaleString("fr-FR") : "—", sub: clickRate,  icon: <BarChart2 className="h-4 w-4" /> },
              ].map(({ label, display, sub, icon: ic }) => (
                <div key={label} className="rounded-2xl p-3 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                  <div className="flex justify-center mb-1" style={{ color: "#AEAEB2" }}>{ic}</div>
                  <p className="text-xl font-black tabular-nums" style={{ color: "#1C1C1E" }}>{display}</p>
                  {sub && <p className="text-[10px] font-semibold mt-0.5" style={{ color: "#5865F2" }}>{sub}</p>}
                  <p className="text-[11px]" style={{ color: "#8E8E93" }}>{label}</p>
                </div>
              ));
            })()}
          </div>

          {/* Audience + canal */}
          <div className="rounded-2xl p-4 space-y-2.5" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0" style={{ color: "#8E8E93" }} />
              <p className="text-sm" style={{ color: "#1C1C1E" }}>{segmentLabel}</p>
            </div>
            {(campaign.channels ?? []).length > 0 && (
              <div className="flex items-center gap-2">
                <Send className="h-3.5 w-3.5 shrink-0" style={{ color: "#8E8E93" }} />
                <p className="text-sm capitalize" style={{ color: "#1C1C1E" }}>
                  {(campaign.channels ?? []).join(", ")}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <button
            onClick={onReuse}
            className="flex w-full items-center justify-center gap-2 rounded-full py-4 text-base font-bold transition-all active:scale-95"
            style={{ background: "#5865F2", color: "#FFFFFF" }}
          >
            <Copy className="h-4 w-4" /> Réutiliser comme modèle
          </button>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition-all active:scale-95"
              style={{ background: "#FFF1F0", color: "#FF3B30" }}
            >
              <Trash2 className="h-4 w-4" /> Supprimer de l&apos;historique
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-full py-3 text-sm font-semibold"
                style={{ background: "#F2F2F7", color: "#8E8E93" }}
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-full py-3 text-sm font-bold disabled:opacity-50"
                style={{ background: "#FF3B30", color: "#FFFFFF" }}
              >
                {deleting ? "Suppression…" : "Confirmer"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function CampagnesPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showQuick, setShowQuick] = useState(false);
  const [editingAuto, setEditingAuto] = useState<TemplateConfig | null>(null);
  const [detailCampaign, setDetailCampaign] = useState<Campaign | null>(null);
  const [reuseData, setReuseData] = useState<import("./QuickCampaign").QuickCampaignInitialData | null>(null);
  const [visitTags, setVisitTags] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateConfig[]>(TEMPLATE_DEFINITIONS);
  const [shopName, setShopName] = useState("Ma Boutique");
  const [shopTiers, setShopTiers] = useState<LoyaltyTier[]>([]);
  const [customSegments, setCustomSegments] = useState<import("../segments/segment-definitions").CustomSegmentDef[]>([]);
  const [loyaltyMode, setLoyaltyMode] = useState<"visits" | "points">("visits");
  const [autoConfigs, setAutoConfigs] = useState<Record<string, boolean>>({});
  const [automationConfigFull, setAutomationConfigFull] = useState<Record<string, unknown>>({});
  const [campaignIntervalDays, setCampaignIntervalDays] = useState(21);

  const searchParams = useSearchParams();

  // Ouverture automatique depuis URL params
  useEffect(() => {
    const customerId = searchParams.get("customer");
    const segmentId  = searchParams.get("segment");
    const tagId      = searchParams.get("tag");

    if (customerId) {
      fetch(`/api/admin/customers?id=${encodeURIComponent(customerId)}`)
        .then(r => r.json())
        .then((data: { customers: import("./QuickCampaign").CustomerInfo[] }) => {
          const customer = data.customers?.[0];
          if (!customer) return;
          setReuseData({ specificCustomers: [customer] });
          setShowQuick(true);
        })
        .catch(() => null);
    } else if (segmentId) {
      // Pré-sélectionner un segment built-in ou custom
      // On attend que customSegments soit chargé via l'autre useEffect
      const load = () => {
        // built-in ?
        const { SEGMENT_DEFS } = require("../segments/segment-definitions");
        const builtin = SEGMENT_DEFS.find((s: { id: string; label: string; icon: string }) => s.id === segmentId);
        if (builtin) {
          setReuseData({ segmentConditions: [{ type: "rfm", value: builtin.id, label: builtin.label, icon: builtin.icon }], segmentOperators: [] });
          setShowQuick(true);
          return;
        }
        // custom (on retrouve via customSegments state, mais il peut ne pas encore être chargé)
        fetch("/api/admin/segments")
          .then(r => r.json())
          .then((d: { segments: import("../segments/segment-definitions").CustomSegmentDef[] }) => {
            const custom = d.segments?.find(s => s.id === segmentId);
            if (custom) {
              setReuseData({ segmentConditions: [{ type: "rfm", value: `custom_segment:${custom.id}`, label: custom.label, icon: custom.icon }], segmentOperators: [] });
              setShowQuick(true);
            }
          })
          .catch(() => null);
      };
      load();
    } else if (tagId) {
      setReuseData({ segmentConditions: [{ type: "tag", value: tagId, label: tagId, icon: "" }], segmentOperators: [] });
      setShowQuick(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchCampaigns = () => {
    fetch("/api/admin/campaigns")
      .then(r => r.json())
      .then(data => { setCampaigns(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };


  useEffect(() => {
    fetchCampaigns();

    // Load loyalty mode
    fetch("/api/admin/loyalty/mode")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.loyaltyMode) setLoyaltyMode(data.loyaltyMode); })
      .catch(() => null);

    // Load template configs + automation configs together so automation_configs always wins for active + specific fields
    Promise.all([
      fetch("/api/admin/template-configs").then(r => r.ok ? r.json() : null).catch(() => null),
      fetch("/api/admin/automations").then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([tcData, autoData]) => {
      // 1. Apply template_configs (design fields)
      if (tcData) {
        if (tcData.shopName) setShopName(tcData.shopName);
        if (tcData.campaignIntervalDays) setCampaignIntervalDays(tcData.campaignIntervalDays);
        if (Array.isArray(tcData.visitTags) && tcData.visitTags.length > 0) setVisitTags(tcData.visitTags);
        const remote = tcData.templateConfigs as Record<string, Partial<TemplateConfig>>;
        const primary = tcData.primaryColor as string | null;
        const logoUrl  = tcData.logoUrl as string | null;
        setTemplates(prev => prev.map(t => {
          const saved = { ...(remote?.[t.id] ?? {}) };
          if (!saved.primaryColor && primary) saved.primaryColor = primary;
          if (!saved.logoUrl && logoUrl) saved.logoUrl = logoUrl;
          return { ...t, ...saved };
        }));
      }

      // 2. Apply automation_configs (overrides active + automation-specific fields)
      if (autoData?.config) {
        const c = autoData.config as Record<string, unknown>;
        setAutomationConfigFull(c);
        setAutoConfigs({
          birthday:          !!c.birthday_enabled,
          reengagement:      !!c.reengagement_enabled,
          "reward-unlocked": !!c.reward_unlocked_enabled,
          "offer-expiring":  !!c.offer_expiring_enabled,
          "points-expiring": !!c.points_expiring_enabled,
          "tier-almost":     !!c.tier_almost_enabled,
        });
        setTemplates(prev => prev.map(t => {
          switch (t.id) {
            case "birthday":
              return { ...t, active: !!c.birthday_enabled };
            case "reengagement":
              return { ...t, active: !!c.reengagement_enabled,
                ...(c.reengagement_days != null ? { inactivityDays: Number(c.reengagement_days) } : {}) };
            case "offer-expiring":
              return { ...t, active: !!c.offer_expiring_enabled,
                ...(c.offer_expiring_reminder_days != null ? { reminderDaysBefore: Number(c.offer_expiring_reminder_days) } : {}),
                ...(c.offer_expiring_second_reminder != null ? { secondReminder: Number(c.offer_expiring_second_reminder) } : {}) };
            case "points-expiring":
              return { ...t, active: !!c.points_expiring_enabled,
                ...(c.points_expiring_warning_days != null ? { expiryWarningDays: Number(c.points_expiring_warning_days) } : {}) };
            case "tier-almost":
              return { ...t, active: !!c.tier_almost_enabled,
                ...(c.tier_almost_threshold != null ? { pointsThreshold: Number(c.tier_almost_threshold) } : {}),
                ...(c.tier_almost_subject ? { subject: c.tier_almost_subject as string } : {}),
                ...(c.tier_almost_message ? { message: c.tier_almost_message as string } : {}) };
            default:
              return t;
          }
        }));
      }
    }).catch(() => {
      // Fallback to localStorage if both APIs fail
      const saved = localStorage.getItem("template-configs");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as Record<string, Partial<TemplateConfig>>;
          setTemplates(prev => prev.map(t => ({ ...t, ...parsed[t.id] })));
        } catch { /* ignore */ }
      }
    });

    // visitTags loaded from template-configs API above; keep a fallback
    setVisitTags(prev => prev.length > 0 ? prev : ["Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Veste / Manteau", "Lingerie"]);

    // Load shop loyalty rewards (paliers)
    fetch("/api/admin/loyalty/rewards")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.rewards) setShopTiers(data.rewards); })
      .catch(() => null);

    fetch("/api/admin/segments")
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.segments) setCustomSegments(data.segments); })
      .catch(() => null);
  }, []);

  const handleSaveTemplate = async (updated: TemplateConfig) => {
    // Persist to localStorage immediately (optimistic)
    const localSaved = JSON.parse(localStorage.getItem("template-configs") ?? "{}");
    localSaved[updated.id] = {
      subject: updated.subject, message: updated.message,
      shortMessage: updated.shortMessage, offerValue: updated.offerValue,
      offerValidityDays: updated.offerValidityDays, delayHours: updated.delayHours,
      ctaLabel: updated.ctaLabel, active: updated.active,
      primaryColor: updated.primaryColor, logoUrl: updated.logoUrl,
      headerEnabled: updated.headerEnabled, headerTitle: updated.headerTitle,
      bodyEnabled: updated.bodyEnabled, ctaEnabled: updated.ctaEnabled,
      ctaUrl: updated.ctaUrl, ctaBorderRadius: updated.ctaBorderRadius,
      tiersEnabled: updated.tiersEnabled,
      stripUrl: updated.stripUrl, bannerUrl: updated.bannerUrl,
      mailyJson: updated.mailyJson ?? null,
    };
    localStorage.setItem("template-configs", JSON.stringify(localSaved));
    setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));

    // Persist design config to template_configs
    await fetch("/api/admin/template-configs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId: updated.id,
        config: localSaved[updated.id],
        primaryColor: updated.primaryColor,
        logoUrl: updated.logoUrl,
      }),
    });

    // Persist automation params to automation_configs
    const u = updated as unknown as Record<string, unknown>;
    const base = { ...automationConfigFull }; // preserve all existing automation fields
    let automationPatch: Record<string, unknown> | null = null;

    if (updated.id === "birthday") {
      automationPatch = { ...base, birthday_enabled: updated.active ? 1 : 0 };
    } else if (updated.id === "reengagement") {
      automationPatch = { ...base, reengagement_enabled: updated.active ? 1 : 0,
        reengagement_days: Number(u.inactivityDays) || 60 };
    } else if (updated.id === "offer-expiring") {
      automationPatch = { ...base, offer_expiring_enabled: updated.active ? 1 : 0,
        offer_expiring_reminder_days: Number(u.reminderDaysBefore) || 7,
        offer_expiring_second_reminder: Number(u.secondReminder) || 2 };
    } else if (updated.id === "points-expiring") {
      automationPatch = { ...base, points_expiring_enabled: updated.active ? 1 : 0,
        points_expiring_warning_days: Number(u.expiryWarningDays) || 30 };
    } else if (updated.id === "tier-almost") {
      automationPatch = { ...base, tier_almost_enabled: updated.active ? 1 : 0,
        tier_almost_threshold: Number(u.pointsThreshold) || 20,
        tier_almost_subject: updated.subject ?? base.tier_almost_subject,
        tier_almost_message: updated.message ?? base.tier_almost_message };
    }

    if (automationPatch) {
      const result = await fetch("/api/admin/automations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(automationPatch),
      });
      if (result.ok) {
        const saved = await result.json() as Record<string, unknown>;
        setAutomationConfigFull(saved);
        setAutoConfigs(prev => ({ ...prev, [updated.id]: !!updated.active }));
      }
    }
  };

  const ponctuelle = campaigns.filter(c => c.type !== "automatique");

  // Dernier envoi manuel (campagnes complétées ou envoyées)
  const lastBroadcastAt = ponctuelle
    .filter(c => c.status === "completed" || !!c.sent_at)
    .sort((a, b) => new Date(b.sent_at ?? b.created_at).getTime() - new Date(a.sent_at ?? a.created_at).getTime())
    [0]?.sent_at ?? null;
  const filteredPonctuelle = search.trim()
    ? ponctuelle.filter(c => {
        const q = search.toLowerCase();
        return c.name.toLowerCase().includes(q) || (c.offer?.email?.subject ?? "").toLowerCase().includes(q);
      })
    : ponctuelle;

  // Group by month
  const byMonth = (() => {
    const map = new Map<string, Campaign[]>();
    for (const c of filteredPonctuelle) {
      const d = new Date(c.sent_at ?? c.created_at);
      const key = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return map;
  })();

  // Filtrer les templates selon le mode fidélité de la boutique
  const autoTemplates = templates.filter(t =>
    t.category === "email" &&
    (!t.loyaltyOnly || t.loyaltyOnly === loyaltyMode)
  );

  return (
    <div className="max-w-2xl mx-auto py-8 px-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Campagnes</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Messages automatiques et ponctuels.
        </p>
      </div>

      {/* Nouveau message CTA */}
      <button
        onClick={() => setShowQuick(true)}
        className="w-full flex items-center justify-center gap-3 rounded-2xl py-4 text-base font-bold transition-all active:scale-[0.98] shadow-sm"
        style={{ background: "linear-gradient(135deg, #5865F2 0%, #7C3AED 100%)", color: "#FFFFFF" }}
      >
        <Send className="h-5 w-5" /> Nouveau message
      </button>

      {/* Planning calendrier */}
      <CampaignCalendar />

      {loading && (
        <div className="flex h-40 items-center justify-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: "#E5E5EA", borderTopColor: T.accent }} />
        </div>
      )}

      {/* Historique des campagnes (ponctuelles) */}
      {!loading && (
        <div className="space-y-4">
          {/* Barre de recherche */}
          {ponctuelle.length > 0 && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: "#AEAEB2" }} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher une campagne…"
                className="w-full rounded-2xl py-2.5 pl-9 pr-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-[#5865F2]/30"
                style={{ background: "#FFFFFF", border: "1px solid #E5E5EA", color: "#1C1C1E" }}
              />
            </div>
          )}

          {ponctuelle.length === 0 ? (
            <div className="rounded-2xl py-10 text-center" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <p className="text-sm font-medium" style={{ color: T.textTer }}>Aucun message envoyé pour le moment.</p>
              <p className="text-xs mt-1" style={{ color: "#AEAEB2" }}>Utilisez le bouton ci-dessus pour contacter vos clientes.</p>
            </div>
          ) : filteredPonctuelle.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: T.textTer }}>Aucun résultat pour « {search} »</p>
          ) : (
            <div className="space-y-6">
              {Array.from(byMonth.entries()).map(([month, group]) => (
                <div key={month}>
                  {/* En-tête de mois */}
                  <div className="flex items-center gap-3 mb-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider capitalize" style={{ color: T.textTer }}>{month}</p>
                    <span className="text-[11px] font-semibold rounded-full px-2 py-0.5" style={{ background: "#F2F2F7", color: "#AEAEB2" }}>
                      {group.length}
                    </span>
                  </div>

                  {/* Carte du groupe */}
                  <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                    {group.map((c, idx) => {
                      const CIcon = OBJECTIVE_ICON_MAP[c.objective] ?? Megaphone;
                      const stats = c.stats ?? {};
                      const sent = stats.sent ?? 0;
                      const opened = stats.opened ?? 0;
                      const isSent = c.status === "completed" || !!c.sent_at;
                      const openRate = isSent && sent > 0 ? Math.round(opened / sent * 100) : null;
                      const dateStr = new Date(c.sent_at ?? c.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
                      const emailSubject = c.offer?.email?.subject ?? null;

                      const { segment_type, segment_rules } = c;
                      const segLabel = (() => {
                        if (!segment_type || segment_type === "tous") return "Toutes";
                        if (segment_type === "specific") {
                          const names = (segment_rules as any)?.customer_names as string[] | undefined;
                          if (names?.length) return names.slice(0, 2).join(", ") + (names.length > 2 ? ` +${names.length - 2}` : "");
                          const ids = (segment_rules as any)?.customer_ids as string[] | undefined;
                          return ids?.length ? `${ids.length} cliente${ids.length > 1 ? "s" : ""}` : "Spécifique";
                        }
                        if (segment_type === "custom" && (segment_rules as any)?.conditions?.length) {
                          return (segment_rules as any).conditions.map((cond: { label?: string; value: string }, i: number) => {
                            const label = cond.label ?? cond.value;
                            const op = (segment_rules as any).operators?.[i - 1] ?? (segment_rules as any).operator;
                            return i === 0 ? label : `${op === "or" ? " OU " : " ET "}${label}`;
                          }).join("");
                        }
                        return segment_type;
                      })();

                      // Open rate color
                      const openRateStyle = openRate === null ? null
                        : openRate >= 30 ? { bg: "#DCFCE7", color: "#15803D" }
                        : openRate >= 20 ? { bg: "#EEF0FF", color: "#5865F2" }
                        : openRate >= 10 ? { bg: "#FEF9C3", color: "#92610A" }
                        : { bg: "#F2F2F7", color: "#8E8E93" };

                      return (
                        <button
                          key={c.id}
                          onClick={() => setDetailCampaign(c)}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA] active:bg-[#F5F5F7]"
                          style={{ borderTop: idx > 0 ? "1px solid #F2F2F7" : undefined, background: "transparent" }}
                        >
                          {/* Icône objectif */}
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}>
                            <CIcon className="h-3.5 w-3.5" style={{ color: "#5865F2" }} />
                          </div>

                          {/* Nom + sujet + méta */}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold truncate leading-snug" style={{ color: "#1C1C1E" }}>{c.name}</p>
                            {emailSubject ? (
                              <p className="text-xs truncate mt-0.5" style={{ color: "#48484A" }}>
                                {emailSubject}
                              </p>
                            ) : null}
                            <p className="text-[11px] mt-0.5 truncate" style={{ color: "#AEAEB2" }}>
                              {dateStr} · {segLabel}
                            </p>
                          </div>

                          {/* Stats */}
                          <div className="flex items-center gap-2 shrink-0">
                            {isSent && sent > 0 && (
                              <span className="text-xs font-semibold tabular-nums" style={{ color: "#8E8E93" }}>
                                ✉ {sent.toLocaleString("fr-FR")}
                              </span>
                            )}
                            {openRateStyle && (
                              <span className="rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums" style={{ background: openRateStyle.bg, color: openRateStyle.color }}>
                                {openRate} %
                              </span>
                            )}
                            <ChevronRight className="h-3.5 w-3.5" style={{ color: "#C7C7CC" }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scénarios automatiques */}
      {!loading && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: T.textTer }}>Scénarios automatiques</p>
          <div className="space-y-2">
            {autoTemplates.map(t => {
              const isActive = t.id in autoConfigs ? autoConfigs[t.id] : t.active;
              return (
                <button
                  key={t.id}
                  onClick={() => setEditingAuto(t)}
                  className="w-full flex items-center justify-between rounded-2xl px-5 py-3.5 text-left transition-all hover:shadow-sm"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {(() => { const TIcon = TEMPLATE_ICON_MAP[t.icon] ?? Megaphone; return <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "#EEF0FF" }}><TIcon className="h-4 w-4" style={{ color: "#5865F2" }} /></div>; })()}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold" style={{ color: T.text }}>{t.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{t.trigger}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={isActive
                        ? { background: "#E8F8EE", color: "#15803D" }
                        : { background: "#F2F2F7", color: "#8E8E93" }
                      }
                    >
                      {isActive ? "Actif" : "Inactif"}
                    </span>
                    <Settings className="h-3.5 w-3.5" style={{ color: "#C7C7CC" }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showQuick && (
        <QuickCampaign
          visitTags={visitTags}
          customSegments={customSegments}
          onClose={() => { setShowQuick(false); setReuseData(null); }}
          onCreated={fetchCampaigns}
          initialData={reuseData ?? undefined}
          lastBroadcastAt={lastBroadcastAt}
          campaignIntervalDays={campaignIntervalDays}
        />
      )}

      {detailCampaign && (
        <CampaignDetailPanel
          campaign={detailCampaign}
          onClose={() => setDetailCampaign(null)}
          onDeleted={() => { setDetailCampaign(null); fetchCampaigns(); }}
          onReuse={() => {
            const offer = detailCampaign.offer;
            const sr = detailCampaign.segment_rules;
            const initialData: import("./QuickCampaign").QuickCampaignInitialData = {
              campaignName: detailCampaign.name,
              mode: offer?.mode ?? "email",
              mailyJson: offer?.email?.maily_json ?? undefined,
              emailSubject: offer?.email?.subject ?? "",
              pushTitle: offer?.pushTitle ?? "",
              pushBody: offer?.pushBody ?? "",
              segmentConditions: sr?.conditions?.map(c => ({
                type: c.type,
                value: c.value,
                label: c.label ?? c.value,
                icon: c.icon ?? "",
              })) ?? [],
              segmentOperators: sr?.operators ?? [],
              channels: detailCampaign.channels ?? ["email"],
            };
            setReuseData(initialData);
            setDetailCampaign(null);
            setShowQuick(true);
          }}
        />
      )}

      {editingAuto && (
        <TemplateEditor
          template={editingAuto}
          shopName={shopName}
          shopTiers={shopTiers}
          loyaltyMode={loyaltyMode}
          onClose={() => setEditingAuto(null)}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}
