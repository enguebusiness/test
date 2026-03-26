"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Send, Users, Tag, AlertCircle, Smartphone, Search, CheckSquare, Square, MapPin, Zap, Package, Star, Coffee, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  visit_count: number;
}

interface Segment {
  id: string;
  label: string;
  description: string;
  count: number;
  type: "sleeping" | "almost_reward";
}

interface CampaignFormProps {
  shopId: string;
  availableTags: string[];
  availableCities?: { city: string; count: number }[];
  totalAudience: number;
  segments?: Segment[];
  customers?: Customer[];
}

type Channel = "email" | "push" | "both";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text };

// ─── Modèles flash ────────────────────────────────────────────────────────────

const FLASH_TEMPLATES: {
  icon: React.ReactNode;
  label: string;
  title: string;
  message: string;
  channel: Channel;
}[] = [
  {
    icon: <Zap className="h-4 w-4" />,
    label: "Journée flash",
    title: "Offre flash — aujourd'hui seulement",
    message: "Bonsoir ! Une offre surprise vous attend en boutique aujourd'hui. Profitez-en, c'est limité.",
    channel: "push",
  },
  {
    icon: <Package className="h-4 w-4" />,
    label: "Nouvel arrivage",
    title: "Nouvel arrivage — avant-première",
    message: "Notre dernier arrivage vient d'arriver. En tant que client(e) fidèle, vous avez accès en avant-première dès maintenant.",
    channel: "push",
  },
  {
    icon: <Star className="h-4 w-4" />,
    label: "Événement privé",
    title: "Vous êtes invité(e)",
    message: "Un événement privé réservé à nos meilleur(e)s client(e)s se tient bientôt. On serait ravi(e)s de vous y voir.",
    channel: "both",
  },
  {
    icon: <Coffee className="h-4 w-4" />,
    label: "Surprise du jour",
    title: "Une surprise vous attend",
    message: "Passez nous voir aujourd'hui — on a quelque chose de spécial pour vous.",
    channel: "push",
  },
  {
    icon: <Sparkles className="h-4 w-4" />,
    label: "Accès prioritaire",
    title: "Accès prioritaire — nouvelles pièces",
    message: "Avant l'ouverture au grand public, découvrez nos nouvelles pièces en exclusivité. Réservé à nos fidèles.",
    channel: "both",
  },
];

// ─── iPhone push preview ────────────────────────────────────────────────────

