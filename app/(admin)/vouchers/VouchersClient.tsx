"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Dices, X, Copy, Check, ExternalLink, Tag, Calendar, CircleCheck, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

function formatExpiry(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Expiré";
  const days = Math.ceil(diff / 86_400_000);
  if (days === 1) return "Expire demain";
  if (days < 30) return `Expire dans ${days}j`;
  return `Expire dans ${Math.round(days / 30)} mois`;
}

function discountLabel(pct: number): string {
  return pct > 0 ? `-${pct}%` : "Cadeau";
}

type DetailItem =
  | { kind: "voucher"; item: any }
  | { kind: "spin"; item: any };

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function DetailPanel({ detail, onClose }: { detail: DetailItem; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isVoucher = detail.kind === "voucher";
  const item = detail.item;
  const customer = item.customer as any;
  const name = customer?.first_name ?? customer?.email ?? "—";
  const initial = (customer?.first_name?.[0] ?? customer?.email?.[0] ?? "?").toUpperCase();

  const status = isVoucher
    ? (item.redeemed_at ? "used" : new Date(item.expires_at) <= new Date() ? "expired" : "active")
    : (item.redeemed_at ? "used" : new Date(new Date(item.spun_at).getTime() + 7 * 86_400_000) <= new Date() ? "expired" : "active");

  const statusConfig = {
    active:  { label: "Actif",   bg: "#E8FAF0", color: "#15803D", border: "#BBF7D0" },
    used:    { label: "Utilisé", bg: "#EEF0FF", color: "#5865F2", border: "#C7CCFF" },
    expired: { label: "Expiré",  bg: "#F2F2F7", color: "#8E8E93", border: "#E5E5EA" },
  }[status];

  return (
    <>
      {/* Overlay */}
      <motion.div
        className="fixed inset-0 z-40 bg-black/20"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        className="fixed right-0 top-0 z-50 h-full w-full max-w-sm overflow-y-auto"
        style={{ background: "#FFFFFF", boxShadow: "-8px 0 32px rgba(0,0,0,0.08)", borderLeft: "1px solid #E5E5EA" }}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4" style={{ background: "#FFFFFF", borderBottom: "1px solid #F2F2F7" }}>
          <p className="text-sm font-semibold" style={{ color: T.text }}>
            {isVoucher ? "Bon de fidélité" : "Lot roue de la fortune"}
          </p>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[#F2F2F7]"
            style={{ color: T.textQ }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">

          {/* Client */}
          <div className="flex items-center gap-3 rounded-2xl p-4" style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}>
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black"
              style={isVoucher
                ? { background: T.accentLight, color: T.accent }
                : { background: "#FAF0FF", color: "#9333EA" }}
            >
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold" style={{ color: T.text }}>{name}</p>
              <p className="truncate text-xs" style={{ color: T.textTer }}>{customer?.email ?? "—"}</p>
            </div>
            {customer?.id && (
              <Link
                href={`/admin/customers/${customer.id}`}
                className="flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors hover:opacity-80"
                style={{ background: T.accentLight, color: T.accent }}
              >
                Fiche <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          {/* Status */}
          <div className="flex items-center justify-between">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: statusConfig.bg, color: statusConfig.color, border: `1px solid ${statusConfig.border}` }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: statusConfig.color }} />
              {statusConfig.label}
            </span>
          </div>

          {/* Contenu principal */}
          {isVoucher ? (
            <div className="space-y-4">
              {/* Remise */}
              <div className="rounded-2xl p-5 text-center" style={{ background: T.accentLight, border: "1px solid #C7CCFF" }}>
                <p className="text-4xl font-black tabular-nums" style={{ color: T.accent }}>
                  {discountLabel(item.discount_pct)}
                </p>
                {item.reward_label && (
                  <p className="mt-1 text-sm" style={{ color: "#4338CA" }}>{item.reward_label}</p>
                )}
              </div>

              {/* Code */}
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Code à présenter en boutique</p>
                <button
                  onClick={() => handleCopy(item.code)}
                  className="flex w-full items-center justify-between rounded-xl px-4 py-3 transition-colors hover:bg-[#F2F2F7]"
                  style={{ background: "#F8F9FA", border: "1px solid #E5E5EA" }}
                >
                  <span className="font-mono text-base font-bold tracking-widest" style={{ color: T.text }}>{item.code}</span>
                  {copied
                    ? <Check className="h-4 w-4 shrink-0" style={{ color: "#34C759" }} />
                    : <Copy className="h-4 w-4 shrink-0" style={{ color: T.textQ }} />}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Lot */}
              <div className="rounded-2xl p-5 text-center" style={{ background: "#FAF0FF", border: "1px solid #E9D5FF" }}>
                <Dices className="mx-auto mb-2 h-7 w-7" style={{ color: "#9333EA" }} />
                <p className="text-xl font-black" style={{ color: "#7E22CE" }}>
                  {item.prize_label ?? "Lot gagné"}
                </p>
                {item.prize_description && (
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "#9333EA" }}>{item.prize_description}</p>
                )}
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>Dates</p>
            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid #E5E5EA" }}>
              {isVoucher ? (
                <>
                  <DateRow icon={<Tag className="h-3.5 w-3.5" />} label="Généré le" value={formatDate(item.issued_at)} />
                  <DateRow icon={<Calendar className="h-3.5 w-3.5" />} label={status === "expired" ? "Expiré le" : "Expire le"} value={formatDate(item.expires_at)} accent={status === "active"} />
                  {item.redeemed_at && (
                    <DateRow icon={<CircleCheck className="h-3.5 w-3.5" />} label="Utilisé le" value={formatDate(item.redeemed_at)} green />
                  )}
                </>
              ) : (
                <>
                  <DateRow icon={<Dices className="h-3.5 w-3.5" />} label="Roue tournée le" value={formatDate(item.spun_at)} />
                  <DateRow
                    icon={<Clock className="h-3.5 w-3.5" />}
                    label={status === "expired" ? "Expiré le" : "Expire le"}
                    value={formatDate(new Date(new Date(item.spun_at).getTime() + 7 * 86_400_000).toISOString())}
                    accent={status === "active"}
                  />
                  {item.redeemed_at && (
                    <DateRow icon={<CircleCheck className="h-3.5 w-3.5" />} label="Utilisé le" value={formatDate(item.redeemed_at)} green />
                  )}
                </>
              )}
            </div>
          </div>

        </div>
      </motion.div>
    </>
  );
}

