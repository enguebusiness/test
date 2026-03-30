"use client";

import { useState, useEffect, useTransition } from "react";
import {
  Bot, RefreshCw, Cake, ToggleLeft, ToggleRight, Save,
  Mail, Bell, Scissors, ShoppingBag, Share2, PawPrint,
  Users, ChevronDown, ChevronUp, Sparkles, TrendingUp, Trophy, Gift, Send,
} from "lucide-react";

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
  loyalty_milestone_enabled: boolean;
  loyalty_milestone_visits: number;
  loyalty_milestone_subject: string;
  loyalty_milestone_message: string;
  reward_unlocked_enabled: boolean;
  reward_unlocked_subject: string;
  reward_unlocked_message: string;
}

interface Stats {
  inactiveCount: number;
  withBirthdateCount: number;
  pushSegmentCount: number;
  reengagementSentMonth: number;
  birthdaySentYear: number;
  rewardUnlockedSentMonth: number;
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
  loyalty_milestone_enabled: false,
  loyalty_milestone_visits: 10,
  loyalty_milestone_subject: "Félicitations — {visits} passages ! 🎉",
  loyalty_milestone_message: "Bonjour {firstName}, vous venez d'atteindre {visits} passages chez {shopName}. Merci pour votre fidélité !",
  reward_unlocked_enabled: false,
  reward_unlocked_subject: "Votre récompense vous attend ! 🎁",
  reward_unlocked_message: "Bonjour {firstName}, votre carte de fidélité chez {shopName} est complète. Votre récompense vous attend en boutique !",
};

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  border: "#E5E5EA", bg: "#F8F9FA",
};

// ─── Channel picker ───────────────────────────────────────────────────────────

function ChannelPicker({
  value, onChange, emailCount, pushCount,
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
          const sub = ch === "email"
            ? `${emailCount} client(e)s`
            : pushCount === 0 ? "Aucune notification activée" : `${pushCount} avec notif`;
          const Icon = ch === "email" ? Mail : Bell;
          return (
            <button key={ch} onClick={() => onChange(ch)}
              className="flex flex-col items-start gap-1 rounded-xl p-3 text-left transition-all"
              style={{
                background: active ? T.accentLight : T.bg,
                border: `1.5px solid ${active ? T.accent : T.border}`,
                opacity: ch === "push" && pushCount === 0 ? 0.5 : 1,
              }}
              disabled={ch === "push" && pushCount === 0}>
              <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" style={{ color: active ? T.accent : T.textTer }} />
                <span className="text-xs font-bold" style={{ color: active ? T.accent : T.text }}>
                  {ch === "email" ? "Email" : "Notification push"}
                </span>
              </div>
              <span className="text-[10px]" style={{ color: active ? "#3730A3" : T.textQ }}>{sub}</span>
            </button>
          );
        })}
      </div>
      {value === "push" && pushCount > 0 && (
        <p className="mt-1.5 text-[10px]" style={{ color: T.textTer }}>
          Envoyé aux client(e)s qui ont activé les notifications (wallet ou application).
        </p>
      )}
    </div>
  );
}

// ─── Automation block ─────────────────────────────────────────────────────────

