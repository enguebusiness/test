"use client";

import { useState, useEffect, useTransition } from "react";
import { Bot, RefreshCw, Cake, ToggleLeft, ToggleRight, Save, Mail, Bell, Scissors, ShoppingBag, Share2, PawPrint } from "lucide-react";

interface ReferralConfig {
  referral_enabled: boolean;
  referral_referrer_reward: string;
  referral_referee_reward: string;
}

interface AutomationConfig {
  reengagement_enabled: boolean;
  reengagement_days: number;
  reengagement_channel: "email" | "push";
  reengagement_subject: string;
  reengagement_message: string;
  birthday_enabled: boolean;
  birthday_channel: "email" | "push";
  birthday_subject: string;
  birthday_message: string;
  // Grooming-specific
  post_session_enabled: boolean;
  post_session_delay_hours: number;
  post_session_subject: string;
  post_session_message: string;
  consumable_enabled: boolean;
  consumable_delay_days: number;
  consumable_subject: string;
  consumable_message: string;
  pet_birthday_enabled: boolean;
  pet_birthday_subject: string;
  pet_birthday_message: string;
}

interface Stats {
  inactiveCount: number;
  withBirthdateCount: number;
  pushSegmentCount: number;
}

const DEFAULT_CONFIG: AutomationConfig = {
  reengagement_enabled: false,
  reengagement_days: 30,
  reengagement_channel: "email",
  reengagement_subject: "Vous nous manquez ! 💛",
  reengagement_message: "Cela fait un moment que vous n'êtes pas passé(e) nous voir. On a hâte de vous retrouver !",
  birthday_enabled: false,
  birthday_channel: "email",
  birthday_subject: "Joyeux anniversaire ! 🎂",
  birthday_message: "Toute l'équipe vous souhaite un très joyeux anniversaire. Un petit cadeau vous attend en boutique !",
  post_session_enabled: false,
  post_session_delay_hours: 20,
  post_session_subject: "Le compte-rendu de {petName} ✨",
  post_session_message: "Bonjour {firstName}, voici le compte-rendu de la séance de {petName} chez {shopName}. {recommendations}",
  consumable_enabled: false,
  consumable_delay_days: 45,
  consumable_subject: "Il est peut-être temps de racheter votre produit",
  consumable_message: "Bonjour {firstName}, le produit recommandé pour {petName} est peut-être bientôt épuisé. N'hésitez pas à passer nous voir !",
  pet_birthday_enabled: false,
  pet_birthday_subject: "Joyeux anniversaire {petName} ! 🐾",
  pet_birthday_message: "Bonjour {firstName}, aujourd'hui c'est l'anniversaire de {petName} ! Toute l'équipe lui souhaite une belle journée. Un petit cadeau l'attend à sa prochaine séance chez {shopName}.",
};

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  border: "#E5E5EA", bg: "#F8F9FA",
};

function ChannelPicker({
  value,
  onChange,
  emailCount,
  pushCount,
}: {
  value: "email" | "push";
  onChange: (v: "email" | "push") => void;
  emailCount: number;
  pushCount: number;
}) {
  return (
    <div>
      <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        Par quel moyen ?
      </label>
      <div className="grid grid-cols-2 gap-2">
        {(["email", "push"] as const).map((ch) => {
          const active = value === ch;
          const count = ch === "email" ? emailCount : pushCount;
          const label = ch === "email" ? "Email" : "Notification push";
          const sub = ch === "email"
            ? `${emailCount} client(e)s`
            : pushCount === 0
              ? "Aucune notification activée"
              : `${pushCount} avec notif activée`;
          const Icon = ch === "email" ? Mail : Bell;
          return (
            <button
              key={ch}
              onClick={() => onChange(ch)}
              className="flex flex-col items-start gap-1 rounded-xl p-3 text-left transition-all"
              style={{
                background: active ? T.accentLight : "#F8F9FA",
                border: `1.5px solid ${active ? "#5865F2" : T.border}`,
                opacity: ch === "push" && pushCount === 0 ? 0.5 : 1,
              }}
              disabled={ch === "push" && pushCount === 0}
            >
              <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" style={{ color: active ? T.accent : T.textTer }} />
                <span className="text-xs font-bold" style={{ color: active ? T.accent : T.text }}>
                  {label}
                </span>
              </div>
              <span className="text-[10px]" style={{ color: active ? "#3730A3" : T.textQ }}>
                {sub}
              </span>
            </button>
          );
        })}
      </div>
      {value === "push" && pushCount > 0 && (
        <p className="mt-1.5 text-[10px]" style={{ color: T.textTer }}>
          Envoyé uniquement aux client(e)s qui ont activé les notifications (wallet ou application).
        </p>
      )}
    </div>
  );
}

