"use client";

import { useState, useEffect, useTransition } from "react";
import { Bot, RefreshCw, Cake, ToggleLeft, ToggleRight, Save, Users } from "lucide-react";

interface AutomationConfig {
  reengagement_enabled: boolean;
  reengagement_days: number;
  reengagement_subject: string;
  reengagement_message: string;
  birthday_enabled: boolean;
  birthday_subject: string;
  birthday_message: string;
}

interface Stats {
  inactiveCount: number;
  withBirthdateCount: number;
}

const DEFAULT_CONFIG: AutomationConfig = {
  reengagement_enabled: false,
  reengagement_days: 30,
  reengagement_subject: "Vous nous manquez ! 💛",
  reengagement_message: "Cela fait un moment que vous n'êtes pas passée nous voir. On a hâte de vous retrouver !",
  birthday_enabled: false,
  birthday_subject: "Joyeux anniversaire ! 🎂",
  birthday_message: "Toute l'équipe vous souhaite un très joyeux anniversaire. Un petit cadeau vous attend en boutique !",
};

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  border: "#E5E5EA", bg: "#F8F9FA",
};

export default function AutomationsPage() {
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState<Stats>({ inactiveCount: 0, withBirthdateCount: 0 });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/admin/automations")
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setConfig({ ...DEFAULT_CONFIG, ...data.config });
        if (data.stats) setStats(data.stats);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = () => {
    setSaved(false);
    startTransition(async () => {
      const res = await fetch("/api/admin/automations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (res.ok) setSaved(true);
    });
  };

  const update = (key: keyof AutomationConfig, value: string | number | boolean) => {
    setSaved(false);
    setConfig((c) => ({ ...c, [key]: value }));
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[0, 1].map((i) => (
          <div key={i} className="h-48 rounded-3xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black" style={{ color: T.text, letterSpacing: "-0.03em" }}>
            Marketing Automatisé
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
            Envois d'emails déclenchés automatiquement
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isPending}
          className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold disabled:opacity-60"
          style={{ background: saved ? "#E8FAF0" : T.accentLight, color: saved ? "#15803D" : T.accent }}
        >
          <Save className="h-4 w-4" />
          {isPending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer"}
        </button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl p-4" style={{ background: "#FFFFFF", border: `1px solid ${T.border}` }}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: "#FFF9E6" }}>
              <RefreshCw className="h-4 w-4" style={{ color: "#F59E0B" }} />
            </div>
            <div>
              <p className="text-xl font-black tabular-nums" style={{ color: T.text }}>{stats.inactiveCount}</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>inactives &gt; 30j</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl p-4" style={{ background: "#FFFFFF", border: `1px solid ${T.border}` }}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: "#FFF0F6" }}>
              <Cake className="h-4 w-4" style={{ color: "#EC4899" }} />
            </div>
            <div>
              <p className="text-xl font-black tabular-nums" style={{ color: T.text }}>{stats.withBirthdateCount}</p>
              <p className="text-[11px]" style={{ color: T.textTer }}>avec date d'anniv.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Re-engagement block */}
      <AutomationBlock
        icon={<RefreshCw className="h-5 w-5" />}
        iconBg="#FFF9E6"
        iconColor="#F59E0B"
        title="Réactivation clients"
        description="Email automatique aux clientes sans visite depuis X jours"
        enabled={config.reengagement_enabled}
        onToggle={(v) => update("reengagement_enabled", v)}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest"
              style={{ color: T.textQ }}>
              Délai d'inactivité (jours)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range" min={7} max={90} step={1}
                value={config.reengagement_days}
                onChange={(e) => update("reengagement_days", Number(e.target.value))}
                className="flex-1"
                style={{ accentColor: "#F59E0B" }}
              />
              <span className="w-16 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                style={{ background: "#FFF9E6", color: "#92610A" }}>
                {config.reengagement_days}j
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest"
              style={{ color: T.textQ }}>Objet de l'email</label>
            <input
              value={config.reengagement_subject}
              onChange={(e) => update("reengagement_subject", e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest"
              style={{ color: T.textQ }}>Message (corps de l'email)</label>
            <textarea
              value={config.reengagement_message}
              onChange={(e) => update("reengagement_message", e.target.value)}
              rows={3}
              className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs"
            style={{ background: T.bg, color: T.textTer }}>
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>{stats.inactiveCount} clientes concernées aujourd'hui</span>
          </div>
        </div>
      </AutomationBlock>

      {/* Birthday block */}
      <AutomationBlock
        icon={<Cake className="h-5 w-5" />}
        iconBg="#FFF0F6"
        iconColor="#EC4899"
        title="Email d'anniversaire"
        description="Email automatique le jour de l'anniversaire de la cliente"
        enabled={config.birthday_enabled}
        onToggle={(v) => update("birthday_enabled", v)}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest"
              style={{ color: T.textQ }}>Objet de l'email</label>
            <input
              value={config.birthday_subject}
              onChange={(e) => update("birthday_subject", e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest"
              style={{ color: T.textQ }}>Message</label>
            <textarea
              value={config.birthday_message}
              onChange={(e) => update("birthday_message", e.target.value)}
              rows={3}
              className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
              style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs"
            style={{ background: T.bg, color: T.textTer }}>
            <Cake className="h-3.5 w-3.5 shrink-0" />
            <span>
              {stats.withBirthdateCount} clientes avec date d'anniversaire enregistrée
            </span>
          </div>
          {stats.withBirthdateCount === 0 && (
            <div className="rounded-xl px-3 py-2.5 text-xs"
              style={{ background: "#FFFBEB", color: "#92610A", border: "1px solid #FDE68A" }}>
              Aucune date d'anniversaire renseignée. Collectez-les lors de l'inscription ou via la fiche cliente.
            </div>
          )}
        </div>
      </AutomationBlock>

      {/* Info footer */}
      <div className="rounded-2xl px-4 py-3 flex items-start gap-2.5"
        style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}>
        <Bot className="h-4 w-4 shrink-0 mt-0.5" style={{ color: T.accent }} />
        <p className="text-xs leading-relaxed" style={{ color: "#3730A3" }}>
          Les emails sont envoyés une fois par jour à 10h. Chaque cliente ne reçoit le message de réactivation qu'une seule fois par période définie. Les emails d'anniversaire n'arrivent qu'une fois par an.
        </p>
      </div>
    </div>
  );
}

function AutomationBlock({
  icon, iconBg, iconColor, title, description, enabled, onToggle, children,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
      {/* Toggle header */}
      <div
        className="flex items-center gap-3 px-5 py-4 cursor-pointer"
        onClick={() => onToggle(!enabled)}
        style={{ borderBottom: enabled ? "1px solid #E5E5EA" : undefined }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: iconBg, color: iconColor }}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>{title}</p>
          <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>{description}</p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(!enabled); }}
          className="shrink-0"
        >
          {enabled
            ? <ToggleRight className="h-7 w-7" style={{ color: "#22C55E" }} />
            : <ToggleLeft className="h-7 w-7" style={{ color: "#C7C7CC" }} />
          }
        </button>
      </div>

      {/* Config panel */}
      {enabled && (
        <div className="px-5 py-4">
          {children}
        </div>
      )}
    </div>
  );
}