function AutomationBlock({
  icon, iconBg, iconColor, title, description, enabled, onToggle,
  audienceLabel, recommended,
  howItWorks,
  sentCount, sentLabel,
  children,
}: {
  icon: React.ReactNode; iconBg: string; iconColor: string;
  title: string; description: string;
  enabled: boolean; onToggle: (v: boolean) => void;
  audienceLabel?: string;
  recommended?: boolean;
  howItWorks?: { trigger: string; who: string; what: string };
  sentCount?: number;
  sentLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl overflow-hidden transition-all"
      style={{
        background: "#FFFFFF",
        border: enabled ? `1.5px solid ${T.accent}` : "1px solid #E5E5EA",
        boxShadow: enabled ? "0 0 0 4px #EEF0FF" : undefined,
      }}>
      {/* Header row */}
      <div className="flex items-center gap-3 px-5 py-4 cursor-pointer"
        onClick={() => onToggle(!enabled)}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: enabled ? iconBg : "#F2F2F7", color: enabled ? iconColor : "#AEAEB2", transition: "all .2s" }}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold" style={{ color: enabled ? T.text : T.textSec }}>{title}</p>
            {recommended && !enabled && (
              <span className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                style={{ background: "#FFF9E6", color: "#92610A" }}>
                Conseillé
              </span>
            )}
            {enabled && (
              <span className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                style={{ background: "#E8FAF0", color: "#15803D" }}>
                Actif
              </span>
            )}
            {enabled && sentCount !== undefined && sentCount > 0 && (
              <span className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                style={{ background: "#F2F2F7", color: T.textTer }}>
                {sentCount} {sentLabel ?? "envois ce mois"}
              </span>
            )}
          </div>
          <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{description}</p>
          {audienceLabel && (
            <p className="mt-1 text-[10px] font-semibold" style={{ color: enabled ? T.accent : T.textQ }}>
              {audienceLabel}
            </p>
          )}
        </div>
        <button onClick={(e) => { e.stopPropagation(); onToggle(!enabled); }} className="shrink-0 ml-1">
          {enabled
            ? <ToggleRight className="h-7 w-7" style={{ color: "#22C55E" }} />
            : <ToggleLeft className="h-7 w-7" style={{ color: "#C7C7CC" }} />
          }
        </button>
      </div>

      {/* How it works — always visible */}
      {howItWorks && (
        <div className="mx-5 mb-4 grid grid-cols-3 rounded-2xl overflow-hidden"
          style={{ border: "1px solid #F2F2F7" }}>
          {[
            { emoji: "⚡", label: "Déclencheur", value: howItWorks.trigger },
            { emoji: "👥", label: "Qui reçoit ?", value: howItWorks.who },
            { emoji: "📨", label: "Ce qui est envoyé", value: howItWorks.what },
          ].map((item, i) => (
            <div key={i} className="px-3 py-2.5" style={{ borderLeft: i > 0 ? "1px solid #F2F2F7" : undefined, background: "#FAFAFA" }}>
              <p className="text-[9px] font-bold uppercase tracking-widest mb-1" style={{ color: T.textQ }}>
                {item.emoji} {item.label}
              </p>
              <p className="text-[11px] leading-tight font-medium" style={{ color: T.textSec }}>{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Settings — only when enabled */}
      {enabled && (
        <div className="px-5 pb-5 space-y-4" style={{ borderTop: "1px solid #F2F2F7", paddingTop: 16 }}>
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Input / Textarea ─────────────────────────────────────────────────────────

function InputField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        {label}
      </label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full rounded-xl px-3 py-2.5 text-sm outline-none"
        style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }} />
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
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3}
        className="w-full resize-none rounded-xl px-3 py-2.5 text-sm outline-none"
        style={{ background: "#FFFFFF", border: `1px solid ${T.border}`, color: T.text }} />
    </div>
  );
}

// ─── Variant chips ────────────────────────────────────────────────────────────

type EmailVariant = { label: string; subject: string; message: string };

const REENGAGEMENT_VARIANTS: EmailVariant[] = [
  { label: "Chaleureux", subject: "Vous nous manquez ! 💛", message: "Cela fait un moment que vous n'êtes pas passé(e) nous voir. On a hâte de vous retrouver chez {shopName} !" },
  { label: "Bref & direct", subject: "Un signe de vie ? 👋", message: "On ne vous a pas vu depuis un moment — votre place vous attend chez {shopName} !" },
  { label: "Offre spéciale", subject: "Un cadeau vous attend ✨", message: "Pour marquer votre retour chez {shopName}, nous avons une petite surprise pour vous. À très bientôt !" },
];
const BIRTHDAY_VARIANTS: EmailVariant[] = [
  { label: "Classique", subject: "Joyeux anniversaire {firstName} ! 🎂", message: "Toute l'équipe {shopName} vous souhaite un très joyeux anniversaire. Un cadeau vous attend en boutique !" },
  { label: "Surprise", subject: "On a pensé à vous aujourd'hui 🎁", message: "Bonjour {firstName}, c'est votre jour ! Passez nous voir — on a une petite surprise pour vous chez {shopName}." },
  { label: "Chaleureux", subject: "Bonne fête {firstName} ✨", message: "Bonjour {firstName}, toute l'équipe de {shopName} vous souhaite une journée magnifique. Merci d'être parmi nos fidèles client(e)s." },
];
const MILESTONE_VARIANTS: EmailVariant[] = [
  { label: "Célébration", subject: "Félicitations — {visits} passages ! 🎉", message: "Bonjour {firstName}, vous venez d'atteindre {visits} passages chez {shopName}. Merci infiniment pour votre fidélité !" },
  { label: "Exclusivité", subject: "{visits} passages — vous faites partie du club ⭐", message: "Bonjour {firstName}, {visits} visites chez {shopName}, c'est exceptionnel ! Vous faites partie de nos client(e)s les plus fidèles." },
  { label: "Simple & sincère", subject: "Merci pour vos {visits} passages 🙏", message: "Bonjour {firstName}, un grand merci pour votre confiance. {visits} passages chez {shopName}, ça compte énormément pour nous." },
];
const REWARD_VARIANTS: EmailVariant[] = [
  { label: "Annonce", subject: "Votre récompense vous attend ! 🎁", message: "Bonjour {firstName}, votre carte de fidélité chez {shopName} est complète. Votre récompense vous attend en boutique !" },
  { label: "Bravo !", subject: "Bravo {firstName} ! Carte complète 🥳", message: "Votre programme fidélité porte ses fruits ! Une récompense exclusive vous attend chez {shopName}. Venez la récupérer !" },
  { label: "Mérité", subject: "C'est mérité {firstName} ! ✨", message: "Bonjour {firstName}, votre fidélité chez {shopName} est récompensée. Un cadeau vous attend — il n'y a plus qu'à venir le chercher !" },
];
const POST_SESSION_VARIANTS: EmailVariant[] = [
  { label: "Classique", subject: "Le compte-rendu de {petName} ✨", message: "Bonjour {firstName}, voici le compte-rendu de la séance de {petName} chez {shopName}. {recommendations}" },
  { label: "Chaleureux", subject: "{petName} a été parfait(e) aujourd'hui 🐾", message: "Bonjour {firstName}, {petName} s'est très bien comporté(e) aujourd'hui. Voici notre bilan et nos recommandations. À très bientôt chez {shopName} !" },
  { label: "Professionnel", subject: "Compte-rendu séance — {petName} chez {shopName}", message: "Bonjour {firstName}, merci de votre confiance. Retrouvez ci-dessous le bilan de la séance de {petName}. {recommendations}" },
];
const CONSUMABLE_VARIANTS: EmailVariant[] = [
  { label: "Rappel doux", subject: "Il est peut-être temps de racheter votre produit", message: "Bonjour {firstName}, le produit recommandé pour {petName} est peut-être bientôt épuisé. N'hésitez pas à passer nous voir !" },
  { label: "Direct", subject: "Votre produit pour {petName} arrive bientôt à épuisement 🛍️", message: "Bonjour {firstName}, lors de la dernière séance de {petName} nous vous avions recommandé un produit — il est peut-être temps de renouveler !" },
  { label: "Fidélité", subject: "Un petit rappel pour {petName} ✨", message: "Bonjour {firstName}, lors de la dernière visite de {petName} chez {shopName} nous vous avions fait une recommandation produit. Besoin d'en racheter ? On vous attend !" },
];
const PET_BIRTHDAY_VARIANTS: EmailVariant[] = [
  { label: "Classique", subject: "Joyeux anniversaire {petName} ! 🐾", message: "Bonjour {firstName}, aujourd'hui c'est l'anniversaire de {petName} ! Toute l'équipe lui souhaite une belle journée. Un petit cadeau l'attend à sa prochaine séance chez {shopName}." },
  { label: "Festif", subject: "{petName} fête son anniversaire aujourd'hui 🎂", message: "Bonjour {firstName}, c'est le grand jour pour {petName} ! Toute l'équipe de {shopName} lui souhaite un joyeux anniversaire. À très bientôt pour une séance spéciale !" },
  { label: "Affectueux", subject: "Bon anniversaire {petName} 🎉", message: "Bonjour {firstName}, on pense à {petName} aujourd'hui pour son anniversaire ! Toute l'équipe de {shopName} lui envoie plein d'amour. On vous attend très vite !" },
];

function VariantChips({ variants, onSelect }: {
  variants: EmailVariant[];
  onSelect: (v: EmailVariant) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        Modèles prêts à l'emploi
      </label>
      <div className="flex flex-wrap gap-2">
        {variants.map((v, i) => (
          <button key={i} onClick={() => onSelect(v)} type="button"
            className="rounded-full px-3 py-1 text-[11px] font-semibold transition-all hover:opacity-80"
            style={{ background: "#EEF0FF", color: T.accent, border: "1px solid #C7CCFF" }}>
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Email preview ────────────────────────────────────────────────────────────

function buildEmailPreviewHtml(opts: {
  shopName: string; subject: string; message: string;
  type?: string; visits?: number;
}): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fn = "Marie";
  const resolve = (s: string) => esc(s
    .replace(/\{firstName\}/g, fn)
    .replace(/\{shopName\}/g, opts.shopName || "Votre boutique")
    .replace(/\{visits\}/g, String(opts.visits ?? 10))
    .replace(/\{petName\}/g, "Luna")
    .replace(/\{petAge\}/g, "3")
    .replace(/\{recommendations\}/g, "Shampoing doux recommandé — disponible en boutique."));
  let extra = "";
  if (opts.type === "reward_unlocked") {
    extra = `<div style="margin:14px 0 0;background:#FFF9E6;border:1.5px solid #FDE68A;border-radius:12px;padding:12px 16px;text-align:center"><p style="font-size:18px;font-weight:900;color:#92610A;margin:0">🎁 Votre récompense</p><p style="font-size:10px;color:#B07A20;margin-top:3px">À présenter en boutique</p></div>`;
  } else if (opts.type === "loyalty_milestone") {
    extra = `<span style="display:inline-block;margin:12px 0 0;background:#E8FAF0;color:#15803D;padding:6px 14px;border-radius:50px;font-weight:700;font-size:12px">⭐ Merci pour votre fidélité !</span>`;
  } else if (opts.type === "birthday") {
    extra = `<div style="margin:12px 0 0;text-align:center;font-size:26px">🎂🎉</div>`;
  }
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F2F2F7;margin:0;padding:14px}</style></head><body><div style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.08)"><div style="background:#5865F2;padding:16px 20px 12px"><p style="color:rgba(255,255,255,.6);font-size:8px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:0 0 3px">Programme fidélité</p><div style="display:flex;align-items:center;gap:5px"><div style="width:5px;height:5px;background:#fff;border-radius:50%"></div><p style="color:#fff;font-size:13px;font-weight:800;margin:0">${esc(opts.shopName || "Votre boutique")}</p></div></div><div style="padding:18px 20px"><p style="font-size:11px;color:#8E8E93;margin:0 0 8px">Bonjour ${fn},</p><p style="font-size:15px;font-weight:800;color:#1C1C1E;margin:0 0 7px;line-height:1.3">${resolve(opts.subject)}</p><p style="font-size:11px;line-height:18px;color:#48484A;margin:0">${resolve(opts.message).replace(/\n/g, "<br>")}</p>${extra}</div><div style="height:1px;background:#F2F2F7"></div><div style="padding:10px 20px;font-size:8px;color:#AEAEB2">Programme de fidélité <strong>${esc(opts.shopName || "Votre boutique")}</strong></div></div></body></html>`;
}

function EmailPreview({ shopName, subject, message, type, visits }: {
  shopName: string; subject: string; message: string; type?: string; visits?: number;
}) {
  const html = buildEmailPreviewHtml({ shopName, subject, message, type, visits });
  return (
    <div>
      <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
        Aperçu du rendu email
      </label>
      <div style={{ height: 290, overflow: "hidden", borderRadius: 14, border: "1px solid #E5E5EA", position: "relative" }}>
        <iframe
          srcDoc={html}
          style={{ position: "absolute", top: 0, left: 0, width: "154%", height: "154%", border: "none", transformOrigin: "top left", transform: "scale(0.65)" }}
          sandbox="allow-same-origin"
          title="Aperçu email"
        />
      </div>
    </div>
  );
}

// ─── Test button ──────────────────────────────────────────────────────────────

function TestButton({ type, subject, message, visits }: {
  type: string; subject: string; message: string; visits?: number;
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const handleTest = async () => {
    setStatus("sending");
    try {
      const res = await fetch("/api/admin/automations/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, message, visits }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch { setStatus("error"); }
    setTimeout(() => setStatus("idle"), 3000);
  };
  return (
    <button onClick={handleTest} disabled={status === "sending"} type="button"
      className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all disabled:opacity-60"
      style={{
        background: status === "done" ? "#E8FAF0" : status === "error" ? "#FFF0F0" : "#F2F2F7",
        color: status === "done" ? "#15803D" : status === "error" ? "#DC2626" : T.textTer,
      }}>
      <Send className="h-3 w-3" />
      {status === "idle" && "M'envoyer un test"}
      {status === "sending" && "Envoi…"}
      {status === "done" && "Envoyé sur votre email ✓"}
      {status === "error" && "Erreur d'envoi"}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AutomationsPage() {
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState<Stats>({ inactiveCount: 0, withBirthdateCount: 0, pushSegmentCount: 0, reengagementSentMonth: 0, birthdaySentYear: 0, rewardUnlockedSentMonth: 0 });
  const [shopType, setShopType] = useState<string>("retail");
  const [shopName, setShopName] = useState<string>("Votre boutique");
  const [referral, setReferral] = useState<ReferralConfig>({ referral_enabled: false, referral_referrer_reward: "", referral_referee_reward: "" });
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/admin/automations")
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setConfig({ ...DEFAULT_CONFIG, ...data.config });
        if (data.stats)  setStats(data.stats);
        if (data.shopType) setShopType(data.shopType);
        if (data.shopName) setShopName(data.shopName);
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
        calls.push(fetch("/api/admin/shop-settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            referralEnabled: referral.referral_enabled,
            referralReferrerReward: referral.referral_referrer_reward,
            referralRefereeReward: referral.referral_referee_reward,
          }),
        }));
      }
      const results = await Promise.all(calls);
      if (results.every(r => r.ok)) setSaved(true);
    });
  };

  const update = (key: keyof AutomationConfig, value: string | number | boolean) => {
    setSaved(false);
    setConfig((c) => ({ ...c, [key]: value }));
  };

  const activeCount = [
    config.reengagement_enabled, config.birthday_enabled,
    config.loyalty_milestone_enabled, config.reward_unlocked_enabled,
    ...(shopType === "grooming" ? [config.post_session_enabled, config.consumable_enabled, config.pet_birthday_enabled, referral.referral_enabled] : []),
  ].filter(Boolean).length;

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-3xl" style={{ background: "#F2F2F7" }} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black" style={{ color: T.text, letterSpacing: "-0.03em" }}>
            Pilote automatique
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
            Activez une fois — Récurrence envoie les messages à votre place
          </p>
        </div>
        <button onClick={handleSave} disabled={isPending}
          className="shrink-0 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold disabled:opacity-60 transition-all"
          style={{ background: saved ? "#E8FAF0" : T.accentLight, color: saved ? "#15803D" : T.accent }}>
          <Save className="h-4 w-4" />
          {isPending ? "Sauvegarde…" : saved ? "Sauvegardé ✓" : "Sauvegarder"}
        </button>
      </div>

      {/* Impact summary */}
      <div className="rounded-2xl p-4 grid grid-cols-3 divide-x divide-[#F2F2F7]"
        style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        {[
          {
            icon: <RefreshCw className="h-4 w-4" />,
            iconBg: "#FFF9E6", iconColor: "#F59E0B",
            value: stats.inactiveCount,
            label: "clients à relancer",
            hint: stats.inactiveCount === 0 ? "Aucun inactif" : `+30j sans visite`,
          },
          {
            icon: <Cake className="h-4 w-4" />,
            iconBg: "#FFF0F6", iconColor: "#EC4899",
            value: stats.withBirthdateCount,
            label: "anniversaires",
            hint: stats.withBirthdateCount === 0 ? "Collectez les dates" : "dans la base",
          },
          {
            icon: <Bell className="h-4 w-4" />,
            iconBg: T.accentLight, iconColor: T.accent,
            value: stats.pushSegmentCount,
            label: "notifs actives",
            hint: stats.pushSegmentCount === 0 ? "Wallet ou app" : "reçoivent les push",
          },
        ].map((s, i) => (
          <div key={i} className="flex items-center gap-3 px-4 first:pl-0 last:pr-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{ background: s.iconBg, color: s.iconColor }}>
              {s.icon}
            </div>
            <div>
              <p className="text-xl font-black tabular-nums leading-none" style={{ color: T.text }}>{s.value}</p>
              <p className="text-[10px] leading-tight mt-0.5" style={{ color: T.textQ }}>{s.label}</p>
              <p className="text-[9px] leading-tight" style={{ color: s.value > 0 ? "#34C759" : T.textQ }}>{s.hint}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Active count banner */}
      {activeCount === 0 ? (
        <div className="rounded-2xl px-4 py-3 flex items-center gap-3"
          style={{ background: "#FFFBEB", border: "1px solid #FDE68A" }}>
          <Sparkles className="h-4 w-4 shrink-0" style={{ color: "#F59E0B" }} />
          <p className="text-xs leading-snug" style={{ color: "#92610A" }}>
            <strong>Aucune automatisation active.</strong> Activez-en au moins une — ça prend 30 secondes et tourne ensuite tout seul.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl px-4 py-3 flex items-center gap-3"
          style={{ background: "#E8FAF0", border: "1px solid #A8E6BC" }}>
          <TrendingUp className="h-4 w-4 shrink-0" style={{ color: "#15803D" }} />
          <p className="text-xs leading-snug" style={{ color: "#15803D" }}>
            <strong>{activeCount} automatisation{activeCount > 1 ? "s" : ""} active{activeCount > 1 ? "s" : ""}.</strong>{" "}
            Récurrence envoie les messages à votre place, 7j/7.
          </p>
        </div>
      )}

      {/* Re-engagement */}
      <AutomationBlock
        icon={<RefreshCw className="h-5 w-5" />}
        iconBg="#FFF9E6" iconColor="#F59E0B"
        title="Rappeler les client(e)s perdu(e)s"
        description={`Message automatique après ${config.reengagement_days} jours sans visite`}
        enabled={config.reengagement_enabled}
        onToggle={(v) => update("reengagement_enabled", v)}
        recommended
        audienceLabel={stats.inactiveCount > 0 ? `${stats.inactiveCount} client(e)s concerné(e)s aujourd'hui` : "Aucun client inactif pour l'instant"}
        howItWorks={{
          trigger: `Client absent depuis ${config.reengagement_days} jours`,
          who: "Vos client(e)s inactifs — opt-in, non désinscrits",
          what: config.reengagement_channel === "email" ? "Un email personnalisé avec votre message" : "Une notification push sur leur téléphone",
        }}
        sentCount={stats.reengagementSentMonth}
        sentLabel="envois ce mois"
      >
        <div className="space-y-4">
          <ChannelPicker value={config.reengagement_channel}
            onChange={(v) => update("reengagement_channel", v)}
            emailCount={stats.inactiveCount}
            pushCount={Math.min(stats.pushSegmentCount, stats.inactiveCount)} />
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
              Contacter après combien de jours d'absence ?
            </label>
            <div className="flex items-center gap-3">
              <input type="range" min={7} max={90} step={1}
                value={config.reengagement_days}
                onChange={(e) => update("reengagement_days", Number(e.target.value))}
                className="flex-1" style={{ accentColor: "#F59E0B" }} />
              <span className="w-16 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                style={{ background: "#FFF9E6", color: "#92610A" }}>
                {config.reengagement_days}j
              </span>
            </div>
          </div>
          {config.reengagement_channel === "email" && (
            <>
              <VariantChips variants={REENGAGEMENT_VARIANTS} onSelect={(v) => { update("reengagement_subject", v.subject); update("reengagement_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.reengagement_subject}
                onChange={(v) => update("reengagement_subject", v)} />
              <TextareaField label="Message" value={config.reengagement_message}
                onChange={(v) => update("reengagement_message", v)} />
              <EmailPreview shopName={shopName} subject={config.reengagement_subject} message={config.reengagement_message} type="reengagement" />
            </>
          )}
          {config.reengagement_channel === "push" && (
            <InputField label="Texte de la notification" value={config.reengagement_message}
              onChange={(v) => update("reengagement_message", v)}
              placeholder="Votre message push (court, 80 car. max)" />
          )}
          <div className="flex items-center justify-end pt-1">
            <TestButton type="reengagement" subject={config.reengagement_subject} message={config.reengagement_message} />
          </div>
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
        recommended
        audienceLabel={
          stats.withBirthdateCount > 0
            ? `${stats.withBirthdateCount} client(e)s avec une date d'anniversaire`
            : "Renseignez les anniversaires dans les fiches clients"
        }
        howItWorks={{
          trigger: "Le jour de l'anniversaire du/de la client(e), à 10h",
          who: "Client(e)s dont vous avez la date de naissance",
          what: config.birthday_channel === "email" ? "Un email de vœux avec votre message" : "Une notification push de vœux",
        }}
        sentCount={stats.birthdaySentYear}
        sentLabel="envois cette année"
      >
        <div className="space-y-4">
          <ChannelPicker value={config.birthday_channel}
            onChange={(v) => update("birthday_channel", v)}
            emailCount={stats.withBirthdateCount}
            pushCount={Math.min(stats.pushSegmentCount, stats.withBirthdateCount)} />
          {config.birthday_channel === "email" && (
            <>
              <VariantChips variants={BIRTHDAY_VARIANTS} onSelect={(v) => { update("birthday_subject", v.subject); update("birthday_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.birthday_subject}
                onChange={(v) => update("birthday_subject", v)} />
              <TextareaField label="Message" value={config.birthday_message}
                onChange={(v) => update("birthday_message", v)} />
              <EmailPreview shopName={shopName} subject={config.birthday_subject} message={config.birthday_message} type="birthday" />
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
          <div className="flex items-center justify-end pt-1">
            <TestButton type="birthday" subject={config.birthday_subject} message={config.birthday_message} />
          </div>
        </div>
      </AutomationBlock>

      {/* Grooming-specific */}
      {shopType === "grooming" && (
        <>
          <div className="pt-1">
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
              Toilettage — automatisations spécifiques
            </p>
          </div>

          {/* Post-session */}
          <AutomationBlock
            icon={<Scissors className="h-5 w-5" />}
            iconBg="#E8F8EE" iconColor="#1A7F3C"
            title="Compte-rendu après séance"
            description={`Email ${config.post_session_delay_hours}h après la séance — avec photo et produits recommandés`}
            enabled={config.post_session_enabled}
            onToggle={(v) => update("post_session_enabled", v)}
            recommended
            audienceLabel="Envoyé automatiquement après chaque séance terminée"
            howItWorks={{
              trigger: `Séance marquée "terminée" dans le planning`,
              who: "Le/la propriétaire de l'animal — par email",
              what: `Compte-rendu complet : photo, produits conseillés, prochain RDV — envoyé ${config.post_session_delay_hours}h après`,
            }}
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
                    className="flex-1" style={{ accentColor: "#1A7F3C" }} />
                  <span className="w-16 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                    style={{ background: "#E8F8EE", color: "#1A7F3C" }}>
                    {config.post_session_delay_hours}h
                  </span>
                </div>
              </div>
              <VariantChips variants={POST_SESSION_VARIANTS} onSelect={(v) => { update("post_session_subject", v.subject); update("post_session_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.post_session_subject}
                onChange={(v) => update("post_session_subject", v)} />
              <TextareaField label="Message" value={config.post_session_message}
                onChange={(v) => update("post_session_message", v)} />
              <EmailPreview shopName={shopName} subject={config.post_session_subject} message={config.post_session_message} />
              <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
                Variables : <code>{"{firstName}"}</code>, <code>{"{petName}"}</code>,
                {" "}<code>{"{shopName}"}</code>, <code>{"{recommendations}"}</code>
              </div>
              <div className="flex items-center justify-end">
                <TestButton type="post_session" subject={config.post_session_subject} message={config.post_session_message} />
              </div>
            </div>
          </AutomationBlock>

          {/* Consumable */}
          <AutomationBlock
            icon={<ShoppingBag className="h-5 w-5" />}
            iconBg="#FFF3E0" iconColor="#FF9500"
            title="Rappel consommable produit"
            description={`Email ${config.consumable_delay_days}j après la recommandation lors de la séance`}
            enabled={config.consumable_enabled}
            onToggle={(v) => update("consumable_enabled", v)}
            audienceLabel="Déclenché quand un produit est recommandé en compte-rendu"
            howItWorks={{
              trigger: `Vous recommandez un produit dans le compte-rendu`,
              who: "Le/la propriétaire concerné(e) — par email",
              what: `Rappel ${config.consumable_delay_days}j plus tard : "votre produit est peut-être épuisé"`,
            }}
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
                    className="flex-1" style={{ accentColor: "#FF9500" }} />
                  <span className="w-20 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                    style={{ background: "#FFF3E0", color: "#92610A" }}>
                    {config.consumable_delay_days}j
                  </span>
                </div>
              </div>
              <VariantChips variants={CONSUMABLE_VARIANTS} onSelect={(v) => { update("consumable_subject", v.subject); update("consumable_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.consumable_subject}
                onChange={(v) => update("consumable_subject", v)} />
              <TextareaField label="Message" value={config.consumable_message}
                onChange={(v) => update("consumable_message", v)} />
              <EmailPreview shopName={shopName} subject={config.consumable_subject} message={config.consumable_message} />
              <div className="flex items-center justify-end">
                <TestButton type="consumable" subject={config.consumable_subject} message={config.consumable_message} />
              </div>
            </div>
          </AutomationBlock>

          {/* Pet birthday */}
          <AutomationBlock
            icon={<PawPrint className="h-5 w-5" />}
            iconBg="#FFF0F6" iconColor="#EC4899"
            title="Anniversaire de l'animal"
            description="Email le jour J — uniquement si l'animal a moins de 11 ans"
            enabled={config.pet_birthday_enabled}
            onToggle={(v) => update("pet_birthday_enabled", v)}
            audienceLabel="Renseignez la date de naissance dans les fiches animaux"
            howItWorks={{
              trigger: "Le jour de l'anniversaire de l'animal, à 10h",
              who: "Le/la propriétaire — si l'animal a une date de naissance renseignée",
              what: "Un email de vœux au nom de votre salon — crée un lien affectif fort",
            }}
          >
            <div className="space-y-4">
              <VariantChips variants={PET_BIRTHDAY_VARIANTS} onSelect={(v) => { update("pet_birthday_subject", v.subject); update("pet_birthday_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.pet_birthday_subject}
                onChange={(v) => update("pet_birthday_subject", v)} />
              <TextareaField label="Message" value={config.pet_birthday_message}
                onChange={(v) => update("pet_birthday_message", v)} />
              <EmailPreview shopName={shopName} subject={config.pet_birthday_subject} message={config.pet_birthday_message} type="birthday" />
              <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
                Variables : <code>{"{firstName}"}</code>, <code>{"{petName}"}</code>,
                {" "}<code>{"{shopName}"}</code>, <code>{"{petAge}"}</code>
              </div>
              <div className="rounded-xl px-3 py-2.5 text-xs"
                style={{ background: "#FFFBEB", color: "#92610A", border: "1px solid #FDE68A" }}>
                Les animaux sans date de naissance ou de plus de 11 ans ne reçoivent pas cet email.
              </div>
              <div className="flex items-center justify-end">
                <TestButton type="pet_birthday" subject={config.pet_birthday_subject} message={config.pet_birthday_message} />
              </div>
            </div>
          </AutomationBlock>

          {/* Referral */}
          <div className="rounded-3xl overflow-hidden transition-all"
            style={{
              background: "#FFFFFF",
              border: referral.referral_enabled ? `1.5px solid ${T.accent}` : "1px solid #E5E5EA",
              boxShadow: referral.referral_enabled ? "0 0 0 4px #EEF0FF" : undefined,
            }}>
            <div className="flex items-center gap-3 px-5 py-4 cursor-pointer"
              onClick={() => setReferral(r => ({ ...r, referral_enabled: !r.referral_enabled }))}
              style={{ borderBottom: referral.referral_enabled ? "1px solid #F2F2F7" : undefined }}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all"
                style={{ background: referral.referral_enabled ? "#FFF0F6" : "#F2F2F7", color: referral.referral_enabled ? "#EC4899" : "#AEAEB2" }}>
                <Share2 className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold" style={{ color: referral.referral_enabled ? T.text : T.textSec }}>
                    Programme parrainage clients
                  </p>
                  {referral.referral_enabled && (
                    <span className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                      style={{ background: "#E8FAF0", color: "#15803D" }}>Actif</span>
                  )}
                </div>
                <p className="text-xs mt-0.5" style={{ color: T.textTer }}>
                  Vos clients recommandent votre salon à leurs amis — tout le monde gagne
                </p>
                <p className="mt-1 text-[10px] font-semibold" style={{ color: referral.referral_enabled ? T.accent : T.textQ }}>
                  Lien de parrainage partageable depuis la fiche client
                </p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); setReferral(r => ({ ...r, referral_enabled: !r.referral_enabled })); }}
                className="shrink-0 ml-1">
                {referral.referral_enabled
                  ? <ToggleRight className="h-7 w-7" style={{ color: "#22C55E" }} />
                  : <ToggleLeft className="h-7 w-7" style={{ color: "#C7C7CC" }} />}
              </button>
            </div>
            {/* How referral works — always visible */}
            <div className="mx-5 mb-4 grid grid-cols-3 rounded-2xl overflow-hidden"
              style={{ border: "1px solid #F2F2F7" }}>
              {[
                { emoji: "⚡", label: "Déclencheur", value: "Votre client partage son lien unique" },
                { emoji: "👥", label: "Qui reçoit ?", value: "Le parrain + le filleul (nouvel ami)" },
                { emoji: "🎁", label: "Ce qui se passe", value: "Chacun reçoit la récompense que vous définissez" },
              ].map((item, i) => (
                <div key={i} className="px-3 py-2.5" style={{ borderLeft: i > 0 ? "1px solid #F2F2F7" : undefined, background: "#FAFAFA" }}>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-1" style={{ color: T.textQ }}>
                    {item.emoji} {item.label}
                  </p>
                  <p className="text-[11px] leading-tight font-medium" style={{ color: T.textSec }}>{item.value}</p>
                </div>
              ))}
            </div>

            {referral.referral_enabled && (
              <div className="px-5 pb-5 space-y-4" style={{ borderTop: "1px solid #F2F2F7", paddingTop: 16 }}>
                <InputField label="Récompense pour le parrain (votre client)"
                  value={referral.referral_referrer_reward}
                  onChange={(v) => setReferral(r => ({ ...r, referral_referrer_reward: v }))}
                  placeholder="Ex : -10% sur son prochain toilettage" />
                <InputField label="Récompense pour le filleul (le nouvel ami)"
                  value={referral.referral_referee_reward}
                  onChange={(v) => setReferral(r => ({ ...r, referral_referee_reward: v }))}
                  placeholder="Ex : 5€ offerts sur le premier toilettage" />
                <p className="text-[11px]" style={{ color: T.textTer }}>
                  Cliquez sur <strong>Sauvegarder</strong> pour enregistrer.
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Fidélité ── */}
      <div className="pt-1">
        <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
          Programme fidélité — automatisations universelles
        </p>
      </div>

      {/* Loyalty milestone */}
      <AutomationBlock
        icon={<Trophy className="h-5 w-5" />}
        iconBg="#FFF9E6" iconColor="#F59E0B"
        title="Féliciter les paliers de fidélité"
        description={`Email automatique à chaque multiple de ${config.loyalty_milestone_visits} visites`}
        enabled={config.loyalty_milestone_enabled}
        onToggle={(v) => update("loyalty_milestone_enabled", v)}
        recommended
        audienceLabel={`Déclenché à ${config.loyalty_milestone_visits}, ${config.loyalty_milestone_visits * 2}, ${config.loyalty_milestone_visits * 3}… passages`}
        howItWorks={{
          trigger: `Client atteint un multiple de ${config.loyalty_milestone_visits} passages`,
          who: "Tout client opt-in ayant un email",
          what: "Un email de félicitations personnalisé — renforce l'attachement",
        }}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
              Palier (en nombre de passages)
            </label>
            <div className="flex items-center gap-3">
              <input type="range" min={3} max={30} step={1}
                value={config.loyalty_milestone_visits}
                onChange={(e) => update("loyalty_milestone_visits", Number(e.target.value))}
                className="flex-1" style={{ accentColor: "#F59E0B" }} />
              <span className="w-20 text-center rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums"
                style={{ background: "#FFF9E6", color: "#92610A" }}>
                {config.loyalty_milestone_visits} visit.
              </span>
            </div>
          </div>
          <VariantChips variants={MILESTONE_VARIANTS} onSelect={(v) => { update("loyalty_milestone_subject", v.subject); update("loyalty_milestone_message", v.message); }} />
          <InputField label="Objet de l'email" value={config.loyalty_milestone_subject}
            onChange={(v) => update("loyalty_milestone_subject", v)} />
          <TextareaField label="Message" value={config.loyalty_milestone_message}
            onChange={(v) => update("loyalty_milestone_message", v)} />
          <EmailPreview shopName={shopName} subject={config.loyalty_milestone_subject} message={config.loyalty_milestone_message} type="loyalty_milestone" visits={config.loyalty_milestone_visits} />
          <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
            Variables : <code>{"{firstName}"}</code>, <code>{"{visits}"}</code>, <code>{"{shopName}"}</code>
          </div>
          <div className="flex items-center justify-end">
            <TestButton type="loyalty_milestone" subject={config.loyalty_milestone_subject} message={config.loyalty_milestone_message} visits={config.loyalty_milestone_visits} />
          </div>
        </div>
      </AutomationBlock>

      {/* Reward unlocked */}
      <AutomationBlock
        icon={<Gift className="h-5 w-5" />}
        iconBg="#E8FAF0" iconColor="#15803D"
        title="Récompense débloquée"
        description="Email automatique dès que la carte de fidélité est complète"
        enabled={config.reward_unlocked_enabled}
        onToggle={(v) => update("reward_unlocked_enabled", v)}
        recommended
        audienceLabel="Envoyé dans les 48h après la création du bon de réduction"
        howItWorks={{
          trigger: "Carte de fidélité complète → bon de réduction créé",
          who: "Le/la client(e) concerné(e) — par email",
          what: "Email avec la récompense en gros, à présenter en boutique",
        }}
        sentCount={stats.rewardUnlockedSentMonth}
        sentLabel="envois ce mois"
      >
        <div className="space-y-4">
          <VariantChips variants={REWARD_VARIANTS} onSelect={(v) => { update("reward_unlocked_subject", v.subject); update("reward_unlocked_message", v.message); }} />
          <InputField label="Objet de l'email" value={config.reward_unlocked_subject}
            onChange={(v) => update("reward_unlocked_subject", v)} />
          <TextareaField label="Message" value={config.reward_unlocked_message}
            onChange={(v) => update("reward_unlocked_message", v)} />
          <EmailPreview shopName={shopName} subject={config.reward_unlocked_subject} message={config.reward_unlocked_message} type="reward_unlocked" />
          <div className="rounded-xl px-3 py-2.5 text-xs" style={{ background: "#EEF0FF", color: "#3730A3" }}>
            Variables : <code>{"{firstName}"}</code>, <code>{"{shopName}"}</code>
          </div>
          <div className="flex items-center justify-end">
            <TestButton type="reward_unlocked" subject={config.reward_unlocked_subject} message={config.reward_unlocked_message} />
          </div>
        </div>
      </AutomationBlock>

      {/* Footer info */}
      <div className="rounded-2xl px-4 py-3 flex items-start gap-2.5"
        style={{ background: T.accentLight, border: "1px solid #C7CCFF" }}>
        <Bot className="h-4 w-4 shrink-0 mt-0.5" style={{ color: T.accent }} />
        <p className="text-xs leading-relaxed" style={{ color: "#3730A3" }}>
          Les messages partent à 10h du matin. Le message "absence" n'est envoyé qu'une fois par période. Les anniversaires sont envoyés une fois par an. Les notifications push s'affichent sur les téléphones des client(e)s qui ont leur wallet ou l'appli installée.
        </p>
      </div>

    </div>
  );
}