export default function AutomationsPage() {
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState<Stats>({ inactiveCount: 0, withBirthdateCount: 0, pushSegmentCount: 0 });
  const [shopType, setShopType] = useState<string>("retail");
  const [referral, setReferral] = useState<ReferralConfig>({ referral_enabled: false, referral_referrer_reward: "", referral_referee_reward: "" });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/admin/automations")
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setConfig({ ...DEFAULT_CONFIG, ...data.config });
        if (data.stats) setStats(data.stats);
        if (data.shopType) setShopType(data.shopType);
        if (data.referral) setReferral(data.referral);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = () => {
    setSaved(false);
    startTransition(async () => {
      const calls: Promise<Response>[] = [
        fetch("/api/admin/automations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(config),
        }),
      ];
      if (shopType === "grooming") {
        calls.push(
          fetch("/api/admin/shop-settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              referralEnabled: referral.referral_enabled,
              referralReferrerReward: referral.referral_referrer_reward,
              referralRefereeReward: referral.referral_referee_reward,
            }),
          })
        );
      }
      const results = await Promise.all(calls);
      if (results.every(r => r.ok)) setSaved(true);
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
            Pilote automatique
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
            Activez une fois — Récurrence envoie les messages à votre place
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isPending}
          className="flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold disabled:opacity-60"
          style={{ background: saved ? "#E8FAF0" : T.accentLight, color: saved ? "#15803D" : T.accent }}
        >
          <Save className="h-4 w-4" />
          {isPending ? "Sauvegarde…" : saved ? "Sauvegardé" : "Sauvegarder"}
        </button>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3">
        <StatChip icon={<RefreshCw className="h-4 w-4" />} iconBg="#FFF9E6" iconColor="#F59E0B"
          value={stats.inactiveCount} label="absentes depuis 30j" />
        <StatChip icon={<Cake className="h-4 w-4" />} iconBg="#FFF0F6" iconColor="#EC4899"
          value={stats.withBirthdateCount} label="anniversaires connus" />
        <StatChip icon={<Bell className="h-4 w-4" />} iconBg={T.accentLight} iconColor={T.accent}
          value={stats.pushSegmentCount} label="notifs téléphone actives" />
      </div>

      {/* Re-engagement */}
      <AutomationBlock
        icon={<RefreshCw className="h-5 w-5" />}
        iconBg="#FFF9E6" iconColor="#F59E0B"
        title="Rappeler les client(e)s perdu(e)s"
        description="Envoie un message quand un(e) client(e) n'est plus venu(e)"
        enabled={config.reengagement_enabled}
        onToggle={(v) => update("reengagement_enabled", v)}
      >
        <div className="space-y-4">
          <ChannelPicker
            value={config.reengagement_channel}
            onChange={(v) => update("reengagement_channel", v)}
            emailCount={stats.inactiveCount}
            pushCount={Math.min(stats.pushSegmentCount, stats.inactiveCount)}
          />
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
              Contacter après combien de jours d'absence ?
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
          {config.reengagement_channel === "email" && (
            <>
              <InputField label="Objet de l'email" value={config.reengagement_subject}
                onChange={(v) => update("reengagement_subject", v)} />
              <TextareaField label="Message" value={config.reengagement_message}
                onChange={(v) => update("reengagement_message", v)} />
            </>
          )}
          {config.reengagement_channel === "push" && (
            <InputField label="Texte de la notification" value={config.reengagement_message}
              onChange={(v) => update("reengagement_message", v)}
              placeholder="Votre message push (court, 80 car. max)" />
          )}
        </div>
      </AutomationBlock>

      {/* Birthday */}
      <AutomationBlock
        icon={<Cake className="h-5 w-5" />}
        iconBg="#FFF0F6" iconColor="#EC4899"
        title="Souhaiter les anniversaires"
        description="Message automatique le jour J — sans rien faire"
        enabled={config.birthday_enabled}
        onToggle={(v) => update("birthday_enabled", v)}
      >
        <div className="space-y-4">
          <ChannelPicker
            value={config.birthday_channel}
            onChange={(v) => update("birthday_channel", v)}
            emailCount={stats.withBirthdateCount}
            pushCount={Math.min(stats.pushSegmentCount, stats.withBirthdateCount)}
          />
          {config.birthday_channel === "email" && (
            <>
              <InputField label="Objet de l'email" value={config.birthday_subject}
                onChange={(v) => update("birthday_subject", v)} />
              <TextareaField label="Message" value={config.birthday_message}
                onChange={(v) => update("birthday_message", v)} />
            </>
          )}
          {config.birthday_channel === "push" && (
            <InputField label="Texte de la notification" value={config.birthday_message}
              onChange={(v) => update("birthday_message", v)}
              placeholder="Votre message push (court, 80 car. max)" />
          )}
          {stats.withBirthdateCount === 0 && (
            <div className="rounded-xl px-3 py-2.5 text-xs"
              style={{ background: "#FFFBEB", color: "#92610A", border: "1px solid #FDE68A" }}>
              Aucune date d'anniversaire renseignée. Collectez-les via la fiche client(e).
            </div>
          )}
        </div>
      </AutomationBlock>

      {/* Grooming-specific automations */}
      {shopType === "grooming" && (
        <>
          <div className="pt-2">
            <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "#AEAEB2" }}>
              Toilettage — automatisations spécifiques
            </p>
          </div>

          {/* Post-session email */}
          <AutomationBlock
            icon={<Scissors className="h-5 w-5" />}
            iconBg="#E8F8EE" iconColor="#1A7F3C"
            title="Compte-rendu après séance"
            description={`Envoyé ${config.post_session_delay_hours}h après la séance — avec photo et produits recommandés`}
            enabled={config.post_session_enabled}
            onToggle={(v) => update("post_session_enabled", v)}
          >
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
                  Délai après la séance
                </label>
                <div className="flex items-center gap-3">
                  <input type="range" min={1} max={48} step={1}
                    value={config.post_session_delay_hours}
                    onChange={(e) => update("post_session_delay_hours", Number(e.target.value))}
                    className="flex-1" style={{ accentColor: "#1A7F3C" }}
                  />
                  <span className="w-16 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                    style={{ background: "#E8F8EE", color: "#1A7F3C" }}>
                    {config.post_session_delay_hours}h
                  </span>
                </div>
              </div>
              <InputField label="Objet de l'email" value={config.post_session_subject}
                onChange={(v) => update("post_session_subject", v)} />
              <TextareaField label="Message" value={config.post_session_message}
                onChange={(v) => update("post_session_message", v)} />
              <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
                Variables disponibles : <code>{"{firstName}"}</code>, <code>{"{petName}"}</code>,
                {" "}<code>{"{shopName}"}</code>, <code>{"{recommendations}"}</code> (liste des produits recommandés)
              </div>
            </div>
          </AutomationBlock>

          {/* Consumable reminder */}
          <AutomationBlock
            icon={<ShoppingBag className="h-5 w-5" />}
            iconBg="#FFF3E0" iconColor="#FF9500"
            title="Rappel consommable produit"
            description={`Envoyé ${config.consumable_delay_days} jours après la recommandation lors de la séance`}
            enabled={config.consumable_enabled}
            onToggle={(v) => update("consumable_enabled", v)}
          >
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
                  Délai après recommandation
                </label>
                <div className="flex items-center gap-3">
                  <input type="range" min={14} max={90} step={1}
                    value={config.consumable_delay_days}
                    onChange={(e) => update("consumable_delay_days", Number(e.target.value))}
                    className="flex-1" style={{ accentColor: "#FF9500" }}
                  />
                  <span className="w-20 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                    style={{ background: "#FFF3E0", color: "#92610A" }}>
                    {config.consumable_delay_days}j
                  </span>
                </div>
              </div>
              <InputField label="Objet de l'email" value={config.consumable_subject}
                onChange={(v) => update("consumable_subject", v)} />
              <TextareaField label="Message" value={config.consumable_message}
                onChange={(v) => update("consumable_message", v)} />
            </div>
          </AutomationBlock>

          {/* Pet birthday */}
          <AutomationBlock
            icon={<PawPrint className="h-5 w-5" />}
            iconBg="#FFF0F6" iconColor="#EC4899"
            title="Anniversaire de l'animal"
            description="Email envoyé le jour J — uniquement si l'animal a moins de 11 ans"
            enabled={config.pet_birthday_enabled}
            onToggle={(v) => update("pet_birthday_enabled", v)}
          >
            <div className="space-y-4">
              <InputField label="Objet de l'email" value={config.pet_birthday_subject}
                onChange={(v) => update("pet_birthday_subject", v)} />
              <TextareaField label="Message" value={config.pet_birthday_message}
                onChange={(v) => update("pet_birthday_message", v)} />
              <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
                Variables disponibles : <code>{"{firstName}"}</code>, <code>{"{petName}"}</code>,
                {" "}<code>{"{shopName}"}</code>, <code>{"{petAge}"}</code> (âge en années)
              </div>
              <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#FFFBEB", color: "#92610A", border: "1px solid #FDE68A" }}>
                Les animaux dont la date de naissance est inconnue ou renseignée il y a plus de 11 ans ne reçoivent pas cet email.
              </div>
            </div>
          </AutomationBlock>
        </>
      )}

      {/* Programme parrainage clients */}
      {shopType === "grooming" && (
        <div className="rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <div className="flex items-center gap-3 px-5 py-4 cursor-pointer"
            onClick={() => setReferral(r => ({ ...r, referral_enabled: !r.referral_enabled }))}
            style={{ borderBottom: referral.referral_enabled ? "1px solid #E5E5EA" : undefined }}>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ background: "#FFF0F6", color: "#EC4899" }}>
              <Share2 className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Programme parrainage clients</p>
              <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>
                Vos clients recommandent votre salon à leurs amis — tout le monde gagne
              </p>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setReferral(r => ({ ...r, referral_enabled: !r.referral_enabled })); }} className="shrink-0">
              {referral.referral_enabled
                ? <ToggleRight className="h-7 w-7" style={{ color: "#22C55E" }} />
                : <ToggleLeft className="h-7 w-7" style={{ color: "#C7C7CC" }} />}
            </button>
          </div>
          {referral.referral_enabled && (
            <div className="px-5 py-4 space-y-4">
              <InputField
                label="Récompense pour le parrain (votre client)"
                value={referral.referral_referrer_reward}
                onChange={(v) => setReferral(r => ({ ...r, referral_referrer_reward: v }))}
                placeholder="Ex : -10% sur son prochain toilettage"
              />
              <InputField
                label="Récompense pour le filleul (le nouvel ami)"
                value={referral.referral_referee_reward}
                onChange={(v) => setReferral(r => ({ ...r, referral_referee_reward: v }))}
                placeholder="Ex : 5€ offerts sur le premier toilettage"
              />
              <p className="text-[11px]" style={{ color: T.textTer }}>
                Utilisez le bouton <strong>Sauvegarder</strong> en haut pour enregistrer.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Info */}
      <div className="rounded-2xl px-4 py-3 flex items-start gap-2.5"
        style={{ background: T.accentLight, border: "1px solid #C7CCFF" }}>
        <Bot className="h-4 w-4 shrink-0 mt-0.5" style={{ color: T.accent }} />
        <p className="text-xs leading-relaxed" style={{ color: "#3730A3" }}>
          Les messages partent à 10h du matin. Chaque client(e) ne reçoit le message "absence" qu'une fois par période. Les anniversaires sont envoyés une fois par an. Les notifications s'affichent sur les téléphones des client(e)s qui ont leur wallet ou l'appli installée.
        </p>
      </div>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatChip({ icon, iconBg, iconColor, value, label }: {
  icon: React.ReactNode; iconBg: string; iconColor: string; value: number; label: string;
}) {
  return (
    <div className="rounded-2xl p-3" style={{ background: "#FFFFFF", border: `1px solid ${T.border}` }}>
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ background: iconBg, color: iconColor }}>
          {icon}
        </div>
        <div>
          <p className="text-lg font-black tabular-nums leading-none" style={{ color: T.text }}>{value}</p>
          <p className="mt-0.5 text-[10px] leading-tight" style={{ color: T.textQ }}>{label}</p>
        </div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
        style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
      />
    </div>
  );
}

function TextareaField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        {label}
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
        style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }}
      />
    </div>
  );
}

function AutomationBlock({
  icon, iconBg, iconColor, title, description, enabled, onToggle, children,
}: {
  icon: React.ReactNode; iconBg: string; iconColor: string; title: string;
  description: string; enabled: boolean; onToggle: (v: boolean) => void; children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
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
        <button onClick={(e) => { e.stopPropagation(); onToggle(!enabled); }} className="shrink-0">
          {enabled
            ? <ToggleRight className="h-7 w-7" style={{ color: "#22C55E" }} />
            : <ToggleLeft className="h-7 w-7" style={{ color: "#C7C7CC" }} />
          }
        </button>
      </div>
      {enabled && <div className="px-5 py-4">{children}</div>}
    </div>
  );
}
