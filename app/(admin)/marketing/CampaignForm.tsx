"use client";

import React, { useState, useTransition, useMemo, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Users, Tag, AlertCircle, Search, CheckSquare, Square,
  MapPin, RefreshCcw, Package, Star, Calendar, Clock, Mail,
  ChevronDown, ChevronUp, Image, X, MessageSquare, Sparkles,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Channel = "email" | "sms";
const SMS_PRICE = 0.079;

export interface ReuseData {
  title: string;
  message: string;
  channel: Channel;
}

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
}

interface RecipientPreview {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
}

interface Segment {
  id: string;
  label: string;
  description: string;
  count: number;
  type: "sleeping" | "almost_reward";
}

export interface CampaignFormProps {
  shopId: string;
  shopName?: string;
  availableTags: string[];
  availableCities?: { city: string; count: number }[];
  totalAudience: number;
  segments?: Segment[];
  customers?: Customer[];
  defaultSegmentId?: string;
  defaultTag?: string | null;
  reuseData?: ReuseData | null;
  onReuseConsumed?: () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text };

const FLASH_TEMPLATES: {
  icon: React.ReactNode;
  label: string;
  title: string;
  message: string;
  channel: Channel;
}[] = [
  {
    icon: <RefreshCcw className="h-4 w-4" />,
    label: "Relance absence",
    title: "On pense à vous 💙",
    message: "Bonjour ! Cela fait un moment qu'on ne vous a pas vu(e)s. Votre compagnon nous manque — revenez nous voir quand vous voulez !",
    channel: "email",
  },
  {
    icon: <Package className="h-4 w-4" />,
    label: "Nouveau produit",
    title: "Un nouveau produit pour votre compagnon",
    message: "Bonjour ! Nous venons de recevoir un produit qui devrait parfaitement convenir à votre animal. Passez nous voir en boutique !",
    channel: "email",
  },
  {
    icon: <MessageSquare className="h-4 w-4" />,
    label: "Rappel SMS",
    title: "C'est bientôt l'heure 🐾",
    message: "Bonjour ! Le toilettage de votre compagnon approche. Appelez-nous pour réserver votre créneau.",
    channel: "sms",
  },
  {
    icon: <Star className="h-4 w-4" />,
    label: "Offre fidélité",
    title: "Un geste pour votre fidélité",
    message: "Bonjour ! Pour vous remercier de votre confiance, nous avons une surprise pour vous à votre prochaine séance. À bientôt !",
    channel: "email",
  },
  {
    icon: <Sparkles className="h-4 w-4" />,
    label: "Anniversaire",
    title: "🎂 Joyeux anniversaire à votre compagnon !",
    message: "Bonjour ! Toute l'équipe pense à votre adorable compagnon en ce jour spécial. Un petit cadeau vous attend lors de votre prochaine visite.",
    channel: "email",
  },
];

// ─── HTML escaping ─────────────────────────────────────────────────────────

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── Email preview HTML ────────────────────────────────────────────────────

