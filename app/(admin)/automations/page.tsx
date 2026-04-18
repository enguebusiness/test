"use client";

import { useState, useEffect, useCallback, type ReactNode } from "react";
import { motion } from "framer-motion";
import { listContainer, listItem, pageEnter } from "@/lib/motion";
import {
  Bot, RefreshCw, Cake, ToggleLeft, ToggleRight, Save,
  Mail, Bell, Scissors, ShoppingBag, Share2, PawPrint, User,
  Sparkles, TrendingUp, Trophy, Gift, Send, Info, X, RotateCw, Link, Clock, Zap,
} from "lucide-react";
import { BroadcastEmail } from "./BroadcastEmail";
import { UI_FEATURES } from "@/lib/ui-flags";

// ─── Interfaces ───────────────────────────────────────────────────────────────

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
  birthday_reward_label: string;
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
  tier_almost_enabled: boolean;
  tier_almost_threshold: number;
  tier_almost_subject: string;
  tier_almost_message: string;
  offer_expiring_enabled: boolean;
  offer_expiring_reminder_days: number;
  offer_expiring_second_reminder: number;
  offer_expiring_subject: string;
  offer_expiring_message: string;
  points_expiring_enabled: boolean;
  points_expiring_warning_days: number;
  points_expiring_subject: string;
  points_expiring_message: string;
}

interface Stats {
  inactiveCount: number;
  withBirthdateCount: number;
  pushSegmentCount: number;
  reengagementSentMonth: number;
  birthdaySentYear: number;
  rewardUnlockedSentMonth: number;
  reengagementReturnedMonth: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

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
  birthday_reward_label: "",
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
  tier_almost_enabled: false,
  tier_almost_threshold: 20,
  tier_almost_subject: "{firstName}, il vous manque {remaining} points pour votre prochaine récompense 🏆",
  tier_almost_message: "Bonjour {firstName},\n\nVous êtes si proche de votre prochaine récompense chez {shopName} !",
  offer_expiring_enabled: false,
  offer_expiring_reminder_days: 7,
  offer_expiring_second_reminder: 2,
  offer_expiring_subject: "Plus que {days} jours — votre offre expire bientôt",
  offer_expiring_message: "Bonjour {firstName},\n\nVotre offre chez {shopName} arrive à expiration. Présentez cet email ou votre pass Wallet en caisse.",
  points_expiring_enabled: false,
  points_expiring_warning_days: 30,
  points_expiring_subject: "{firstName}, vos {points} points expirent dans {days} jours",
  points_expiring_message: "Bonjour {firstName},\n\nVos {points} points de fidélité chez {shopName} arrivent à expiration.",
};

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  border: "#E5E5EA", bg: "#F8F9FA",
};

type EmailVariant = { label: string; subject: string; message: string };

const REENGAGEMENT_VARIANTS: EmailVariant[] = [
  { label: "Chaleureux", subject: "Vous nous manquez ! 💛", message: "Cela fait un moment que vous n'êtes pas passé(e) nous voir, et {petName} nous manque ! On a hâte de vous retrouver chez {shopName} !" },
  { label: "Bref & direct", subject: "Un signe de vie ? 👋", message: "On ne vous a pas vu depuis un moment — {petName} a sa place réservée chez {shopName} !" },
  { label: "Offre spéciale", subject: "Un cadeau vous attend ✨", message: "Pour marquer le retour de {petName} chez {shopName}, nous avons une petite surprise pour vous. À très bientôt !" },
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
  { label: "Avec soins 📋", subject: "Compte-rendu séance — {petName} 📋", message: "Bonjour {firstName}, voici le bilan complet de la séance de {petName} chez {shopName} : soins effectués et produits que nous vous recommandons. {recommendations}\n\nÀ bientôt !" },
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [dbv, setDbv] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDbv(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return dbv;
}

function buildEmailPreviewHtml(opts: {
  shopName: string; subject: string; message: string; type?: string; visits?: number;
  firstName?: string; petName?: string; petAge?: string;
}): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fn = opts.firstName ?? "Marie";
  const pn = opts.petName ?? "Luna";
  const pa = opts.petAge ?? "3";
  const resolve = (s: string) => esc(s
    .replace(/\{firstName\}/g, fn)
    .replace(/\{shopName\}/g, opts.shopName || "Votre boutique")
    .replace(/\{visits\}/g, String(opts.visits ?? 10))
    .replace(/\{petName\}/g, pn)
    .replace(/\{petAge\}/g, pa)
    .replace(/\{recommendations\}/g, "Shampoing doux recommandé — disponible en boutique."));
  let extra = "";
  if (opts.type === "reward_unlocked") {
    extra = `<div style="margin:14px 0 0;background:#FFF9E6;border:1.5px solid #FDE68A;border-radius:12px;padding:12px 16px;text-align:center"><p style="font-size:18px;font-weight:900;color:#92610A;margin:0">🎁 Votre récompense</p><p style="font-size:10px;color:#B07A20;margin-top:3px">À présenter en boutique</p></div>`;
  } else if (opts.type === "loyalty_milestone") {
    extra = `<span style="display:inline-block;margin:12px 0 0;background:#E8FAF0;color:#15803D;padding:6px 14px;border-radius:50px;font-weight:700;font-size:12px">⭐ Merci pour votre fidélité !</span>`;
  } else if (opts.type === "birthday") {
    extra = `<div style="margin:12px 0 0;text-align:center;font-size:26px">🎂🎉</div>`;
  }
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F2F2F7;margin:0;padding:20px}</style></head><body><div style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08)"><div style="background:#5865F2;padding:22px 28px 18px"><p style="color:rgba(255,255,255,.6);font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:0 0 5px">Programme fidélité</p><div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:8px;background:#fff;border-radius:50%"></div><p style="color:#fff;font-size:18px;font-weight:800;margin:0">${esc(opts.shopName || "Votre boutique")}</p></div></div><div style="padding:24px 28px"><p style="font-size:14px;color:#8E8E93;margin:0 0 12px">Bonjour ${fn},</p><p style="font-size:20px;font-weight:800;color:#1C1C1E;margin:0 0 12px;line-height:1.3">${resolve(opts.subject)}</p><p style="font-size:15px;line-height:1.7;color:#48484A;margin:0">${resolve(opts.message).replace(/\n/g, "<br>")}</p>${extra}</div><div style="height:1px;background:#F2F2F7"></div><div style="padding:14px 28px;font-size:11px;color:#AEAEB2">Programme de fidélité <strong>${esc(opts.shopName || "Votre boutique")}</strong></div></div></body></html>`;
}

// ─── Small reusable UI ────────────────────────────────────────────────────────

function InputField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
        {label}
      </label>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 13, outline: "none", color: T.text, background: "#fff", boxSizing: "border-box" }} />
    </div>
  );
}

function TextareaField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
        {label}
      </label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3}
        style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: `1px solid ${T.border}`, fontSize: 13, outline: "none", color: T.text, background: "#fff", resize: "none", boxSizing: "border-box" }} />
    </div>
  );
}