function IphonePreview({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex justify-center">
      <div className="relative w-[180px]">
        <div
          className="rounded-[22px] px-3 pt-8 pb-5"
          style={{
            background: "#111",
            border: "5px solid #2a2a2a",
            boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
          }}
        >
          <div className="absolute top-2 left-1/2 -translate-x-1/2 h-4 w-14 rounded-full" style={{ background: "#0a0a0a" }} />
          <div
            className="rounded-[14px] p-3 space-y-1"
            style={{ background: "rgba(255,255,255,0.1)", backdropFilter: "blur(8px)" }}
          >
            <div className="flex items-center gap-1.5">
              <div className="h-5 w-5 rounded-md flex items-center justify-center text-[7px] font-bold text-white" style={{ background: T.accent }}>
                R
              </div>
              <span className="text-[9px] font-medium text-white/60 flex-1">Récurrence</span>
              <span className="text-[8px] text-white/35">maintenant</span>
            </div>
            <p className="text-[11px] font-semibold text-white leading-tight">
              {title || "Titre de votre campagne"}
            </p>
            <p className="text-[9.5px] text-white/55 leading-tight">
              {message || "Le message de votre notification apparaît ici."}
            </p>
          </div>
          <div className="mx-auto mt-4 h-0.5 w-12 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Customer picker ────────────────────────────────────────────────────────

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
                style={
                  isChecked
                    ? { background: T.accentLight, color: T.accent }
                    : { background: "#F2F2F7", color: T.textQ }
                }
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

// ─── Form ────────────────────────────────────────────────────────────────────

export function CampaignForm({
  shopId,
  availableTags,
  availableCities = [],
  totalAudience,
  segments = [],
  customers = [],
}: CampaignFormProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [filterParent, setFilterParent] = useState<string | null>(null);
  const [filterChild, setFilterChild] = useState<string | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<Channel>("email");
  const [audiencePreview, setAudiencePreview] = useState<number | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const showPhonePreview = channel === "push" || channel === "both";
  const hasIndividualSelection = selectedCustomerIds.size > 0;

  const toggleTag = (tag: string) => {
    if (hasIndividualSelection) return;
    setSelectedSegment(null);
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setAudiencePreview(null);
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
  };

  const handleCustomerChange = (next: Set<string>) => {
    setSelectedCustomerIds(next);
    if (next.size > 0) {
      setSelectedSegment(null);
      setSelectedTags([]);
      setSelectedCity(null);
      setAudiencePreview(null);
    }
  };

  const handlePreview = async () => {
    setLoadingPreview(true);
    const res = await fetch("/api/marketing/audience-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId, targetTags: selectedTags, targetCity: selectedCity }),
    });
    const data = await res.json();
    setAudiencePreview(data.count ?? 0);
    setLoadingPreview(false);
  };

  const handleSend = () => {
    if (!title || !message) {
      setError("Titre et message sont requis.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const createRes = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId, title, message,
          targetTags: !hasIndividualSelection && selectedTags.length > 0 ? selectedTags : null,
          targetCustomerIds: hasIndividualSelection ? [...selectedCustomerIds] : null,
          targetCity: !hasIndividualSelection ? (selectedCity ?? null) : null,
          channel,
          segmentType: !hasIndividualSelection ? (selectedSegment?.type ?? null) : null,
        }),
      });
      const { campaignId, error: createError } = await createRes.json();
      if (createError) { setError(createError); return; }

      const sendRes = await fetch("/api/marketing/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });
      const { sentCount, error: sendError } = await sendRes.json();
      if (sendError) { setError(sendError); return; }

      setSuccess(`Campagne envoyée à ${sentCount} client${sentCount > 1 ? "s" : ""}.`);
      setTitle(""); setMessage(""); setSelectedTags([]);
      setSelectedCity(null); setSelectedSegment(null);
      setSelectedCustomerIds(new Set()); setAudiencePreview(null);
      router.refresh();
    });
  };

  // ─── Tag tree parsing ──────────────────────────────────────────────────────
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

  const leafName = (tag: string) => {
    const parts = tag.split(/\s*>\s*/);
    return parts[parts.length - 1];
  };

  const estimatedAudience = hasIndividualSelection
    ? selectedCustomerIds.size
    : audiencePreview ?? (selectedTags.length === 0 && !selectedSegment && !selectedCity ? totalAudience : null);

  const chipActive = { background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent };
  const chipInactive = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer };

  return (
    <div className="bento-card p-5 space-y-5">
      {success ? (
        <div className="rounded-2xl p-4 text-center" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0" }}>
          <p className="text-sm font-semibold" style={{ color: "#15803D" }}>{success}</p>
          <button
            onClick={() => setSuccess(null)}
            className="mt-2 text-xs underline underline-offset-2"
            style={{ color: "#34C759" }}
          >
            Nouveau message
          </button>
        </div>
      ) : (
        <div className={cn("space-y-5", showPhonePreview && "grid lg:grid-cols-2 lg:gap-8 lg:space-y-0")}>
          {/* Form fields */}
          <div className="space-y-5">
            {/* Modèles flash */}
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
                    <span style={{ color: "#5865F2" }}>{t.icon}</span>
                    <span className="text-[11px] font-medium" style={{ color: T.textSec }}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Titre */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest mb-1.5" style={{ color: T.textQ }}>
                Titre de votre message
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Soldes privées — -20% ce week-end"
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
                placeholder="Bonsoir ! À l'occasion de nos soldes privées, profitez de -20% sur toute la collection ce week-end."
                rows={4}
                className="w-full rounded-xl px-3 py-2.5 text-sm resize-none outline-none placeholder:text-[#AEAEB2]"
                style={inputStyle}
              />
              <p className="mt-1 text-right text-[10px]" style={{ color: T.textQ }}>{message.length} car.</p>
            </div>

            {/* Canal */}
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Comment envoyer ?</p>
              <div className="flex gap-2">
                {(["email", "push", "both"] as Channel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setChannel(c)}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium transition-all"
                    style={channel === c ? chipActive : chipInactive}
                  >
                    {c === "email" ? "Par email" : c === "push" ? "Sur le téléphone" : "Email + Téléphone"}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Audience ── */}
            <div className="rounded-2xl p-4 space-y-4" style={{ background: "#FAFAFA", border: "1px solid #E5E5EA" }}>
              <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                À qui envoyer ?
              </p>

              {/* Segments */}
              {segments.length > 0 && (
                <div>
                  <p className="mb-2 text-[10px]" style={{ color: T.textTer }}>Groupes suggérés</p>
                  <div className="flex flex-wrap gap-2">
                    {segments.map((seg) => (
                      <button
                        key={seg.id}
                        onClick={() => selectSegment(seg)}
                        disabled={hasIndividualSelection}
                        className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all disabled:opacity-30"
                        style={
                          selectedSegment?.id === seg.id
                            ? { background: "#FFF9E6", border: "1px solid #FDE68A", color: "#92610A" }
                            : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textTer }
                        }
                      >
                        {seg.label} <span style={{ opacity: 0.6 }}>({seg.count})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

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
                  {selectedCity && !hasIndividualSelection && (
                    <button
                      onClick={handlePreview}
                      disabled={loadingPreview}
                      className="mt-2 text-xs underline underline-offset-2 disabled:opacity-50"
                      style={{ color: T.accent }}
                    >
                      {loadingPreview ? "Calcul…" : "Voir combien vont le recevoir"}
                    </button>
                  )}
                </div>
              )}

              {/* Tags */}
              {availableTags.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3 w-3" style={{ color: T.textQ }} />
                    <p className="text-[10px]" style={{ color: T.textTer }}>Par type d'achat</p>
                  </div>

                  {/* Filtre parent */}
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

                  {/* Filtre enfant */}
                  {activeChildren.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-2">
                      <button
                        onClick={() => setFilterChild(null)}
                        disabled={hasIndividualSelection}
                        className="rounded-xl px-2 py-0.5 text-[11px] font-medium transition-all disabled:opacity-30"
                        style={!filterChild
                          ? { background: "#F2F2F7", border: "1px solid #E5E5EA", color: T.textSec }
                          : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textQ }
                        }
                      >
                        Tout
                      </button>
                      {activeChildren.map(({ name }) => (
                        <button
                          key={name}
                          onClick={() => setFilterChild(name)}
                          disabled={hasIndividualSelection}
                          className="rounded-xl px-2 py-0.5 text-[11px] font-medium transition-all disabled:opacity-30"
                          style={filterChild === name
                            ? { background: "#F2F2F7", border: "1px solid #E5E5EA", color: T.textSec }
                            : { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.textQ }
                          }
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Chips feuilles */}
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

                  {selectedTags.length > 0 && !hasIndividualSelection && (
                    <button
                      onClick={handlePreview}
                      disabled={loadingPreview}
                      className="text-xs underline underline-offset-2 disabled:opacity-50"
                      style={{ color: T.accent }}
                    >
                      {loadingPreview ? "Calcul…" : "Voir combien vont le recevoir"}
                    </button>
                  )}
                </div>
              )}

              {/* Sélection individuelle */}
              {customers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-3 w-3" style={{ color: T.textQ }} />
                    <p className="text-[10px]" style={{ color: T.textTer }}>Choisir des client(e)s un(e) par un(e)</p>
                    {hasIndividualSelection && (
                      <span
                        className="ml-auto rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                        style={{ background: T.accentLight, color: T.accent, border: "1px solid #C7CCFF" }}
                      >
                        Mode individuel actif
                      </span>
                    )}
                  </div>
                  <CustomerPicker
                    customers={customers}
                    selected={selectedCustomerIds}
                    onChange={handleCustomerChange}
                  />
                </div>
              )}

              {/* Résumé audience */}
              {estimatedAudience !== null && (
                <div className="flex items-center gap-2 pt-1">
                  <Users className="h-3.5 w-3.5" style={{ color: T.textQ }} />
                  <span className="text-xs" style={{ color: T.textTer }}>
                    {estimatedAudience} client(e){estimatedAudience !== 1 ? "s" : ""} concerné(e)
                    {estimatedAudience !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                className="flex items-center gap-2 rounded-xl p-3"
                style={{ background: "#FFE5E5", border: "1px solid #FECACA" }}
              >
                <AlertCircle className="h-4 w-4 shrink-0" style={{ color: "#DC2626" }} />
                <p className="text-sm" style={{ color: "#DC2626" }}>{error}</p>
              </div>
            )}

            {/* Send */}
            <button
              onClick={handleSend}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all disabled:opacity-50"
              style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
            >
              {isPending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Envoyer maintenant
            </button>
          </div>

          {/* iPhone preview */}
          {showPhonePreview && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-3.5 w-3.5" style={{ color: T.textQ }} />
                <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
                  Aperçu notification
                </p>
              </div>
              <IphonePreview title={title} message={message} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
