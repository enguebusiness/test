"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Send, Users, Tag, AlertCircle, Smartphone, Search, CheckSquare, Square, MapPin } from "lucide-react";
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

// ─── Modèles flash ────────────────────────────────────────────────────────────

const FLASH_TEMPLATES: {
  emoji: string;
  label: string;
  title: string;
  message: string;
  channel: Channel;
}[] = [
  {
    emoji: "⚡",
    label: "Journée flash",
    title: "Offre flash — aujourd'hui seulement",
    message: "Bonsoir ! Une offre surprise vous attend en boutique aujourd'hui. Profitez-en, c'est limité.",
    channel: "push",
  },
  {
    emoji: "📦",
    label: "Nouvel arrivage",
    title: "Nouvel arrivage — avant-première",
    message: "Notre dernier arrivage vient d'arriver. En tant que cliente fidèle, vous avez accès en avant-première dès maintenant.",
    channel: "push",
  },
  {
    emoji: "🎉",
    label: "Événement privé",
    title: "Vous êtes invitée",
    message: "Un événement privé réservé à nos meilleures clientes se tient bientôt. On serait ravies de vous y voir.",
    channel: "both",
  },
  {
    emoji: "☕",
    label: "Surprise du jour",
    title: "Une surprise vous attend",
    message: "Passez nous voir aujourd'hui — on a quelque chose de spécial pour vous.",
    channel: "push",
  },
  {
    emoji: "✨",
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
            boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
          }}
        >
          <div
            className="absolute top-2 left-1/2 -translate-x-1/2 h-4 w-14 rounded-full"
            style={{ background: "#0a0a0a" }}
          />
          <div
            className="rounded-[14px] p-3 space-y-1"
            style={{ background: "rgba(255,255,255,0.1)", backdropFilter: "blur(8px)" }}
          >
            <div className="flex items-center gap-1.5">
              <div
                className="h-5 w-5 rounded-md flex items-center justify-center text-[7px] font-bold text-white"
                style={{ background: "#1a1a2e" }}
              >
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
          <div
            className="mx-auto mt-4 h-0.5 w-12 rounded-full"
            style={{ background: "rgba(255,255,255,0.15)" }}
          />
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
      {/* Barre de recherche + actions */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
            style={{ color: "rgba(229,229,229,0.25)" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            className="w-full rounded-lg py-2 pl-8 pr-3 text-xs outline-none placeholder:text-white/20"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "0.5px solid rgba(229,229,229,0.1)",
              color: "rgba(229,229,229,0.7)",
            }}
          />
        </div>
        <button
          onClick={allFilteredSelected ? clearAll : selectAll}
          className="shrink-0 rounded-lg px-2.5 py-2 text-[11px] transition-colors"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "0.5px solid rgba(229,229,229,0.1)",
            color: "rgba(229,229,229,0.4)",
          }}
        >
          {allFilteredSelected ? "Tout décocher" : "Tout cocher"}
        </button>
      </div>

      {/* Liste */}
      <div
        className="overflow-y-auto rounded-xl"
        style={{
          maxHeight: 240,
          background: "rgba(255,255,255,0.02)",
          border: "0.5px solid rgba(229,229,229,0.09)",
        }}
      >
        {filtered.length === 0 && (
          <p className="px-4 py-6 text-center text-xs text-white/25">Aucun résultat</p>
        )}
        {filtered.map((c, idx) => {
          const isChecked = selected.has(c.id);
          const name = [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email;
          return (
            <button
              key={c.id}
              onClick={() => toggle(c.id)}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.03]"
              style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.05)" } : undefined}
            >
              {/* Checkbox */}
              <div className="shrink-0" style={{ color: isChecked ? "rgba(229,229,229,0.7)" : "rgba(229,229,229,0.2)" }}>
                {isChecked ? (
                  <CheckSquare className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
              </div>
              {/* Avatar */}
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
                style={{
                  background: isChecked ? "rgba(229,229,229,0.1)" : "rgba(229,229,229,0.05)",
                  color: isChecked ? "rgba(229,229,229,0.6)" : "rgba(229,229,229,0.25)",
                }}
              >
                {(c.first_name?.[0] ?? c.email[0]).toUpperCase()}
              </div>
              {/* Info */}
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-xs font-medium"
                  style={{ color: isChecked ? "rgba(229,229,229,0.75)" : "rgba(229,229,229,0.45)" }}
                >
                  {name}
                </p>
                <p className="truncate text-[10px] text-white/25">{c.email}</p>
              </div>
              {/* Visit count */}
              <span
                className="shrink-0 text-[10px] tabular-nums"
                style={{ color: isChecked ? "rgba(229,229,229,0.4)" : "rgba(229,229,229,0.2)" }}
              >
                {c.visit_count}v
              </span>
            </button>
          );
        })}
      </div>

      {/* Compteur */}
      <p className="text-[10px] text-white/25">
        {selected.size} sélectionnée{selected.size !== 1 ? "s" : ""} sur {customers.length}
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
    if (hasIndividualSelection) return; // individual selection takes priority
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
          shopId,
          title,
          message,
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
      setTitle("");
      setMessage("");
      setSelectedTags([]);
      setSelectedCity(null);
      setSelectedSegment(null);
      setSelectedCustomerIds(new Set());
      setAudiencePreview(null);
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

  const inputStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.8)",
  };

  return (
    <div className="glass-card rounded-xl p-5 space-y-5">
      {success ? (
        <div
          className="rounded-xl p-4 text-center"
          style={{
            background: "rgba(34,197,94,0.07)",
            border: "0.5px solid rgba(34,197,94,0.2)",
          }}
        >
          <p className="text-sm font-medium text-emerald-300/80">{success}</p>
          <button
            onClick={() => setSuccess(null)}
            className="mt-2 text-xs text-emerald-400/60 underline underline-offset-2 hover:text-emerald-400/90"
          >
            Nouvelle campagne
          </button>
        </div>
      ) : (
        <div className={cn("space-y-5", showPhonePreview && "grid lg:grid-cols-2 lg:gap-8 lg:space-y-0")}>
          {/* Form fields */}
          <div className="space-y-5">
            {/* Modèles flash */}
            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/35">
                Modèles rapides
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {FLASH_TEMPLATES.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => { setTitle(t.title); setMessage(t.message); setChannel(t.channel); }}
                    className="flex shrink-0 flex-col items-start gap-1 rounded-xl px-3.5 py-3 text-left transition-all hover:bg-white/[0.07] active:scale-95"
                    style={{ background: "rgba(255,255,255,0.04)", border: "0.5px solid rgba(229,229,229,0.1)", minWidth: 120 }}
                  >
                    <span className="text-lg leading-none">{t.emoji}</span>
                    <span className="text-[11px] font-medium" style={{ color: "rgba(229,229,229,0.6)" }}>
                      {t.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Titre */}
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-widest text-white/35 mb-1.5">
                Titre / Objet
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Soldes privées — -20% ce week-end"
                className="w-full rounded-lg px-3 py-2.5 text-sm placeholder:text-white/20 outline-none"
                style={inputStyle}
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-[10px] font-medium uppercase tracking-widest text-white/35 mb-1.5">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Bonsoir ! À l'occasion de nos soldes privées, profitez de -20% sur toute la collection ce week-end."
                rows={4}
                className="w-full rounded-lg px-3 py-2.5 text-sm placeholder:text-white/20 resize-none outline-none"
                style={inputStyle}
              />
              <p className="mt-1 text-right text-[10px] text-white/20">{message.length} car.</p>
            </div>

            {/* Canal */}
            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-widest text-white/35">Canal</p>
              <div className="flex gap-2">
                {(["email", "push", "both"] as Channel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setChannel(c)}
                    className="rounded px-3 py-1.5 text-xs transition-all"
                    style={
                      channel === c
                        ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.25)", color: "rgba(229,229,229,0.85)" }
                        : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.35)" }
                    }
                  >
                    {c === "email" ? "Email" : c === "push" ? "Notification" : "Les deux"}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Audience ── */}
            <div
              className="rounded-xl p-4 space-y-4"
              style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)" }}
            >
              <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
                Audience cible
              </p>

              {/* Segments */}
              {segments.length > 0 && (
                <div>
                  <p className="mb-2 text-[10px] text-white/25">Segments prédéfinis</p>
                  <div className="flex flex-wrap gap-2">
                    {segments.map((seg) => (
                      <button
                        key={seg.id}
                        onClick={() => selectSegment(seg)}
                        disabled={hasIndividualSelection}
                        className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs transition-all disabled:opacity-30"
                        style={
                          selectedSegment?.id === seg.id
                            ? { background: "rgba(229,179,0,0.1)", border: "0.5px solid rgba(229,179,0,0.3)", color: "rgba(229,179,0,0.8)" }
                            : { background: "rgba(229,179,0,0.04)", border: "0.5px solid rgba(229,179,0,0.12)", color: "rgba(229,179,0,0.5)" }
                        }
                      >
                        {seg.label} <span className="opacity-60">({seg.count})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Villes */}
              {availableCities.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-3 w-3 text-white/25" />
                    <p className="text-[10px] text-white/25">Par ville</p>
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
                        className="flex items-center gap-1 rounded px-2.5 py-1 text-xs transition-all disabled:opacity-30"
                        style={
                          selectedCity === city
                            ? { background: "rgba(147,197,253,0.12)", border: "0.5px solid rgba(147,197,253,0.35)", color: "rgba(147,197,253,0.9)" }
                            : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }
                        }
                      >
                        {city}
                        <span className="opacity-50">({count})</span>
                      </button>
                    ))}
                  </div>
                  {selectedCity && !hasIndividualSelection && (
                    <button
                      onClick={handlePreview}
                      disabled={loadingPreview}
                      className="mt-2 text-xs text-white/30 underline underline-offset-2 hover:text-white/55 disabled:opacity-50"
                    >
                      {loadingPreview ? "Calcul…" : "Estimer l'audience"}
                    </button>
                  )}
                </div>
              )}

              {/* Tags */}
              {availableTags.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3 w-3 text-white/25" />
                    <p className="text-[10px] text-white/25">Par catégorie</p>
                  </div>

                  {/* Filtre parent */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => { setFilterParent(null); setFilterChild(null); }}
                      disabled={hasIndividualSelection}
                      className="rounded px-2.5 py-1 text-xs transition-all disabled:opacity-30"
                      style={!filterParent
                        ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.25)", color: "rgba(229,229,229,0.8)" }
                        : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.35)" }
                      }
                    >
                      Toutes
                    </button>
                    {tagTree.map(({ parent }) => (
                      <button
                        key={parent}
                        onClick={() => { setFilterParent(parent); setFilterChild(null); }}
                        disabled={hasIndividualSelection}
                        className="rounded px-2.5 py-1 text-xs transition-all disabled:opacity-30"
                        style={filterParent === parent
                          ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.25)", color: "rgba(229,229,229,0.8)" }
                          : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.35)" }
                        }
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
                        className="rounded px-2 py-0.5 text-[11px] transition-all disabled:opacity-30"
                        style={!filterChild
                          ? { background: "rgba(229,229,229,0.08)", border: "0.5px solid rgba(229,229,229,0.2)", color: "rgba(229,229,229,0.7)" }
                          : { background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)", color: "rgba(229,229,229,0.3)" }
                        }
                      >
                        Tout
                      </button>
                      {activeChildren.map(({ name }) => (
                        <button
                          key={name}
                          onClick={() => setFilterChild(name)}
                          disabled={hasIndividualSelection}
                          className="rounded px-2 py-0.5 text-[11px] transition-all disabled:opacity-30"
                          style={filterChild === name
                            ? { background: "rgba(229,229,229,0.08)", border: "0.5px solid rgba(229,229,229,0.2)", color: "rgba(229,229,229,0.7)" }
                            : { background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)", color: "rgba(229,229,229,0.3)" }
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
                        className="rounded px-2.5 py-1 text-xs transition-all disabled:opacity-30"
                        style={
                          selectedTags.includes(tag)
                            ? { background: "rgba(229,229,229,0.1)", border: "0.5px solid rgba(229,229,229,0.25)", color: "rgba(229,229,229,0.8)" }
                            : { background: "rgba(255,255,255,0.03)", border: "0.5px solid rgba(229,229,229,0.1)", color: "rgba(229,229,229,0.4)" }
                        }
                      >
                        {leafName(tag)}
                      </button>
                    ))}
                  </div>

                  {selectedTags.length > 0 && !hasIndividualSelection && (
                    <button
                      onClick={handlePreview}
                      disabled={loadingPreview}
                      className="text-xs text-white/30 underline underline-offset-2 hover:text-white/55 disabled:opacity-50"
                    >
                      {loadingPreview ? "Calcul…" : "Estimer l'audience"}
                    </button>
                  )}
                </div>
              )}

              {/* Sélection individuelle */}
              {customers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-3 w-3 text-white/25" />
                    <p className="text-[10px] text-white/25">Sélection individuelle</p>
                    {hasIndividualSelection && (
                      <span
                        className="ml-auto rounded px-1.5 py-0.5 text-[9px] font-medium"
                        style={{
                          background: "rgba(229,229,229,0.08)",
                          color: "rgba(229,229,229,0.5)",
                          border: "0.5px solid rgba(229,229,229,0.15)",
                        }}
                      >
                        Actif — segments ignorés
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
                  <Users className="h-3.5 w-3.5 text-white/25" />
                  <span className="text-xs text-white/40">
                    {estimatedAudience} cliente{estimatedAudience !== 1 ? "s" : ""} concernée
                    {estimatedAudience !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                className="flex items-center gap-2 rounded-lg p-3"
                style={{ background: "rgba(239,68,68,0.07)", border: "0.5px solid rgba(239,68,68,0.2)" }}
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <p className="text-sm text-red-400/80">{error}</p>
              </div>
            )}

            {/* Send */}
            <button
              onClick={handleSend}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium transition-all disabled:opacity-50"
              style={{ background: "rgba(229,229,229,0.08)", border: "0.5px solid rgba(229,229,229,0.18)", color: "rgba(229,229,229,0.7)" }}
            >
              {isPending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Envoyer la campagne
            </button>
          </div>

          {/* iPhone preview */}
          {showPhonePreview && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-3.5 w-3.5 text-white/25" />
                <p className="text-[10px] font-medium uppercase tracking-widest text-white/30">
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