function VariantChips({ variants, onSelect }: { variants: EmailVariant[]; onSelect: (v: EmailVariant) => void }) {
  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
        Modèles prêts à l'emploi
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {variants.map((v, i) => (
          <button key={i} onClick={() => onSelect(v)} type="button"
            style={{
              padding: "4px 12px", borderRadius: 50, fontSize: 11, fontWeight: 600,
              background: i === 0 ? T.accent : "#EEF0FF",
              color: i === 0 ? "#fff" : T.accent,
              border: i === 0 ? "none" : "1px solid #C7CCFF",
              cursor: "pointer",
            }}>
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChannelPicker({ value, onChange, emailCount, pushCount }: {
  value: "email" | "push"; onChange: (v: "email" | "push") => void; emailCount: number; pushCount: number;
}) {
  if (pushCount === 0) {
    // No push subscribers — show email-only state, no channel picker
    return null;
  }
  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
        Par quel moyen ?
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {(["email", "push"] as const).map((ch) => {
          const active = value === ch;
          const sub = ch === "email" ? `${emailCount} client(e)s` : `${pushCount} avec notif`;
          const Icon = ch === "email" ? Mail : Bell;
          return (
            <button key={ch} onClick={() => onChange(ch)}
              style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4, padding: "10px 12px", borderRadius: 12, border: `1.5px solid ${active ? T.accent : T.border}`, background: active ? T.accentLight : T.bg, cursor: "pointer", textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <Icon size={13} color={active ? T.accent : T.textTer} />
                <span style={{ fontSize: 12, fontWeight: 700, color: active ? T.accent : T.text }}>{ch === "email" ? "Email" : "Push"}</span>
              </div>
              <span style={{ fontSize: 10, color: active ? "#3730A3" : T.textQ }}>{sub}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Email client preview ─────────────────────────────────────────────────────

function EmailClientPreview({ shopName, subject, message, type, visits, customer }: {
  shopName: string; subject: string; message: string; type?: string; visits?: number;
  customer?: PersonalizationCustomer | null;
}) {
  const fn = customer?.first_name ?? "Marie";
  const pn = customer?.pet_name ?? "Luna";
  const pa = customer?.pet_age !== null && customer?.pet_age !== undefined ? String(Math.round(customer.pet_age)) : "3";
  const html = buildEmailPreviewHtml({ shopName, subject, message, type, visits, firstName: fn, petName: pn, petAge: pa });
  const resolvedSubject = subject
    .replace(/\{firstName\}/g, fn)
    .replace(/\{shopName\}/g, shopName || "Votre boutique")
    .replace(/\{visits\}/g, String(visits ?? 10))
    .replace(/\{petName\}/g, pn)
    .replace(/\{petAge\}/g, pa);
  return (
    <div style={{ border: "1px solid #E5E5EA", borderRadius: 14, overflow: "hidden", background: "#fff", boxShadow: "0 2px 16px rgba(0,0,0,0.07)" }}>
      {/* macOS-style header */}
      <div style={{ background: "#F5F5F7", borderBottom: "1px solid #E5E5EA", padding: "10px 14px 13px" }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          {(["#FF5F57", "#FEBC2E", "#28C840"] as const).map((c) => (
            <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: T.accent, color: "#fff", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {(shopName || "S")[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: T.text, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {resolvedSubject || "(Sans objet)"}
            </p>
            <p style={{ fontSize: 11, color: T.textTer, margin: "2px 0 0" }}>
              {shopName || "Votre boutique"} <span style={{ color: T.textQ }}>→</span> Marie · 10:00
            </p>
          </div>
        </div>
      </div>
      {/* Email body — full scale, no zoom */}
      <div style={{ height: 460, overflow: "hidden" }}>
        <iframe
          srcDoc={html}
          style={{ width: "100%", height: "1000px", border: "none", display: "block" }}
          sandbox="allow-same-origin"
          title="Aperçu email"
        />
      </div>
    </div>
  );
}

// ─── Audience list ────────────────────────────────────────────────────────────

type AudienceCustomer = { id: string; first_name: string | null; last_name: string | null; email: string; visit_count: number };
type PersonalizationCustomer = { id: string; first_name: string | null; last_name: string | null; email: string; pet_name: string | null; pet_age: number | null };

function AudienceList({ type, days, enabled }: { type: string; days?: number; enabled?: boolean }) {
  const [items, setItems] = useState<AudienceCustomer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const debouncedDays = useDebounce(days, 700);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ type });
    if (debouncedDays !== undefined) p.set("days", String(debouncedDays));
    try {
      const r = await fetch(`/api/admin/automations/audience?${p}`);
      if (r.ok) {
        const d = await r.json();
        setItems(d.customers ?? []);
        setTotal(d.total ?? 0);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [type, debouncedDays]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div style={{ marginTop: 16 }}>
        <div style={{ height: 10, background: "#F2F2F7", borderRadius: 6, width: "45%", marginBottom: 8 }} />
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ height: 34, background: "#F2F2F7", borderRadius: 8, marginBottom: 5, opacity: 1 - i * 0.25 }} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ }}>
          {total} destinataire{total !== 1 ? "s" : ""}
        </span>
        <button onClick={load} title="Actualiser" style={{ background: "none", border: "none", cursor: "pointer", padding: 2, display: "flex", alignItems: "center" }}>
          <RotateCw size={12} color={T.textQ} />
        </button>
      </div>
      {total === 0 ? (
        <div style={{ padding: "10px 12px", background: enabled ? "#F0FDF4" : "#FFFBEB", borderRadius: 10, fontSize: 11, color: enabled ? "#15803D" : "#92610A" }}>
          {enabled
            ? "Prêt · se déclenche automatiquement dès qu'une cliente remplit la condition"
            : "Aucun destinataire pour l'instant"}
        </div>
      ) : (
        <div style={{ maxHeight: 200, overflowY: "auto", border: `1px solid ${T.border}`, borderRadius: 12, background: "#FAFAFA" }}>
          {items.map((c, i) => {
            const initials = `${c.first_name?.[0] ?? ""}${c.last_name?.[0] ?? ""}`.toUpperCase() || "?";
            const name = `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim() || c.email;
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", borderBottom: i < items.length - 1 ? `1px solid #F2F2F7` : undefined }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: T.accentLight, color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, flexShrink: 0 }}>
                  {initials}
                </div>
                <span style={{ fontSize: 12, color: T.text, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
                <span style={{ fontSize: 10, color: T.textQ, flexShrink: 0 }}>{c.visit_count}×</span>
              </div>
            );
          })}
          {total > items.length && (
            <div style={{ padding: "8px 12px", fontSize: 11, color: T.textQ, textAlign: "center" }}>
              + {total - items.length} autres
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Info popup ───────────────────────────────────────────────────────────────

function InfoPopup({ title, content, onClose }: { title: string; content: string; onClose: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.32)", backdropFilter: "blur(2px)" }} />
      <div style={{ position: "relative", background: "#fff", borderRadius: 22, padding: 24, maxWidth: 400, width: "100%", zIndex: 1, boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <span style={{ fontSize: 15, fontWeight: 800, color: T.text }}>{title}</span>
          <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: "50%", background: "#F2F2F7", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={14} color={T.textTer} />
          </button>
        </div>
        <p style={{ fontSize: 13, color: T.textSec, lineHeight: 1.75, whiteSpace: "pre-line", margin: 0 }}>{content}</p>
      </div>
    </div>
  );
}

// ─── Customer picker ──────────────────────────────────────────────────────────

function CustomerPicker({ selected, onSelect }: {
  selected: PersonalizationCustomer | null;
  onSelect: (c: PersonalizationCustomer | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonalizationCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    if (debouncedQuery.length < 2) { setResults([]); return; }
    setLoading(true);
    fetch(`/api/admin/automations/test-preview?q=${encodeURIComponent(debouncedQuery)}`)
      .then((r) => r.json())
      .then((d) => { setResults(d.customers ?? []); setShowResults(true); setLoading(false); })
      .catch(() => setLoading(false));
  }, [debouncedQuery]);

  if (selected) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: T.textQ, fontWeight: 600 }}>Personnalisé pour :</span>
        <span style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 8px", background: T.accentLight, border: "1px solid #C7CCFF", borderRadius: 50, fontSize: 11, color: T.accent }}>
          <User size={11} /> {selected.first_name ?? ""} {selected.last_name ?? ""}
          {selected.pet_name && <span style={{ display: "flex", alignItems: "center", gap: 3, color: "#6B7EFF" }}>· <PawPrint size={11} /> {selected.pet_name}{selected.pet_age ? `, ${Math.round(selected.pet_age)} ans` : ""}</span>}
        </span>
        <button onClick={() => { onSelect(null); setQuery(""); setResults([]); }}
          style={{ width: 18, height: 18, borderRadius: "50%", background: "#F2F2F7", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <X size={9} color={T.textTer} />
        </button>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 10, color: T.textQ, fontWeight: 600, whiteSpace: "nowrap" }}>Personnaliser avec :</span>
        <input type="text" value={query} onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
          placeholder="Rechercher un client…" onBlur={() => setTimeout(() => setShowResults(false), 160)}
          style={{ flex: 1, padding: "5px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12, outline: "none", color: T.text }} />
        {loading && <span style={{ fontSize: 10, color: T.textQ }}>…</span>}
      </div>
      {showResults && results.length > 0 && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff", border: `1px solid ${T.border}`, borderRadius: 12, boxShadow: "0 6px 24px rgba(0,0,0,0.12)", zIndex: 50, overflow: "hidden" }}>
          {results.map((c, i) => (
            <button key={c.id} onMouseDown={() => { onSelect(c); setQuery(""); setResults([]); setShowResults(false); }}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "none", border: "none", borderBottom: i < results.length - 1 ? `1px solid #F2F2F7` : undefined, cursor: "pointer", textAlign: "left" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: T.accentLight, color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, flexShrink: 0 }}>
                {(c.first_name?.[0] ?? "") + (c.last_name?.[0] ?? "")}
              </div>
              <div>
                <p style={{ fontSize: 12, fontWeight: 600, color: T.text, margin: 0 }}>{c.first_name ?? ""} {c.last_name ?? ""}</p>
                {c.pet_name ? (
                  <p style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 10, color: T.textTer, margin: 0 }}><PawPrint size={10} /> {c.pet_name}{c.pet_age ? `, ${Math.round(c.pet_age)} ans` : ""}</p>
                ) : (
                  <p style={{ fontSize: 10, color: T.textQ, margin: 0 }}>Pas d'animal enregistré</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Test section ─────────────────────────────────────────────────────────────

function TestSection({ type, subject, message, visits, customer, onCustomerChange }: {
  type: string; subject: string; message: string; visits?: number;
  customer: PersonalizationCustomer | null;
  onCustomerChange: (c: PersonalizationCustomer | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  const handleSend = async () => {
    if (!email) return;
    setStatus("sending");
    try {
      const body: Record<string, unknown> = { type, subject, message, visits, toEmail: email };
      if (customer) {
        body.firstName = customer.first_name ?? undefined;
        body.petName   = customer.pet_name   ?? undefined;
        body.petAge    = customer.pet_age     ?? undefined;
      }
      const res = await fetch("/api/admin/automations/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setStatus(res.ok ? "done" : "error");
      if (res.ok) setTimeout(() => { setOpen(false); setStatus("idle"); setEmail(""); }, 2500);
    } catch { setStatus("error"); }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 10, background: "#F2F2F7", border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600, color: T.textTer }}>
        <Send size={11} />
        Envoyer un test
      </button>
    );
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
      <CustomerPicker selected={customer} onSelect={onCustomerChange} />
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 10, color: T.textQ, fontWeight: 600, whiteSpace: "nowrap" }}>Envoyer à :</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.com" autoFocus
          onKeyDown={(e) => e.key === "Enter" && email && handleSend()}
          style={{ flex: 1, padding: "6px 10px", borderRadius: 8, border: `1px solid ${T.border}`, fontSize: 12, outline: "none", color: T.text, minWidth: 0 }} />
        <button onClick={handleSend} disabled={!email || status === "sending"}
          style={{ padding: "6px 10px", borderRadius: 8, background: status === "done" ? "#E8FAF0" : status === "error" ? "#FFF0F0" : T.accentLight, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 700, color: status === "done" ? "#15803D" : status === "error" ? "#DC2626" : T.accent, whiteSpace: "nowrap" }}>
          {status === "idle" && "Envoyer"}
          {status === "sending" && "…"}
          {status === "done" && "✓ Envoyé"}
          {status === "error" && "Erreur"}
        </button>
        <button onClick={() => { setOpen(false); setStatus("idle"); }} style={{ width: 26, height: 26, borderRadius: "50%", background: "#F2F2F7", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <X size={11} color={T.textTer} />
        </button>
      </div>
    </div>
  );
}

// ─── Automation card ──────────────────────────────────────────────────────────

type AutomationCardProps = {
  icon: ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  triggerHint?: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  infoTitle: string;
  infoContent: string;
  onSave: () => Promise<void>;
  previewSubject: string;
  previewMessage: string;
  previewType?: string;
  previewVisits?: number;
  audienceType: string;
  audienceDays?: number;
  testType: string;
  shopName: string;
  sentCount?: number;
  sentLabel?: string;
  children: ReactNode;
};

function AutomationCard({
  icon, iconBg, iconColor, title, triggerHint, enabled, onToggle,
  infoTitle, infoContent, onSave,
  previewSubject, previewMessage, previewType, previewVisits,
  audienceType, audienceDays, testType, shopName, sentCount, sentLabel = "ce mois", children,
}: AutomationCardProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [confirmEnable, setConfirmEnable] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [previewCustomer, setPreviewCustomer] = useState<PersonalizationCustomer | null>(null);

  const handleSave = async () => {
    setSaveState("saving");
    try {
      await onSave();
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2500);
    } catch { setSaveState("idle"); }
  };

  const handleToggle = (v: boolean) => {
    if (v && !enabled) {
      setConfirmEnable(true);
    } else {
      onToggle(v);
    }
  };

  const confirmAndEnable = async () => {
    setConfirmEnable(false);
    onToggle(true);
    // auto-save when enabling
    setSaveState("saving");
    try { await onSave(); setSaveState("saved"); setTimeout(() => setSaveState("idle"), 2500); }
    catch { setSaveState("idle"); }
  };

  return (
    <>
      {confirmEnable && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={() => setConfirmEnable(false)}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.32)", backdropFilter: "blur(2px)" }} />
          <div style={{ position: "relative", background: "#fff", borderRadius: 22, padding: 28, maxWidth: 380, width: "100%", zIndex: 1, boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }} onClick={(e) => e.stopPropagation()}>
            <p style={{ fontSize: 16, fontWeight: 800, color: T.text, marginBottom: 8 }}>Activer : {title}</p>
            <p style={{ fontSize: 13, color: T.textSec, lineHeight: 1.7, marginBottom: 20 }}>
              Une fois activée, cette automatisation enverra des messages à vos client(e)s selon les règles configurées. Vérifiez le message avant de confirmer.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setConfirmEnable(false)} style={{ flex: 1, padding: "10px 16px", borderRadius: 12, background: "#F2F2F7", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, color: T.textTer }}>
                Annuler
              </button>
              <button onClick={confirmAndEnable} style={{ flex: 1, padding: "10px 16px", borderRadius: 12, background: "#22C55E", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, color: "#fff" }}>
                Confirmer et activer
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{ background: "#fff", border: enabled ? `1.5px solid ${T.accent}` : `1px solid ${T.border}`, borderRadius: 24, overflow: "hidden", boxShadow: enabled ? "0 0 0 4px #EEF0FF" : "0 1px 4px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: `1px solid #F2F2F7` }}>
          <div style={{ width: 38, height: 38, background: enabled ? iconBg : "#F2F2F7", color: enabled ? iconColor : "#AEAEB2", borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .2s" }}>
            {icon}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>{title}</span>
              {enabled && <span style={{ fontSize: 9, fontWeight: 700, background: "#E8FAF0", color: "#15803D", borderRadius: 50, padding: "2px 7px" }}>Actif</span>}
              {enabled && sentCount !== undefined && sentCount > 0 && (
                <span style={{ fontSize: 9, fontWeight: 700, background: "#EEF0FF", color: "#5865F2", borderRadius: 50, padding: "2px 7px", display: "flex", alignItems: "center", gap: 3 }}>
                  <Send size={8} /> {sentCount} envoyé{sentCount > 1 ? "s" : ""} {sentLabel}
                </span>
              )}
            </div>
            {triggerHint && (
              <p style={{ fontSize: 10, color: T.textQ, margin: "2px 0 0" }}>{triggerHint}</p>
            )}
          </div>
          <button onClick={() => setInfoOpen(true)} title="Comment ça fonctionne ?" style={{ width: 28, height: 28, borderRadius: "50%", background: "#F2F2F7", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Info size={13} color={T.textTer} />
          </button>
          <button onClick={() => handleToggle(!enabled)} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0, padding: 0 }}>
            {enabled ? <ToggleRight size={28} color="#22C55E" /> : <ToggleLeft size={28} color="#C7C7CC" />}
          </button>
        </div>

        {/* Body */}
        <div style={{ display: "flex", flex: 1 }}>
          {/* Left panel */}
          <div style={{ flex: 1, padding: "16px 16px 14px", minWidth: 0, borderRight: `1px solid #F2F2F7`, display: "flex", flexDirection: "column" }}>
            <div style={{ opacity: enabled ? 1 : 0.55, pointerEvents: enabled ? "auto" : "none", display: "flex", flexDirection: "column", gap: 14 }}>
              {children}
            </div>
            <AudienceList type={audienceType} days={audienceDays} enabled={enabled} />
            {/* Footer actions */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14, paddingTop: 14, borderTop: `1px solid #F2F2F7` }}>
              <TestSection type={testType} subject={previewSubject} message={previewMessage} visits={previewVisits} customer={previewCustomer} onCustomerChange={setPreviewCustomer} />
              <div style={{ flex: 1 }} />
              <button onClick={handleSave} disabled={saveState === "saving"}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 10, background: saveState === "saved" ? "#E8FAF0" : T.accentLight, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12, color: saveState === "saved" ? "#15803D" : T.accent, flexShrink: 0 }}>
                <Save size={13} />
                {saveState === "idle" && "Sauvegarder"}
                {saveState === "saving" && "Sauvegarde…"}
                {saveState === "saved" && "Sauvegardé ✓"}
              </button>
            </div>
          </div>

          {/* Right panel — Email preview */}
          <div style={{ flex: "0 0 46%", padding: "18px 20px", background: "#F8F9FA" }}>
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 10 }}>Aperçu en direct</p>
            <div style={{ position: "sticky", top: 20 }}>
              <EmailClientPreview shopName={shopName} subject={previewSubject} message={previewMessage} type={previewType} visits={previewVisits} customer={previewCustomer} />
            </div>
          </div>
        </div>
      </div>
      {infoOpen && <InfoPopup title={infoTitle} content={infoContent} onClose={() => setInfoOpen(false)} />}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AutomationsPage() {
  const [config, setConfig] = useState<AutomationConfig>(DEFAULT_CONFIG);
  const [stats, setStats] = useState<Stats>({ inactiveCount: 0, withBirthdateCount: 0, pushSegmentCount: 0, reengagementSentMonth: 0, birthdaySentYear: 0, rewardUnlockedSentMonth: 0, reengagementReturnedMonth: 0 });
  const [shopType, setShopType] = useState<string>("retail");
  const [shopName, setShopName] = useState<string>("Votre boutique");
  const [referral, setReferral] = useState<ReferralConfig>({ referral_enabled: false, referral_referrer_reward: "", referral_referee_reward: "" });
  const [loading, setLoading] = useState(true);
  const [referralSaveState, setReferralSaveState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    fetch("/api/admin/automations")
      .then((r) => r.json())
      .then((data) => {
        if (data.config) setConfig({ ...DEFAULT_CONFIG, ...data.config });
        if (data.stats) setStats(data.stats);
        if (data.shopType) setShopType(data.shopType);
        if (data.shopName) setShopName(data.shopName);
        if (data.referral) setReferral(data.referral);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const update = (key: keyof AutomationConfig, value: string | number | boolean) => {
    setConfig((c) => ({ ...c, [key]: value }));
  };

  const handleSave = async () => {
    const res = await fetch("/api/admin/automations", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error("Save failed");
  };

  const handleSaveAll = async () => {
    await fetch("/api/admin/automations", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
    if (shopType === "grooming") {
      await fetch("/api/admin/shop-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referralEnabled: referral.referral_enabled,
          referralReferrerReward: referral.referral_referrer_reward,
          referralRefereeReward: referral.referral_referee_reward,
        }),
      });
    }
  };

  const handleReferralSave = async () => {
    setReferralSaveState("saving");
    try {
      await handleSaveAll();
      setReferralSaveState("saved");
      setTimeout(() => setReferralSaveState("idle"), 2500);
    } catch { setReferralSaveState("idle"); }
  };

  const activeCount = [
    config.reengagement_enabled, config.birthday_enabled,
    config.loyalty_milestone_enabled, config.reward_unlocked_enabled,
    config.tier_almost_enabled, config.offer_expiring_enabled, config.points_expiring_enabled,
    ...(shopType === "grooming" ? [config.post_session_enabled, config.consumable_enabled, config.pet_birthday_enabled, referral.referral_enabled] : []),
  ].filter(Boolean).length;

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ height: 300, borderRadius: 24, background: "#F2F2F7", animation: "pulse 1.5s ease-in-out infinite" }} />
        ))}
      </div>
    );
  }

  const gridStyle: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 20 };
  const sectionDivider = (label: string) => (
    <div style={{ paddingTop: 8 }}>
      <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#AEAEB2", margin: 0 }}>
        {label}
      </p>
    </div>
  );

  return (
    <motion.div {...pageEnter} className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black" style={{ color: T.text, letterSpacing: "-0.03em" }}>Pilote automatique</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>Activez une fois — Récurrence envoie les messages à votre place</p>
      </div>

      {/* Stats bar */}
      {(() => {
        const items = shopType === "grooming"
          ? [
              { icon: <RefreshCw size={16} />, bg: "#FFF9E6", color: "#F59E0B", value: stats.inactiveCount, label: "à relancer", hint: `+${stats.inactiveCount > 0 ? "30" : "X"}j sans visite` },
              { icon: <Cake size={16} />, bg: "#FFF0F6", color: "#EC4899", value: stats.withBirthdateCount, label: "anniversaires", hint: "dans la base" },
            ]
          : [
              { icon: <RefreshCw size={16} />, bg: "#FFF9E6", color: "#F59E0B", value: stats.inactiveCount, label: "à relancer", hint: "+30j sans visite" },
              { icon: <Cake size={16} />, bg: "#FFF0F6", color: "#EC4899", value: stats.withBirthdateCount, label: "anniversaires", hint: "dans la base" },
              ...(UI_FEATURES.wallet || UI_FEATURES.webPush ? [{ icon: <Bell size={16} />, bg: T.accentLight, color: T.accent, value: stats.pushSegmentCount, label: "notifs actives", hint: "wallet ou app" }] : []),
            ];
        return (
          <div style={{ background: "#fff", border: `1px solid ${T.border}`, borderRadius: 16, display: "grid", gridTemplateColumns: `repeat(${items.length}, 1fr)`, overflow: "hidden" }}>
            {items.map((s, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderLeft: i > 0 ? `1px solid #F2F2F7` : undefined }}>
                <div style={{ width: 32, height: 32, background: s.bg, color: s.color, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {s.icon}
                </div>
                <div>
                  <p style={{ fontSize: 20, fontWeight: 900, color: T.text, lineHeight: 1, margin: 0 }}>{s.value}</p>
                  <p style={{ fontSize: 10, color: T.textQ, margin: 0 }}>{s.label}</p>
                  <p style={{ fontSize: 9, color: s.value > 0 ? "#34C759" : T.textQ, margin: 0 }}>{s.hint}</p>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Performance du mois */}
      {stats.reengagementReturnedMonth > 0 && (
        <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, background: "#DCFCE7", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Trophy size={16} color="#15803D" />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#15803D", margin: 0 }}>
              {stats.reengagementReturnedMonth} retour{stats.reengagementReturnedMonth > 1 ? "s" : ""} client{stats.reengagementReturnedMonth > 1 ? "s" : ""} ce mois
            </p>
            <p style={{ fontSize: 11, color: "#4ADE80", margin: 0 }}>
              Clients revenus dans les 14 jours suivant votre relance automatique
            </p>
          </div>
        </div>
      )}

      {/* Active count banner */}
      {activeCount === 0 && shopType === "grooming" ? (
        <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 14, padding: "14px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} color="#F59E0B" />
            <p style={{ fontSize: 12, fontWeight: 700, color: "#92610A", margin: 0 }}>Par où commencer ?</p>
          </div>
          <p style={{ fontSize: 12, color: "#B07A20", marginBottom: 10, lineHeight: 1.6, margin: "0 0 10px" }}>
            Pour une toiletteuse, les deux automatisations les plus utiles sont le{" "}
            <strong>compte-rendu après séance</strong> (fidélise, génère des ventes) et la{" "}
            <strong>relance silencieuse</strong> (récupère les clients perdus). Ça prend 30 secondes à activer.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => { update("post_session_enabled", true); handleSave(); }}
              type="button"
              style={{ padding: "6px 14px", borderRadius: 50, fontSize: 11, fontWeight: 700, background: "#5865F2", color: "#fff", border: "none", cursor: "pointer" }}
            >
              Activer compte-rendu séance
            </button>
            <button
              onClick={() => { update("reengagement_enabled", true); handleSave(); }}
              type="button"
              style={{ padding: "6px 14px", borderRadius: 50, fontSize: 11, fontWeight: 700, background: "#EEF0FF", color: "#5865F2", border: "1px solid #C7CCFF", cursor: "pointer" }}
            >
              Activer relance silencieuse
            </button>
          </div>
        </div>
      ) : activeCount === 0 ? (
        <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
          <Sparkles size={16} color="#F59E0B" />
          <p style={{ fontSize: 12, color: "#92610A", margin: 0 }}>
            <strong>Aucune automatisation active.</strong> Activez-en au moins une — ça prend 30 secondes et tourne ensuite tout seul.
          </p>
        </div>
      ) : (
        <div style={{ background: "#E8FAF0", border: "1px solid #A8E6BC", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
          <TrendingUp size={16} color="#15803D" />
          <p style={{ fontSize: 12, color: "#15803D", margin: 0 }}>
            <strong>{activeCount} automatisation{activeCount > 1 ? "s" : ""} active{activeCount > 1 ? "s" : ""}.</strong>{" "}
            Tout tourne tout seul, 7j/7.
          </p>
        </div>
      )}

      {/* Grid */}
      <motion.div style={gridStyle} variants={listContainer} initial="hidden" animate="show">
        {shopType === "grooming" ? (
          <>
            {sectionDivider("Après chaque séance")}

            {/* Post-session */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Scissors size={20} />} iconBg="#E8F8EE" iconColor="#1A7F3C"
              title="Compte-rendu après séance"
              triggerHint={`Envoyé ${config.post_session_delay_hours}h après la fin de la séance`}
              enabled={config.post_session_enabled} onToggle={(v) => update("post_session_enabled", v)}
              infoTitle="Compte-rendu post-séance"
              infoContent={`Déclencheur : Séance marquée "terminée" dans le planning, envoi ${config.post_session_delay_hours}h après.\n\nQui reçoit : Le/la propriétaire de l'animal, par email.\n\nCe qui est envoyé automatiquement : les produits recommandés cochés à la fin de la séance + les soins que vous avez notés (shampoing utilisé, soin particulier…). Plus vous remplissez les détails après chaque séance, plus l'email est complet et utile pour le client.\n\nVariables disponibles : {firstName}, {petName}, {shopName}, {recommendations}`}
              onSave={handleSave}
              previewSubject={config.post_session_subject} previewMessage={config.post_session_message}
              audienceType="post_session"
              testType="post_session" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Délai après la séance
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={1} max={48} step={1} value={config.post_session_delay_hours}
                    onChange={(e) => update("post_session_delay_hours", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#1A7F3C" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#E8F8EE", color: "#1A7F3C", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    {config.post_session_delay_hours}h
                  </span>
                </div>
              </div>
              <VariantChips variants={POST_SESSION_VARIANTS} onSelect={(v) => { update("post_session_subject", v.subject); update("post_session_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.post_session_subject} onChange={(v) => update("post_session_subject", v)} />
              <TextareaField label="Message" value={config.post_session_message} onChange={(v) => update("post_session_message", v)} />
            </AutomationCard></motion.div>

            {/* Consumable → Rappel produit recommandé */}
            <motion.div variants={listItem}><AutomationCard
              icon={<ShoppingBag size={20} />} iconBg="#FFF3E0" iconColor="#FF9500"
              title="Rappel produit recommandé"
              triggerHint={`Envoyé ${config.consumable_delay_days}j après une séance avec produit recommandé`}
              enabled={config.consumable_enabled} onToggle={(v) => update("consumable_enabled", v)}
              infoTitle="Rappel produit recommandé"
              infoContent={`Déclencheur : Vous recommandez un produit dans le compte-rendu de séance.\n\nQui reçoit : Le/la propriétaire concerné(e), par email, ${config.consumable_delay_days} jours après la recommandation.\n\nCe qui est envoyé : Un rappel pour renouveler le produit recommandé.\n\nVariables disponibles : {firstName}, {petName}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.consumable_subject} previewMessage={config.consumable_message}
              audienceType="consumable"
              testType="consumable" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Délai après la séance
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={14} max={90} step={1} value={config.consumable_delay_days}
                    onChange={(e) => update("consumable_delay_days", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#FF9500" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF3E0", color: "#92610A", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    {config.consumable_delay_days}j
                  </span>
                </div>
              </div>
              <VariantChips variants={CONSUMABLE_VARIANTS} onSelect={(v) => { update("consumable_subject", v.subject); update("consumable_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.consumable_subject} onChange={(v) => update("consumable_subject", v)} />
              <TextareaField label="Message" value={config.consumable_message} onChange={(v) => update("consumable_message", v)} />
            </AutomationCard></motion.div>

            {sectionDivider("À date fixe")}

            {/* Birthday */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Cake size={20} />} iconBg="#FFF0F6" iconColor="#EC4899"
              title="Souhaiter les anniversaires"
              triggerHint="Envoyé le jour J à 10h — une fois par an"
              enabled={config.birthday_enabled} onToggle={(v) => update("birthday_enabled", v)}
              infoTitle="Message d'anniversaire client(e)"
              infoContent={`Déclencheur : Le jour de l'anniversaire du/de la client(e), à 10h du matin.\n\nQui reçoit : Les client(e)s dont vous avez renseigné la date de naissance.\n\nCe qui est envoyé : Un ${config.birthday_channel === "email" ? "email de vœux" : "message push"} avec votre message.\n\nFréquence : Une fois par an.`}
              onSave={handleSave}
              previewSubject={config.birthday_subject} previewMessage={config.birthday_message} previewType="birthday"
              audienceType="birthday"
              testType="birthday" shopName={shopName}
              sentCount={stats.birthdaySentYear} sentLabel="cette année"
            >
              <ChannelPicker value={config.birthday_channel} onChange={(v) => update("birthday_channel", v)}
                emailCount={stats.withBirthdateCount} pushCount={Math.min(stats.pushSegmentCount, stats.withBirthdateCount)} />
              {config.birthday_channel === "email" && (
                <>
                  <VariantChips variants={BIRTHDAY_VARIANTS} onSelect={(v) => { update("birthday_subject", v.subject); update("birthday_message", v.message); }} />
                  <InputField label="Objet de l'email" value={config.birthday_subject} onChange={(v) => update("birthday_subject", v)} />
                  <TextareaField label="Message" value={config.birthday_message} onChange={(v) => update("birthday_message", v)} />
                  <InputField
                    label="Cadeau d'anniversaire (variable {reward})"
                    value={config.birthday_reward_label}
                    onChange={(v) => update("birthday_reward_label", v)}
                    placeholder="ex : -15% sur votre prochaine visite, Pochette offerte…"
                  />
                  <p style={{ fontSize: 11, color: "#AEAEB2", marginTop: -6 }}>Utilisez <code style={{ background: "#F2F2F7", padding: "1px 4px", borderRadius: 4 }}>{"{reward}"}</code> dans le message ou l&apos;objet pour insérer ce libellé.</p>
                </>
              )}
              {config.birthday_channel === "push" && (
                <InputField label="Texte de la notification" value={config.birthday_message} onChange={(v) => update("birthday_message", v)} placeholder="Votre message push (court, 80 car. max)" />
              )}
              {stats.withBirthdateCount === 0 && (
                <div style={{ padding: "10px 12px", background: "#FFFBEB", borderRadius: 10, fontSize: 11, color: "#92610A", border: "1px solid #FDE68A" }}>
                  Aucune date d'anniversaire renseignée. Collectez-les dans les fiches clientes.
                </div>
              )}
            </AutomationCard></motion.div>

            {/* Pet birthday */}
            <motion.div variants={listItem}><AutomationCard
              icon={<PawPrint size={20} />} iconBg="#FFF0F6" iconColor="#EC4899"
              title="Anniversaire de l'animal"
              triggerHint="Envoyé le jour J à 10h — une fois par an par animal"
              enabled={config.pet_birthday_enabled} onToggle={(v) => update("pet_birthday_enabled", v)}
              infoTitle="Anniversaire de l'animal"
              infoContent={`Déclencheur : Le jour de l'anniversaire de l'animal (renseigné dans sa fiche), à 10h.\n\nQui reçoit : Le/la propriétaire, si l'animal a moins de 11 ans et une date de naissance renseignée.\n\nCe qui est envoyé : Un email de vœux au nom de votre salon.\n\nFréquence : Une fois par an par animal.\n\nVariables disponibles : {firstName}, {petName}, {petAge}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.pet_birthday_subject} previewMessage={config.pet_birthday_message} previewType="birthday"
              audienceType="pet_birthday"
              testType="pet_birthday" shopName={shopName}
            >
              <VariantChips variants={PET_BIRTHDAY_VARIANTS} onSelect={(v) => { update("pet_birthday_subject", v.subject); update("pet_birthday_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.pet_birthday_subject} onChange={(v) => update("pet_birthday_subject", v)} />
              <TextareaField label="Message" value={config.pet_birthday_message} onChange={(v) => update("pet_birthday_message", v)} />
            </AutomationCard></motion.div>

            {sectionDivider("Si absence")}

            {/* Re-engagement */}
            <motion.div variants={listItem}><AutomationCard
              icon={<RefreshCw size={20} />} iconBg="#FFF9E6" iconColor="#F59E0B"
              title="Rappeler les clientes perdues"
              triggerHint={`Déclenché après ${config.reengagement_days}j sans visite`}
              enabled={config.reengagement_enabled} onToggle={(v) => update("reengagement_enabled", v)}
              infoTitle="Relance clientes silencieuses"
              infoContent={`Déclencheur : Votre cliente n'a pas visité depuis ${config.reengagement_days} jours.\n\nQui reçoit : Toutes vos clientes opt-in qui n'ont pas eu de visite récente, non désinscrits.\n\nCe qui est envoyé : Un ${config.reengagement_channel === "email" ? "email personnalisé" : "message push"} avec votre message.\n\nFréquence : Une seule fois par période d'inactivité.`}
              onSave={handleSave}
              previewSubject={config.reengagement_subject} previewMessage={config.reengagement_message} previewType="reengagement"
              audienceType="reengagement" audienceDays={config.reengagement_days}
              testType="reengagement" shopName={shopName}
              sentCount={stats.reengagementSentMonth}
            >
              <ChannelPicker value={config.reengagement_channel} onChange={(v) => update("reengagement_channel", v)}
                emailCount={stats.inactiveCount} pushCount={Math.min(stats.pushSegmentCount, stats.inactiveCount)} />
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Contacter après combien de jours d'absence ?
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={7} max={90} step={1} value={config.reengagement_days}
                    onChange={(e) => update("reengagement_days", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#F59E0B" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF9E6", color: "#92610A", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    {config.reengagement_days}j
                  </span>
                </div>
              </div>
              {config.reengagement_channel === "email" && (
                <>
                  <VariantChips variants={REENGAGEMENT_VARIANTS} onSelect={(v) => { update("reengagement_subject", v.subject); update("reengagement_message", v.message); }} />
                  <InputField label="Objet de l'email" value={config.reengagement_subject} onChange={(v) => update("reengagement_subject", v)} />
                  <TextareaField label="Message" value={config.reengagement_message} onChange={(v) => update("reengagement_message", v)} />
                </>
              )}
              {config.reengagement_channel === "push" && (
                <InputField label="Texte de la notification" value={config.reengagement_message} onChange={(v) => update("reengagement_message", v)} placeholder="Votre message push (court, 80 car. max)" />
              )}
            </AutomationCard></motion.div>

            {sectionDivider("Fidélité")}

            {/* Loyalty milestone */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Trophy size={20} />} iconBg="#FFF9E6" iconColor="#F59E0B"
              title="Célébrer les étapes de fidélité"
              triggerHint={`Déclenché tous les ${config.loyalty_milestone_visits} passages`}
              enabled={config.loyalty_milestone_enabled} onToggle={(v) => update("loyalty_milestone_enabled", v)}
              infoTitle="Paliers intermédiaires de fidélité"
              infoContent={`Déclencheur : Un(e) client(e) atteint un multiple de ${config.loyalty_milestone_visits} passages — donc à ${config.loyalty_milestone_visits}, ${config.loyalty_milestone_visits * 2}, ${config.loyalty_milestone_visits * 3}… visites.\n\nDifférence avec "Récompense débloquée" : cet email est une célébration à chaque étape, sans coupon. La récompense, elle, arrive uniquement quand la carte fidélité est COMPLÈTE et qu'un bon est généré.\n\nConseil : si votre carte est à ${config.loyalty_milestone_visits} passages, n'activez pas les deux en même temps — choisissez l'un ou l'autre.\n\nVariables disponibles : {firstName}, {visits}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.loyalty_milestone_subject} previewMessage={config.loyalty_milestone_message} previewType="loyalty_milestone" previewVisits={config.loyalty_milestone_visits}
              audienceType="loyalty_milestone"
              testType="loyalty_milestone" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Palier (en nombre de passages)
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={3} max={30} step={1} value={config.loyalty_milestone_visits}
                    onChange={(e) => update("loyalty_milestone_visits", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#F59E0B" }} />
                  <span style={{ width: 62, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF9E6", color: "#92610A", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                    {config.loyalty_milestone_visits} visit.
                  </span>
                </div>
              </div>
              <VariantChips variants={MILESTONE_VARIANTS} onSelect={(v) => { update("loyalty_milestone_subject", v.subject); update("loyalty_milestone_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.loyalty_milestone_subject} onChange={(v) => update("loyalty_milestone_subject", v)} />
              <TextareaField label="Message" value={config.loyalty_milestone_message} onChange={(v) => update("loyalty_milestone_message", v)} />
            </AutomationCard></motion.div>

            {/* Reward unlocked */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Gift size={20} />} iconBg="#E8FAF0" iconColor="#15803D"
              title="Récompense débloquée"
              triggerHint="Déclenché quand la carte fidélité est complète et un bon généré"
              enabled={config.reward_unlocked_enabled} onToggle={(v) => update("reward_unlocked_enabled", v)}
              infoTitle="Récompense débloquée (carte complète)"
              infoContent={`Déclencheur : La carte de fidélité d'un(e) client(e) est COMPLÈTE et un bon de réduction a été automatiquement créé.\n\nDifférence avec "Étapes de fidélité" : cet email est actionnable — il dit "venez chercher votre cadeau". L'étape est une célébration en cours de route.\n\nQui reçoit : Le/la client(e) concerné(e), par email, dans les 48h suivant la génération du bon.\n\nCe qui est envoyé : Un email avec le bon de réduction mis en avant — à présenter en boutique.\n\nVariables disponibles : {firstName}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.reward_unlocked_subject} previewMessage={config.reward_unlocked_message} previewType="reward_unlocked"
              audienceType="reward_unlocked"
              testType="reward_unlocked" shopName={shopName}
              sentCount={stats.rewardUnlockedSentMonth}
            >
              <VariantChips variants={REWARD_VARIANTS} onSelect={(v) => { update("reward_unlocked_subject", v.subject); update("reward_unlocked_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.reward_unlocked_subject} onChange={(v) => update("reward_unlocked_subject", v)} />
              <TextareaField label="Message" value={config.reward_unlocked_message} onChange={(v) => update("reward_unlocked_message", v)} />
            </AutomationCard></motion.div>

            {sectionDivider("Parrainage entre clientes")}

            {/* Referral */}
            <motion.div variants={listItem}><div style={{ background: "#fff", border: referral.referral_enabled ? `1.5px solid ${T.accent}` : `1px solid ${T.border}`, borderRadius: 24, overflow: "hidden", boxShadow: referral.referral_enabled ? "0 0 0 4px #EEF0FF" : "0 1px 4px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: `1px solid #F2F2F7` }}>
                <div style={{ width: 38, height: 38, background: referral.referral_enabled ? "#FFF0F6" : "#F2F2F7", color: referral.referral_enabled ? "#EC4899" : "#AEAEB2", borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Share2 size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: T.text }}>Vos clientes parrainent leurs amies</span>
                    {referral.referral_enabled && <span style={{ fontSize: 9, fontWeight: 700, background: "#E8FAF0", color: "#15803D", borderRadius: 50, padding: "2px 7px" }}>Actif</span>}
                  </div>
                </div>
                <button onClick={() => setReferral(r => ({ ...r, referral_enabled: !r.referral_enabled }))} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0, padding: 0 }}>
                  {referral.referral_enabled ? <ToggleRight size={28} color="#22C55E" /> : <ToggleLeft size={28} color="#C7C7CC" />}
                </button>
              </div>
              <div style={{ display: "flex", flex: 1 }}>
                <div style={{ flex: 1, padding: "16px 16px 14px", minWidth: 0, borderRight: `1px solid #F2F2F7`, display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ opacity: referral.referral_enabled ? 1 : 0.55, pointerEvents: referral.referral_enabled ? "auto" : "none", display: "flex", flexDirection: "column", gap: 14 }}>
                    <InputField label="Récompense pour la marraine (votre cliente)"
                      value={referral.referral_referrer_reward}
                      onChange={(v) => setReferral(r => ({ ...r, referral_referrer_reward: v }))}
                      placeholder="Ex : -10% sur son prochain toilettage" />
                    <InputField label="Récompense pour la nouvelle cliente"
                      value={referral.referral_referee_reward}
                      onChange={(v) => setReferral(r => ({ ...r, referral_referee_reward: v }))}
                      placeholder="Ex : 5€ offerts sur le premier toilettage" />
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14, paddingTop: 14, borderTop: `1px solid #F2F2F7` }}>
                    <button onClick={handleReferralSave} disabled={referralSaveState === "saving"}
                      style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 10, background: referralSaveState === "saved" ? "#E8FAF0" : T.accentLight, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12, color: referralSaveState === "saved" ? "#15803D" : T.accent }}>
                      <Save size={13} />
                      {referralSaveState === "idle" && "Sauvegarder"}
                      {referralSaveState === "saving" && "Sauvegarde…"}
                      {referralSaveState === "saved" && "Sauvegardé ✓"}
                    </button>
                  </div>
                </div>
                <div style={{ flex: "0 0 40%", padding: "18px 20px", background: "#F8F9FA" }}>
                  <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 14 }}>Comment ça marche</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {[
                      { Icon: Link,  text: "Votre cliente partage son lien unique à ses amies" },
                      { Icon: User,  text: "Une amie prend son premier rendez-vous" },
                      { Icon: Gift,  text: "La marraine et la nouvelle cliente reçoivent chacune leur récompense" },
                    ].map((s, i) => (
                      <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                        <div style={{ width: 24, height: 24, borderRadius: 6, background: T.accentLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <s.Icon size={12} color="#5865F2" />
                        </div>
                        <span style={{ fontSize: 12, color: T.textSec, lineHeight: 1.5 }}>{s.text}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, padding: "10px 12px", background: T.accentLight, borderRadius: 10, fontSize: 11, color: "#3730A3" }}>
                    Le lien de parrainage est disponible dans chaque fiche cliente.
                  </div>
                </div>
              </div>
            </div></motion.div>
          </>
        ) : (
          <>
            {/* Re-engagement */}
            <motion.div variants={listItem}><AutomationCard
              icon={<RefreshCw size={20} />} iconBg="#FFF9E6" iconColor="#F59E0B"
              title="Rappeler les client(e)s perdu(e)s"
              triggerHint={`Déclenché après ${config.reengagement_days}j sans visite`}
              enabled={config.reengagement_enabled} onToggle={(v) => update("reengagement_enabled", v)}
              infoTitle="Rappel des client(e)s inactifs"
              infoContent={`Déclencheur : Votre client(e) n'a pas visité depuis ${config.reengagement_days} jours.\n\nQui reçoit : Toutes vos client(e)s opt-in qui n'ont pas eu de visite récente, non désinscrits.\n\nCe qui est envoyé : Un ${config.reengagement_channel === "email" ? "email personnalisé" : "message push"} avec votre message.\n\nFréquence : Une seule fois par période d'inactivité.`}
              onSave={handleSave}
              previewSubject={config.reengagement_subject} previewMessage={config.reengagement_message} previewType="reengagement"
              audienceType="reengagement" audienceDays={config.reengagement_days}
              testType="reengagement" shopName={shopName}
              sentCount={stats.reengagementSentMonth}
            >
              <ChannelPicker value={config.reengagement_channel} onChange={(v) => update("reengagement_channel", v)}
                emailCount={stats.inactiveCount} pushCount={Math.min(stats.pushSegmentCount, stats.inactiveCount)} />
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Contacter après combien de jours d'absence ?
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={7} max={90} step={1} value={config.reengagement_days}
                    onChange={(e) => update("reengagement_days", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#F59E0B" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF9E6", color: "#92610A", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    {config.reengagement_days}j
                  </span>
                </div>
              </div>
              {config.reengagement_channel === "email" && (
                <>
                  <VariantChips variants={REENGAGEMENT_VARIANTS} onSelect={(v) => { update("reengagement_subject", v.subject); update("reengagement_message", v.message); }} />
                  <InputField label="Objet de l'email" value={config.reengagement_subject} onChange={(v) => update("reengagement_subject", v)} />
                  <TextareaField label="Message" value={config.reengagement_message} onChange={(v) => update("reengagement_message", v)} />
                </>
              )}
              {config.reengagement_channel === "push" && (
                <InputField label="Texte de la notification" value={config.reengagement_message} onChange={(v) => update("reengagement_message", v)} placeholder="Votre message push (court, 80 car. max)" />
              )}
            </AutomationCard></motion.div>

            {/* Birthday */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Cake size={20} />} iconBg="#FFF0F6" iconColor="#EC4899"
              title="Souhaiter les anniversaires"
              triggerHint="Envoyé le jour J à 10h — une fois par an"
              enabled={config.birthday_enabled} onToggle={(v) => update("birthday_enabled", v)}
              infoTitle="Message d'anniversaire client(e)"
              infoContent={`Déclencheur : Le jour de l'anniversaire du/de la client(e), à 10h du matin.\n\nQui reçoit : Les client(e)s dont vous avez renseigné la date de naissance.\n\nCe qui est envoyé : Un ${config.birthday_channel === "email" ? "email de vœux" : "message push"} avec votre message.\n\nFréquence : Une fois par an.`}
              onSave={handleSave}
              previewSubject={config.birthday_subject} previewMessage={config.birthday_message} previewType="birthday"
              audienceType="birthday"
              testType="birthday" shopName={shopName}
              sentCount={stats.birthdaySentYear} sentLabel="cette année"
            >
              <ChannelPicker value={config.birthday_channel} onChange={(v) => update("birthday_channel", v)}
                emailCount={stats.withBirthdateCount} pushCount={Math.min(stats.pushSegmentCount, stats.withBirthdateCount)} />
              {config.birthday_channel === "email" && (
                <>
                  <VariantChips variants={BIRTHDAY_VARIANTS} onSelect={(v) => { update("birthday_subject", v.subject); update("birthday_message", v.message); }} />
                  <InputField label="Objet de l'email" value={config.birthday_subject} onChange={(v) => update("birthday_subject", v)} />
                  <TextareaField label="Message" value={config.birthday_message} onChange={(v) => update("birthday_message", v)} />
                  <InputField
                    label="Cadeau d'anniversaire (variable {reward})"
                    value={config.birthday_reward_label}
                    onChange={(v) => update("birthday_reward_label", v)}
                    placeholder="ex : -15% sur votre prochaine visite, Pochette offerte…"
                  />
                  <p style={{ fontSize: 11, color: "#AEAEB2", marginTop: -6 }}>Utilisez <code style={{ background: "#F2F2F7", padding: "1px 4px", borderRadius: 4 }}>{"{reward}"}</code> dans le message ou l&apos;objet pour insérer ce libellé.</p>
                </>
              )}
              {config.birthday_channel === "push" && (
                <InputField label="Texte de la notification" value={config.birthday_message} onChange={(v) => update("birthday_message", v)} placeholder="Votre message push (court, 80 car. max)" />
              )}
              {stats.withBirthdateCount === 0 && (
                <div style={{ padding: "10px 12px", background: "#FFFBEB", borderRadius: 10, fontSize: 11, color: "#92610A", border: "1px solid #FDE68A" }}>
                  Aucune date d'anniversaire renseignée. Collectez-les dans les fiches clients.
                </div>
              )}
            </AutomationCard></motion.div>

            {sectionDivider("Programme fidélité")}

            {/* Loyalty milestone */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Trophy size={20} />} iconBg="#FFF9E6" iconColor="#F59E0B"
              title="Célébrer les étapes de fidélité"
              triggerHint={`Déclenché tous les ${config.loyalty_milestone_visits} passages`}
              enabled={config.loyalty_milestone_enabled} onToggle={(v) => update("loyalty_milestone_enabled", v)}
              infoTitle="Paliers intermédiaires de fidélité"
              infoContent={`Déclencheur : Un(e) client(e) atteint un multiple de ${config.loyalty_milestone_visits} passages — donc à ${config.loyalty_milestone_visits}, ${config.loyalty_milestone_visits * 2}, ${config.loyalty_milestone_visits * 3}… visites.\n\nDifférence avec "Récompense débloquée" : cet email est une célébration à chaque étape, sans coupon. La récompense, elle, arrive uniquement quand la carte fidélité est COMPLÈTE et qu'un bon est généré.\n\nConseil : si votre carte est à ${config.loyalty_milestone_visits} passages, n'activez pas les deux en même temps — choisissez l'un ou l'autre.\n\nVariables disponibles : {firstName}, {visits}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.loyalty_milestone_subject} previewMessage={config.loyalty_milestone_message} previewType="loyalty_milestone" previewVisits={config.loyalty_milestone_visits}
              audienceType="loyalty_milestone"
              testType="loyalty_milestone" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Palier (en nombre de passages)
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={3} max={30} step={1} value={config.loyalty_milestone_visits}
                    onChange={(e) => update("loyalty_milestone_visits", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#F59E0B" }} />
                  <span style={{ width: 62, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF9E6", color: "#92610A", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                    {config.loyalty_milestone_visits} visit.
                  </span>
                </div>
              </div>
              <VariantChips variants={MILESTONE_VARIANTS} onSelect={(v) => { update("loyalty_milestone_subject", v.subject); update("loyalty_milestone_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.loyalty_milestone_subject} onChange={(v) => update("loyalty_milestone_subject", v)} />
              <TextareaField label="Message" value={config.loyalty_milestone_message} onChange={(v) => update("loyalty_milestone_message", v)} />
            </AutomationCard></motion.div>

            {/* Reward unlocked */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Gift size={20} />} iconBg="#E8FAF0" iconColor="#15803D"
              title="Récompense débloquée"
              triggerHint="Déclenché quand la carte fidélité est complète et un bon généré"
              enabled={config.reward_unlocked_enabled} onToggle={(v) => update("reward_unlocked_enabled", v)}
              infoTitle="Récompense débloquée (carte complète)"
              infoContent={`Déclencheur : La carte de fidélité d'un(e) client(e) est COMPLÈTE et un bon de réduction a été automatiquement créé.\n\nDifférence avec "Étapes de fidélité" : cet email est actionnable — il dit "venez chercher votre cadeau". L'étape est une célébration en cours de route.\n\nQui reçoit : Le/la client(e) concerné(e), par email, dans les 48h suivant la génération du bon.\n\nCe qui est envoyé : Un email avec le bon de réduction mis en avant — à présenter en boutique.\n\nVariables disponibles : {firstName}, {shopName}`}
              onSave={handleSave}
              previewSubject={config.reward_unlocked_subject} previewMessage={config.reward_unlocked_message} previewType="reward_unlocked"
              audienceType="reward_unlocked"
              testType="reward_unlocked" shopName={shopName}
              sentCount={stats.rewardUnlockedSentMonth}
            >
              <VariantChips variants={REWARD_VARIANTS} onSelect={(v) => { update("reward_unlocked_subject", v.subject); update("reward_unlocked_message", v.message); }} />
              <InputField label="Objet de l'email" value={config.reward_unlocked_subject} onChange={(v) => update("reward_unlocked_subject", v)} />
              <TextareaField label="Message" value={config.reward_unlocked_message} onChange={(v) => update("reward_unlocked_message", v)} />
            </AutomationCard></motion.div>

            {/* Tier almost */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Trophy size={20} />} iconBg="#FBF7EC" iconColor="#C9A84C"
              title="Palier presque atteint"
              triggerHint={`Déclenché quand il reste moins de ${config.tier_almost_threshold} points avant le palier suivant`}
              enabled={config.tier_almost_enabled} onToggle={(v) => update("tier_almost_enabled", v)}
              infoTitle="Palier presque atteint (points)"
              infoContent={`Déclencheur : Un(e) client(e) est à moins de ${config.tier_almost_threshold} points de la prochaine récompense.\n\nQui reçoit : Les client(e)s en mode "points" opt-in, qui entrent dans la fenêtre de proximité.\n\nGoal Gradient Effect : plus on est proche du but, plus on s'implique. Cet email crée une impulsion d'achat au bon moment.\n\nVariables disponibles : {firstName}, {shopName}, {points}, {remaining}, {nextTier}, {threshold}`}
              onSave={handleSave}
              previewSubject={config.tier_almost_subject} previewMessage={config.tier_almost_message} previewType="tier_almost"
              audienceType="tier_almost"
              testType="tier_almost" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Prévenir quand il reste moins de X points
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={5} max={100} step={5} value={config.tier_almost_threshold}
                    onChange={(e) => update("tier_almost_threshold", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#C9A84C" }} />
                  <span style={{ width: 62, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FBF7EC", color: "#92610A", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                    {config.tier_almost_threshold} pts
                  </span>
                </div>
              </div>
              <InputField label="Objet de l'email" value={config.tier_almost_subject} onChange={(v) => update("tier_almost_subject", v)} />
              <TextareaField label="Message" value={config.tier_almost_message} onChange={(v) => update("tier_almost_message", v)} />
            </AutomationCard></motion.div>

            {sectionDivider("Bons & points")}

            {/* Offer expiring */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Clock size={20} />} iconBg="#FFF1F2" iconColor="#E11D48"
              title="Offre bientôt expirée"
              triggerHint={`Rappels à J-${config.offer_expiring_reminder_days} et J-${config.offer_expiring_second_reminder}`}
              enabled={config.offer_expiring_enabled} onToggle={(v) => update("offer_expiring_enabled", v)}
              infoTitle="Rappel d'expiration d'offre"
              infoContent={`Déclencheur : Une offre (bon de réduction) d'un(e) client(e) arrive à expiration.\n\nDeux rappels sont envoyés : le premier ${config.offer_expiring_reminder_days} jours avant, le second ${config.offer_expiring_second_reminder} jours avant.\n\nVariables disponibles : {firstName}, {shopName}, {days}`}
              onSave={handleSave}
              previewSubject={config.offer_expiring_subject} previewMessage={config.offer_expiring_message} previewType="offer_expiring"
              audienceType="offer_expiring"
              testType="offer_expiring" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Premier rappel (jours avant expiration)
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={3} max={30} step={1} value={config.offer_expiring_reminder_days}
                    onChange={(e) => update("offer_expiring_reminder_days", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#E11D48" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF1F2", color: "#BE123C", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    J-{config.offer_expiring_reminder_days}
                  </span>
                </div>
              </div>
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Second rappel (jours avant expiration)
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={1} max={7} step={1} value={config.offer_expiring_second_reminder}
                    onChange={(e) => update("offer_expiring_second_reminder", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#E11D48" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF1F2", color: "#BE123C", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    J-{config.offer_expiring_second_reminder}
                  </span>
                </div>
              </div>
              <InputField label="Objet de l'email" value={config.offer_expiring_subject} onChange={(v) => update("offer_expiring_subject", v)} />
              <TextareaField label="Message" value={config.offer_expiring_message} onChange={(v) => update("offer_expiring_message", v)} />
            </AutomationCard></motion.div>

            {/* Points expiring */}
            <motion.div variants={listItem}><AutomationCard
              icon={<Zap size={20} />} iconBg="#FFF7ED" iconColor="#EA580C"
              title="Points bientôt expirés"
              triggerHint={`Rappel ${config.points_expiring_warning_days}j avant expiration`}
              enabled={config.points_expiring_enabled} onToggle={(v) => update("points_expiring_enabled", v)}
              infoTitle="Rappel d'expiration de points"
              infoContent={`Déclencheur : Les points d'un(e) client(e) arrivent à expiration.\n\nUn email est envoyé ${config.points_expiring_warning_days} jours avant la date d'expiration.\n\nVariables disponibles : {firstName}, {shopName}, {points}, {days}`}
              onSave={handleSave}
              previewSubject={config.points_expiring_subject} previewMessage={config.points_expiring_message} previewType="points_expiring"
              audienceType="points_expiring"
              testType="points_expiring" shopName={shopName}
            >
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: T.textQ, marginBottom: 6 }}>
                  Rappel avant expiration (jours)
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="range" min={7} max={60} step={1} value={config.points_expiring_warning_days}
                    onChange={(e) => update("points_expiring_warning_days", Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#EA580C" }} />
                  <span style={{ width: 52, textAlign: "center", padding: "4px 10px", borderRadius: 8, background: "#FFF7ED", color: "#C2410C", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                    {config.points_expiring_warning_days}j
                  </span>
                </div>
              </div>
              <InputField label="Objet de l'email" value={config.points_expiring_subject} onChange={(v) => update("points_expiring_subject", v)} />
              <TextareaField label="Message" value={config.points_expiring_message} onChange={(v) => update("points_expiring_message", v)} />
            </AutomationCard></motion.div>
          </>
        )}
      </motion.div>

      {/* Footer info */}
      <div style={{ background: T.accentLight, border: "1px solid #C7CCFF", borderRadius: 16, padding: "12px 16px", display: "flex", alignItems: "flex-start", gap: 10 }}>
        <Bot size={16} color={T.accent} style={{ marginTop: 1, flexShrink: 0 }} />
        <p style={{ fontSize: 12, color: "#3730A3", lineHeight: 1.6, margin: 0 }}>
          Les messages partent à 10h du matin. La relance absence n'est envoyée qu'une fois par période d'inactivité. Les anniversaires sont envoyés une fois par an.
        </p>
      </div>

    </motion.div>
  );
}