function DateRow({ icon, label, value, accent, green }: {
  icon: React.ReactNode; label: string; value: string; accent?: boolean; green?: boolean;
}) {
  const color = green ? "#15803D" : accent ? T.accent : T.textSec;
  return (
    <div className="flex items-center gap-3 px-4 py-3" style={{ borderTop: "1px solid #F2F2F7" }}>
      <span style={{ color: T.textQ }}>{icon}</span>
      <span className="flex-1 text-xs" style={{ color: T.textTer }}>{label}</span>
      <span className="text-xs font-semibold" style={{ color }}>{value}</span>
    </div>
  );
}

// ─── Row components ──────────────────────────────────────────────────────────

function WheelRow({ spin, dimmed, onSelect, isFirst }: {
  spin: any; dimmed: boolean; onSelect: () => void; isFirst: boolean;
}) {
  const customer = spin.customer as any;
  const initial = (customer?.first_name?.[0] ?? customer?.email?.[0] ?? "?").toUpperCase();
  const name = customer?.first_name ?? customer?.email ?? "—";
  const expiresAt = new Date(new Date(spin.spun_at).getTime() + 7 * 86_400_000);
  const status = spin.redeemed_at ? "used" : expiresAt <= new Date() ? "expired" : "active";

  return (
    <button
      onClick={onSelect}
      className="flex w-full items-center justify-between px-4 py-3 text-left transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA]"
      style={!isFirst ? { borderTop: "1px solid #F2F2F7" } : undefined}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: dimmed ? "#F2F2F7" : "#FAF0FF", color: dimmed ? "#AEAEB2" : "#9333EA" }}
        >
          {initial}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" style={{ color: dimmed ? T.textQ : T.text }}>{name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Dices className="h-3 w-3 shrink-0" style={{ color: dimmed ? "#AEAEB2" : "#9333EA" }} />
            <p className="text-xs truncate" style={{ color: dimmed ? T.textQ : "#9333EA" }}>
              {spin.prize_label ?? "Lot roue"}
            </p>
          </div>
        </div>
      </div>
      <div className="ml-4 shrink-0 text-right">
        <p className="text-xs" style={{ color: T.textQ }}>
          {status === "used"
            ? `Utilisé ${relativeTime(spin.redeemed_at)}`
            : status === "expired"
            ? "Expiré"
            : `Exp. ${expiresAt.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`}
        </p>
      </div>
    </button>
  );
}

function VoucherRow({ voucher, dimmed, onSelect, isFirst }: {
  voucher: any; dimmed: boolean; onSelect: () => void; isFirst: boolean;
}) {
  const customer = voucher.customer as any;
  const initial = (customer?.first_name?.[0] ?? customer?.email?.[0] ?? "?").toUpperCase();
  const name = customer?.first_name ?? customer?.email ?? "—";

  return (
    <button
      onClick={onSelect}
      className="flex w-full items-center justify-between px-4 py-3 text-left transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA]"
      style={!isFirst ? { borderTop: "1px solid #F2F2F7" } : undefined}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: dimmed ? "#F2F2F7" : T.accentLight, color: dimmed ? "#AEAEB2" : T.accent }}
        >
          {initial}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" style={{ color: dimmed ? T.textQ : T.text }}>{name}</p>
          <p className="font-mono text-xs" style={{ color: T.textQ }}>{voucher.code}</p>
        </div>
      </div>
      <div className="ml-4 shrink-0 text-right">
        <p className="text-sm font-bold tabular-nums" style={{ color: dimmed ? T.textQ : T.text }}>
          {discountLabel(voucher.discount_pct)}
        </p>
        <p className="text-xs" style={{ color: T.textQ }}>
          {voucher.redeemed_at
            ? `Utilisé ${relativeTime(voucher.redeemed_at)}`
            : new Date(voucher.expires_at) <= new Date()
            ? `Expiré ${relativeTime(voucher.expires_at)}`
            : formatExpiry(voucher.expires_at)}
        </p>
      </div>
    </button>
  );
}