function buildEmailPreviewHtml(shopName: string, title: string, message: string, imageUrl?: string | null): string {
  const sName = esc(shopName || "Votre boutique");
  const t = esc(title || "Titre de votre message");
  const m = esc(message || "Le contenu de votre message apparaîtra ici.").replace(/\n/g, "<br>");
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F2F2F7;margin:0;padding:24px 16px}
.wrap{max-width:520px;margin:0 auto}
.card{background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.header{background:#5865F2;padding:24px 32px 20px}
.shop-name{color:#fff;font-size:18px;font-weight:800;margin:0;letter-spacing:-.02em}
.body{padding:28px 32px}
.greeting{font-size:15px;color:#8E8E93;margin:0 0 20px}
.title{font-size:20px;font-weight:800;color:#1C1C1E;margin:0 0 12px;letter-spacing:-.02em;line-height:1.3}
.message{font-size:15px;line-height:26px;color:#48484A;margin:0;white-space:pre-wrap}
.divider{height:1px;background:#F2F2F7;margin:28px 0}
.footer{padding:0 32px 24px;font-size:11px;color:#AEAEB2;line-height:1.7}
.campaign-img{width:100%;display:block;border-bottom:1px solid #F2F2F7}
a{color:#5865F2;text-decoration:none}
</style></head>
<body><div class="wrap"><div class="card">
<div class="header">
  <p class="shop-name">${sName}</p>
</div>
${imageUrl ? `<img src="${imageUrl}" alt="" class="campaign-img" style="max-height:220px;object-fit:cover;">` : ""}
<div class="body">
  <p class="greeting">Bonjour Marie,</p>
  <p class="title">${t}</p>
  <p class="message">${m}</p>
  <div class="divider"></div>
</div>
<div class="footer">
  Vous recevez cet email car vous êtes client(e) de <strong>${sName}</strong>.<br>
  <a href="#">Se désinscrire</a>
</div>
</div></div></body></html>`;
}

// ─── Email preview ─────────────────────────────────────────────────────────

function EmailPreview({ shopName, title, message, imageUrl }: { shopName?: string; title: string; message: string; imageUrl?: string | null }) {
  const html = buildEmailPreviewHtml(shopName ?? "Votre boutique", title, message, imageUrl);
  return (
    <iframe
      srcDoc={html}
      className="w-full rounded-2xl"
      style={{ height: 420, border: "1px solid #E5E5EA", background: "#fafaf8" }}
      title="Aperçu email"
      sandbox="allow-same-origin"
    />
  );
}

// ─── SMS preview ───────────────────────────────────────────────────────────

function SmsPreview({ shopName, message }: { shopName?: string; message: string }) {
  return (
    <div className="rounded-2xl p-4 space-y-3" style={{ background: "#1C1C1E" }}>
      <div className="flex items-center gap-2">
        <div
          className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
          style={{ background: T.accent }}
        >
          {(shopName ?? "B")[0].toUpperCase()}
        </div>
        <div>
          <p className="text-xs font-semibold text-white">{shopName ?? "Votre boutique"}</p>
          <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.4)" }}>SMS · maintenant</p>
        </div>
      </div>
      <div className="rounded-2xl rounded-tl-sm px-4 py-3" style={{ background: "#2C2C2E" }}>
        <p className="text-sm leading-relaxed text-white" style={{ whiteSpace: "pre-wrap" }}>
          {message || "Votre message apparaîtra ici."}
        </p>
      </div>
    </div>
  );
}

// ─── Customer picker ──────────────────────────────────────────────────────

function CustomerPicker({
  customers,
  selected,
  onChange,
}: {
  customers: Customer[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.email.toLowerCase().includes(q) ||
        (c.first_name ?? "").toLowerCase().includes(q) ||
        (c.last_name ?? "").toLowerCase().includes(q)
    );
  }, [customers, search]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };

  const selectAll = () => onChange(new Set(filtered.map((c) => c.id)));
  const clearAll = () => {
    const next = new Set(selected);
    filtered.forEach((c) => next.delete(c.id));
    onChange(next);
  };

  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => selected.has(c.id));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: T.textQ }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            className="w-full rounded-xl py-2 pl-8 pr-3 text-xs outline-none placeholder:text-[#AEAEB2]"
            style={inputStyle}
          />
        </div>
        <button
          onClick={allFilteredSelected ? clearAll : selectAll}
          className="shrink-0 rounded-xl px-2.5 py-2 text-[11px] transition-colors"
          style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }}
        >
          {allFilteredSelected ? "Tout décocher" : "Tout cocher"}
        </button>
      </div>

      <div
        className="overflow-y-auto rounded-xl"
        style={{ maxHeight: 240, background: "#FAFAFA", border: "1px solid #E5E5EA" }}
      >
        {filtered.length === 0 && (
          <p className="px-4 py-6 text-center text-xs" style={{ color: T.textQ }}>Aucun résultat</p>
        )}
        {filtered.map((c, idx) => {
          const isChecked = selected.has(c.id);
          const name = [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;
          return (
            <button
              key={c.id}
              onClick={() => toggle(c.id)}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-[#F2F2F7]"
              style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
            >
              <div className="shrink-0" style={{ color: isChecked ? T.accent : T.textQ }}>
                {isChecked ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
              </div>
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                style={isChecked ? { background: T.accentLight, color: T.accent } : { background: "#F2F2F7", color: T.textQ }}
              >
                {(c.first_name?.[0] ?? c.email[0]).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium" style={{ color: isChecked ? T.text : T.textSec }}>{name}</p>
                <p className="truncate text-[10px]" style={{ color: T.textQ }}>{c.email}</p>
              </div>
              <span className="shrink-0 text-[10px] tabular-nums" style={{ color: T.textQ }}>{c.visit_count}v</span>
            </button>
          );
        })}
      </div>

      <p className="text-[10px]" style={{ color: T.textQ }}>
        {selected.size} sélectionné(e){selected.size !== 1 ? "s" : ""} sur {customers.length}
      </p>
    </div>
  );
}

// ─── Recipients list ──────────────────────────────────────────────────────

function RecipientsList({ recipients, totalCount }: { recipients: RecipientPreview[]; totalCount: number }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? recipients : recipients.slice(0, 5);

  if (recipients.length === 0) {
    return <p className="text-xs" style={{ color: T.textQ }}>Aucun destinataire trouvé.</p>;
  }

  return (
    <div className="space-y-1">
      {shown.map((r) => {
        const name = [r.first_name, r.last_name].filter(Boolean).join(" ") || r.email;
        return (
          <div key={r.id} className="flex items-center gap-2 rounded-xl px-2.5 py-1.5" style={{ background: "#F2F2F7" }}>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold" style={{ background: T.accentLight, color: T.accent }}>
              {(r.first_name?.[0] ?? r.email[0]).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium" style={{ color: T.text }}>{name}</p>
              <p className="truncate text-[10px]" style={{ color: T.textQ }}>{r.email}</p>
            </div>
          </div>
        );
      })}
      {recipients.length > 5 && (
        <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1 text-[11px] pt-0.5" style={{ color: T.accent }}>
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {expanded ? "Réduire" : `Voir les ${totalCount > recipients.length ? `${totalCount} destinataires (${recipients.length} affichés)` : `${recipients.length} autres`}`}
        </button>
      )}
      {totalCount > recipients.length && (
        <p className="text-[10px]" style={{ color: T.textQ }}>+ {totalCount - recipients.length} autres non affichés</p>
      )}
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────

export function CampaignForm({
  shopId,
  shopName,
  availableTags,
  availableCities = [],
  totalAudience,
  segments = [],
  customers = [],
  defaultSegmentId,
  defaultTag,
  reuseData,
  onReuseConsumed,
}: CampaignFormProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>(() => defaultTag ? [defaultTag] : []);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [filterParent, setFilterParent] = useState<string | null>(null);
  const [filterChild, setFilterChild] = useState<string | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(
    () => segments.find((s) => s.id === defaultSegmentId) ?? null
  );
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<Channel>("email");
  const [audiencePreview, setAudiencePreview] = useState<number | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [recipients, setRecipients] = useState<RecipientPreview[] | null>(null);
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [showRecipients, setShowRecipients] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // ── Reuse data from history ──
  useEffect(() => {
    if (!reuseData) return;
    setTitle(reuseData.title);
    setMessage(reuseData.message);
    setChannel(reuseData.channel);
    setError(null);
    setSuccess(null);
    onReuseConsumed?.();
  }, [reuseData]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasIndividualSelection = selectedCustomerIds.size > 0;

  const toggleTag = (tag: string) => {
    if (hasIndividualSelection) return;
    setSelectedSegment(null);
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
    setAudiencePreview(null);
    setRecipients(null);
    setShowRecipients(false);
  };

  const selectSegment = (seg: Segment) => {
    if (hasIndividualSelection) return;
    if (selectedSegment?.id === seg.id) {
      setSelectedSegment(null);
      setAudiencePreview(null);
    } else {
      setSelectedSegment(seg);
      setSelectedTags([]);
      setAudiencePreview(seg.count);
    }
    setRecipients(null);
    setShowRecipients(false);
  };

  const handleCustomerChange = (next: Set<string>) => {
    setSelectedCustomerIds(next);
    if (next.size > 0) {
      setSelectedSegment(null);
      setSelectedTags([]);
      setSelectedCity(null);
      setAudiencePreview(null);
      setRecipients(null);
      setShowRecipients(false);
    }
  };

  const fetchAudience = useCallback(async (withRecipients: boolean) => {
    if (withRecipients) setLoadingRecipients(true);
    else setLoadingPreview(true);

    const res = await fetch("/api/marketing/audience-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId,
        targetTags: selectedTags.length > 0 ? selectedTags : undefined,
        targetCity: selectedCity ?? undefined,
        segmentType: selectedSegment?.type ?? undefined,
        includeCustomers: withRecipients,
      }),
    });
    const data = await res.json();

    setAudiencePreview(data.count ?? 0);
    if (withRecipients) {
      setRecipients(data.customers ?? []);
      setShowRecipients(true);
      setLoadingRecipients(false);
    } else {
      setLoadingPreview(false);
    }
  }, [shopId, selectedTags, selectedCity, selectedSegment]);

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const { url, error: uploadError } = await res.json();
      if (uploadError) { setError(uploadError); return; }
      setImageUrl(url);
    } catch {
      setError("Erreur lors de l'upload de l'image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const buildCampaignBody = () => ({
    shopId, title, message,
    targetTags: !hasIndividualSelection && selectedTags.length > 0 ? selectedTags : null,
    targetCustomerIds: hasIndividualSelection ? [...selectedCustomerIds] : null,
    targetCity: !hasIndividualSelection ? (selectedCity ?? null) : null,
    channel,
    segmentType: !hasIndividualSelection ? (selectedSegment?.type ?? null) : null,
    imageUrl: imageUrl ?? null,
    scheduledAt: isScheduled && scheduledAt ? new Date(scheduledAt).toISOString() : null,
  });

  const resetForm = () => {
    setTitle(""); setMessage(""); setSelectedTags([]);
    setSelectedCity(null); setSelectedSegment(null);
    setSelectedCustomerIds(new Set()); setAudiencePreview(null);
    setRecipients(null); setShowRecipients(false);
    setImageUrl(null); setIsScheduled(false); setScheduledAt("");
  };

  const handleSaveDraft = () => {
    if (!title || !message) { setError("Titre et message sont requis."); return; }
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCampaignBody()),
      });
      const { error: createError } = await res.json();
      if (createError) { setError(createError); return; }
      setSuccess("Brouillon sauvegardé.");
      resetForm();
      router.refresh();
    });
  };

  const handleSend = () => {
    if (!title || !message) { setError("Titre et message sont requis."); return; }
    if (isScheduled && !scheduledAt) { setError("Choisissez une date d'envoi."); return; }
    setError(null);
    startTransition(async () => {
      const createRes = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCampaignBody()),
      });
      const { campaignId, error: createError } = await createRes.json();
      if (createError) { setError(createError); return; }

      if (isScheduled) {
        setSuccess(`Campagne planifiée pour le ${new Date(scheduledAt).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} ✓`);
        resetForm();
        router.refresh();
        return;
      }

      const sendRes = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const { sentCount, error: sendError } = await sendRes.json();
      if (sendError) { setError(sendError); return; }
      setSuccess(`${channel === "sms" ? "SMS envoyé" : "Email envoyé"} à ${sentCount} client${sentCount > 1 ? "s" : ""} ✓`);
      resetForm();
      router.refresh();
    });
  };

  // ── Tag tree ──
  const tagTree = useMemo(() => {
    const map = new Map<string, Map<string, string[]>>();
    for (const tag of availableTags) {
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
  }, [availableTags]);

  const visibleTags = useMemo(() => {
    if (!filterParent) return availableTags;
    const node = tagTree.find((n) => n.parent === filterParent);
    if (!node) return [];
    if (!filterChild) return availableTags.filter((t) => t === filterParent || t.startsWith(filterParent + " > "));
    const prefix = `${filterParent} > ${filterChild}`;
    return availableTags.filter((t) => t === prefix || t.startsWith(prefix + " > "));
  }, [availableTags, tagTree, filterParent, filterChild]);

  const activeChildren = useMemo(() => {
    if (!filterParent) return [];
    return tagTree.find((n) => n.parent === filterParent)?.children ?? [];
  }, [tagTree, filterParent]);

  const leafName = (tag: string) => tag.split(/\s*>\s*/).at(-1)!;

  const estimatedAudience = hasIndividualSelection
    ? selectedCustomerIds.size
    : audiencePreview ?? (selectedTags.length === 0 && !selectedSegment && !selectedCity ? totalAudience : null);

  const individualRecipients: RecipientPreview[] = hasIndividualSelection
    ? customers.filter((c) => selectedCustomerIds.has(c.id))
    : [];

  const smsCost = channel === "sms" && estimatedAudience != null && estimatedAudience > 0
    ? (estimatedAudience * SMS_PRICE).toFixed(2)
    : null;

  const chipActive = { background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent };
  const chipInactive = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer };

  return (
    <div className="bento-card p-5 space-y-5">
      <AnimatePresence mode="wait">
      {success ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ type: "spring", damping: 30, stiffness: 200 }}
          className="rounded-2xl p-4 text-center"
          style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}
        >
          <p className="text-sm font-semibold" style={{ color: "#15803D" }}>{success}</p>
          <button
            onClick={() => setSuccess(null)}
            className="mt-2 text-xs underline underline-offset-2"
            style={{ color: "#34C759" }}
          >
            Nouveau message
          </button>
        </motion.div>
      ) : (
        <motion.div
          key="form"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", damping: 30, stiffness: 200 }}
          style={{ display: "flex", gap: 32, alignItems: "flex-start" }}
        >
          {/* ── Left: form fields ── */}
          <div className="space-y-6" style={{ flex: 1, minWidth: 0 }}>

            {/* Modèles */}
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Commencer avec un modèle
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {FLASH_TEMPLATES.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => { setTitle(t.title); setMessage(t.message); setChannel(t.channel); }}
                    className="flex shrink-0 flex-col items-start gap-1 rounded-xl px-3.5 py-3 text-left transition-all hover:bg-[#F2F2F7] active:scale-95"
                    style={{ background: "#FAFAFA", border: "1px solid #E5E5EA", minWidth: 120 }}
                  >
                    <span style={{ color: T.accent }}>{t.icon}</span>
                    <span className="text-[11px] font-medium" style={{ color: T.textSec }}>{t.label}</span>
                    <span className="text-[9px] rounded-full px-1.5 py-0.5" style={t.channel === "sms" ? { background: "#FFF3E0", color: "#FF9500" } : { background: T.accentLight, color: T.accent }}>
                      {t.channel === "sms" ? "SMS" : "Email"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Titre */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: T.textQ }}>
                Titre du message
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Un nouveau produit pour votre compagnon"
                className="w-full rounded-xl px-3 py-2.5 text-sm outline-none placeholder:text-[#AEAEB2]"
                style={inputStyle}
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: T.textQ }}>
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Bonjour ! Nous venons de recevoir un produit qui devrait parfaitement convenir à votre compagnon…"
                rows={4}
                className="w-full rounded-xl px-3 py-2.5 text-sm resize-none outline-none placeholder:text-[#AEAEB2]"
                style={inputStyle}
              />
              <p className="mt-1 text-right text-[10px]" style={{ color: T.textQ }}>{message.length} car.</p>
            </div>

            {/* Image (email seulement) */}
            {channel === "email" && (
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: T.textQ }}>
                  Image (optionnel)
                </label>
                {imageUrl ? (
                  <div className="relative rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
                    <img src={imageUrl} alt="" className="w-full object-cover" style={{ maxHeight: 180 }} />
                    <button
                      onClick={() => setImageUrl(null)}
                      className="absolute top-2 right-2 flex items-center justify-center rounded-full h-6 w-6"
                      style={{ background: "rgba(0,0,0,0.5)" }}
                    >
                      <X className="h-3.5 w-3.5 text-white" />
                    </button>
                  </div>
                ) : (
                  <label
                    className="flex items-center gap-2 w-full rounded-xl py-3 px-4 cursor-pointer transition-colors"
                    style={{ background: "#FAFAFA", border: "1.5px dashed #E5E5EA", color: uploadingImage ? T.textQ : T.textTer }}
                  >
                    <Image className="h-4 w-4 shrink-0" />
                    <span className="text-sm">{uploadingImage ? "Envoi en cours…" : "Ajouter une photo"}</span>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadingImage}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); }}
                    />
                  </label>
                )}
              </div>
            )}

            {/* ── Audience ── */}
            <div className="rounded-2xl p-4 space-y-4" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
              <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Destinataires
              </p>

              {/* Villes */}
              {availableCities.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-3 w-3" style={{ color: T.textQ }} />
                    <p className="text-[10px]" style={{ color: T.textTer }}>Par ville</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCities.map(({ city, count }) => (
                      <button
                        key={city}
                        onClick={() => {
                          if (hasIndividualSelection) return;
                          setSelectedCity((prev) => (prev === city ? null : city));
                          setAudiencePreview(null);
                          setRecipients(null);
                          setShowRecipients(false);
                        }}
                        disabled={hasIndividualSelection}
                        className="flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-30"
                        style={selectedCity === city ? chipActive : chipInactive}
                      >
                        {city}
                        <span style={{ opacity: 0.5 }}>({count})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {availableTags.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3 w-3" style={{ color: T.textQ }} />
                    <p className="text-[10px]" style={{ color: T.textTer }}>Par type d'achat</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => { setFilterParent(null); setFilterChild(null); }}
                      disabled={hasIndividualSelection}
                      className="rounded-xl px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-30"
                      style={!filterParent ? chipActive : chipInactive}
                    >
                      Toutes
                    </button>
                    {tagTree.map(({ parent }) => (
                      <button
                        key={parent}
                        onClick={() => { setFilterParent(parent); setFilterChild(null); }}
                        disabled={hasIndividualSelection}
                        className="rounded-xl px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-30"
                        style={filterParent === parent ? chipActive : chipInactive}
                      >
                        {parent}
                      </button>
                    ))}
                  </div>
                  {activeChildren.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-2">
                      <button
                        onClick={() => setFilterChild(null)}
                        disabled={hasIndividualSelection}
                        className="rounded-xl px-2 py-0.5 text-[11px] font-medium transition-all disabled:opacity-30"
                        style={!filterChild ? { background: "#F2F2F7", border: "1px solid #E5E5EA", color: T.textSec } : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textQ }}
                      >
                        Tout
                      </button>
                      {activeChildren.map(({ name }) => (
                        <button
                          key={name}
                          onClick={() => setFilterChild(name)}
                          disabled={hasIndividualSelection}
                          className="rounded-xl px-2 py-0.5 text-[11px] font-medium transition-all disabled:opacity-30"
                          style={filterChild === name ? { background: "#F2F2F7", border: "1px solid #E5E5EA", color: T.textSec } : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textQ }}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {visibleTags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        disabled={hasIndividualSelection}
                        className="rounded-xl px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-30"
                        style={selectedTags.includes(tag) ? chipActive : chipInactive}
                      >
                        {leafName(tag)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sélection individuelle */}
              {customers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-3 w-3" style={{ color: T.textQ }} />
                    <p className="text-[10px]" style={{ color: T.textTer }}>Choisir des clientes une par une</p>
                    {hasIndividualSelection && (
                      <span className="ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-semibold" style={{ background: T.accentLight, color: T.accent, border: "1px solid #C7CCFF" }}>
                        Mode individuel actif
                      </span>
                    )}
                  </div>
                  <CustomerPicker customers={customers} selected={selectedCustomerIds} onChange={handleCustomerChange} />
                </div>
              )}

              {/* Résumé audience */}
              <div className="space-y-2 pt-1">
                {estimatedAudience !== null && (
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5" style={{ color: T.textQ }} />
                    <span className="text-xs" style={{ color: T.textTer }}>
                      <strong style={{ color: T.text }}>{estimatedAudience}</strong>{" "}
                      cliente{estimatedAudience !== 1 ? "s" : ""} vont recevoir ce message
                    </span>
                  </div>
                )}
                {!hasIndividualSelection && (selectedTags.length > 0 || selectedCity || selectedSegment) && (
                  <div className="flex flex-wrap gap-2">
                    {audiencePreview === null && (
                      <button
                        onClick={() => fetchAudience(false)}
                        disabled={loadingPreview}
                        className="text-xs underline underline-offset-2 disabled:opacity-50"
                        style={{ color: T.accent }}
                      >
                        {loadingPreview ? "Calcul…" : "Calculer l'audience"}
                      </button>
                    )}
                    <button
                      onClick={() => showRecipients ? setShowRecipients(false) : fetchAudience(true)}
                      disabled={loadingRecipients}
                      className="text-xs underline underline-offset-2 disabled:opacity-50"
                      style={{ color: T.accent }}
                    >
                      {loadingRecipients ? "Chargement…" : showRecipients ? "Masquer les noms" : "Voir qui reçoit ce message"}
                    </button>
                  </div>
                )}
                {!hasIndividualSelection && showRecipients && recipients !== null && (
                  <RecipientsList recipients={recipients} totalCount={audiencePreview ?? recipients.length} />
                )}
                {hasIndividualSelection && selectedCustomerIds.size > 0 && (
                  <RecipientsList recipients={individualRecipients} totalCount={individualRecipients.length} />
                )}
              </div>
            </div>

            {/* Canal */}
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                Canal d'envoi
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setChannel("email")}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all"
                  style={channel === "email" ? chipActive : chipInactive}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </button>
                <button
                  onClick={() => setChannel("sms")}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all"
                  style={channel === "sms" ? { background: "#FFF3E0", border: "1px solid #FED7AA", color: "#C2410C" } : chipInactive}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  SMS
                  <span className="text-[9px] opacity-70">0,079 €/msg</span>
                </button>
              </div>
              {channel === "sms" && smsCost && (
                <p className="mt-1.5 text-xs" style={{ color: "#C2410C" }}>
                  Coût estimé : {estimatedAudience} × 0,079 € = <strong>{smsCost} €</strong>
                </p>
              )}
            </div>

            {/* Planifier */}
            <div className="rounded-2xl p-3 space-y-2.5" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: T.textQ }} />
                  <span className="text-xs font-semibold" style={{ color: T.textSec }}>Planifier l'envoi</span>
                </div>
                <button
                  onClick={() => setIsScheduled((v) => !v)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-all"
                  style={isScheduled ? { background: T.accentLight, color: T.accent } : { background: "#F2F2F7", color: T.textTer }}
                >
                  {isScheduled ? "Activé" : "Envoyer plus tard"}
                </button>
              </div>
              {isScheduled && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: T.textQ }} />
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    min={new Date().toISOString().slice(0, 16)}
                    className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                    style={inputStyle}
                  />
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl p-3" style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}>
                <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#DC2626" }} />
                <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>
              </div>
            )}

            {/* CTA */}
            <div className="flex gap-2">
              <button
                onClick={handleSaveDraft}
                disabled={isPending}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all disabled:opacity-50"
                style={{ background: "#F2F2F7", color: T.textSec }}
              >
                Sauvegarder
              </button>
              <button
                onClick={handleSend}
                disabled={isPending}
                className="flex-[2] flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-50 text-white"
                style={{ background: channel === "sms" ? "#EA580C" : T.accent }}
              >
                {isPending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : isScheduled ? (
                  <Calendar className="h-4 w-4" />
                ) : channel === "sms" ? (
                  <MessageSquare className="h-4 w-4" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isPending ? "Envoi…" : isScheduled ? "Planifier" : estimatedAudience != null
                  ? `${channel === "sms" ? "Envoyer le SMS" : "Envoyer l'email"} — ${estimatedAudience} clientes`
                  : channel === "sms" ? "Envoyer le SMS" : "Envoyer l'email"}
              </button>
            </div>
          </div>

          {/* ── Right: preview ── */}
          <div className="space-y-4" style={{ width: 360, flexShrink: 0, position: "sticky", top: 16 }}>
            {channel === "email" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5" style={{ color: T.textQ }} />
                  <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Aperçu email</p>
                </div>
                <EmailPreview shopName={shopName} title={title} message={message} imageUrl={imageUrl} />
                <div className="rounded-xl p-3 space-y-1.5" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
                  <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Ce qui est envoyé</p>
                  <ul className="space-y-1 text-xs" style={{ color: T.textTer }}>
                    <li>• Email au nom de votre boutique</li>
                    <li>• Uniquement aux clientes inscrites et non désabonnées</li>
                    <li>• Lien de désabonnement inclus automatiquement</li>
                  </ul>
                </div>
              </div>
            )}

            {channel === "sms" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5" style={{ color: T.textQ }} />
                  <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Aperçu SMS</p>
                </div>
                <SmsPreview shopName={shopName} message={message} />
                <div className="rounded-xl p-3 space-y-1.5" style={{ background: "#FFF7ED", border: "1px solid #FED7AA" }}>
                  <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#92400E" }}>Tarification SMS</p>
                  <ul className="space-y-1 text-xs" style={{ color: "#B45309" }}>
                    <li>• 0,079 € par SMS envoyé</li>
                    <li>• Uniquement aux clientes avec SMS opt-in</li>
                    <li>• Débit sur votre solde Récurrence</li>
                    {smsCost && estimatedAudience != null && (
                      <li className="font-semibold">• Estimation : {estimatedAudience} × 0,079 € = {smsCost} €</li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