// ─── Section wrappers ────────────────────────────────────────────────────────

const SECTION_INITIAL = 20;

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const items = React.Children.toArray(children);
  const visible = expanded ? items : items.slice(0, SECTION_INITIAL);
  const hidden = items.length - SECTION_INITIAL;
  return (
    <div>
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>{title}</p>
      <motion.div
        className="bento-card overflow-hidden"
        variants={listContainer}
        initial="hidden"
        animate="show"
      >
        {visible.map((child, i) => (
          <motion.div key={i} variants={listItem}>
            {child}
          </motion.div>
        ))}
        {!expanded && hidden > 0 && (
          <button
            onClick={() => setExpanded(true)}
            className="flex w-full items-center justify-center py-3 text-xs font-medium transition-colors hover:bg-[#F8F9FA]"
            style={{ borderTop: "1px solid #F2F2F7", color: "#5865F2" }}
          >
            Voir {hidden} de plus
          </button>
        )}
      </motion.div>
    </div>
  );
}

// ─── Main client component ────────────────────────────────────────────────────

interface VouchersClientProps {
  active: any[]; used: any[]; expired: any[];
  wheelsActive: any[]; wheelsUsed: any[]; wheelsExpired: any[];
}

export function VouchersClient({ active, used, expired, wheelsActive, wheelsUsed, wheelsExpired }: VouchersClientProps) {
  const [detail, setDetail] = useState<DetailItem | null>(null);

  const openVoucher = (v: any) => setDetail({ kind: "voucher", item: v });
  const openSpin    = (s: any) => setDetail({ kind: "spin",    item: s });

  const empty = active.length + used.length + expired.length + wheelsActive.length + wheelsUsed.length + wheelsExpired.length === 0;

  return (
    <>
      <motion.div
        className="space-y-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        {active.length > 0 && (
          <Section title={`Bons de fidélité — actifs (${active.length})`} count={active.length}>
            {active.map((v, i) => <VoucherRow key={v.id} voucher={v} dimmed={false} onSelect={() => openVoucher(v)} isFirst={i === 0} />)}
          </Section>
        )}
        {wheelsActive.length > 0 && (
          <Section title={`Lots roue — actifs (${wheelsActive.length})`} count={wheelsActive.length}>
            {wheelsActive.map((s, i) => <WheelRow key={s.id} spin={s} dimmed={false} onSelect={() => openSpin(s)} isFirst={i === 0} />)}
          </Section>
        )}
        {used.length > 0 && (
          <Section title={`Bons de fidélité — utilisés (${used.length})`} count={used.length}>
            {used.map((v, i) => <VoucherRow key={v.id} voucher={v} dimmed onSelect={() => openVoucher(v)} isFirst={i === 0} />)}
          </Section>
        )}
        {wheelsUsed.length > 0 && (
          <Section title={`Lots roue — utilisés (${wheelsUsed.length})`} count={wheelsUsed.length}>
            {wheelsUsed.map((s, i) => <WheelRow key={s.id} spin={s} dimmed onSelect={() => openSpin(s)} isFirst={i === 0} />)}
          </Section>
        )}
        {expired.length > 0 && (
          <Section title={`Bons de fidélité — expirés (${expired.length})`} count={expired.length}>
            {expired.map((v, i) => <VoucherRow key={v.id} voucher={v} dimmed onSelect={() => openVoucher(v)} isFirst={i === 0} />)}
          </Section>
        )}
        {wheelsExpired.length > 0 && (
          <Section title={`Lots roue — expirés (${wheelsExpired.length})`} count={wheelsExpired.length}>
            {wheelsExpired.map((s, i) => <WheelRow key={s.id} spin={s} dimmed onSelect={() => openSpin(s)} isFirst={i === 0} />)}
          </Section>
        )}
        {empty && (
          <div className="bento-card px-4 py-10 text-center text-sm" style={{ color: "#AEAEB2" }}>
            Aucun bon ou lot généré pour l&apos;instant
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {detail && <DetailPanel detail={detail} onClose={() => setDetail(null)} />}
      </AnimatePresence>
    </>
  );
}
