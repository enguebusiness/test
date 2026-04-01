"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, Download, ShieldAlert } from "lucide-react";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const ACTION_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  "customer.register":        { label: "Inscription",           color: T.accent,   bg: T.accentLight },
  "customer.delete":          { label: "Suppression",           color: "#DC2626",  bg: "#FFE5E5" },
  "visit.create":             { label: "Passage",               color: "#15803D",  bg: "#E8FAF0" },
  "voucher.redeem":           { label: "Bon utilisé",           color: "#92610A",  bg: "#FFF9E6" },
  "deletion_request.create":  { label: "Demande suppression",   color: "#C2410C",  bg: "#FFF3E0" },
  "deletion_request.approve": { label: "Suppression approuvée", color: "#DC2626",  bg: "#FFE5E5" },
  "deletion_request.reject":  { label: "Demande refusée",       color: T.textTer,  bg: "#F2F2F7" },
  "alert.mass_delete":        { label: "⚠ ALERTE MASSE",        color: "#DC2626",  bg: "#FFE5E5" },
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 2) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hier";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function downloadCSV(logs: any[]) {
  const header = ["Action", "Rôle", "Détail", "Date", "IP", "ID ressource"];
  const rows = logs.map((log) => {
    const meta = (log.metadata as Record<string, unknown>) ?? {};
    const baseDetail = (meta.customer_email as string) ?? (meta.email as string) ?? (meta.name as string) ?? (log.resource_id ? `#${(log.resource_id as string).slice(0, 8)}` : "");
    const sellerParts = [meta.added_by, meta.store_location].filter(Boolean);
    const detail = sellerParts.length ? `${baseDetail} — ${sellerParts.join(", ")}` : baseDetail;
    return [ACTION_LABELS[log.action]?.label ?? log.action, log.user_role ?? "", detail, new Date(log.created_at).toISOString(), log.ip ?? "", log.resource_id ?? ""];
  });
  const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `audit_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

interface Log {
  id: string; action: string; user_role: string | null; resource_id: string | null;
  metadata: unknown; created_at: string; ip: string | null;
}

const inputStyle = { background: "#FFFFFF", border: "1px solid #E5E5EA", color: T.text };

export function AuditFilters({ logs }: { logs: Log[] }) {
  const [search, setSearch] = useState("");
  const [filterAction, setFilterAction] = useState("all");
  const [filterRole, setFilterRole] = useState("all");

  const allActions = useMemo(() => Array.from(new Set(logs.map((l) => l.action))), [logs]);
  const allRoles = useMemo(() => Array.from(new Set(logs.map((l) => l.user_role).filter(Boolean))), [logs]);
  const alerts = useMemo(() => logs.filter((l) => l.action === "alert.mass_delete"), [logs]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return logs.filter((log) => {
      if (filterAction !== "all" && log.action !== filterAction) return false;
      if (filterRole !== "all" && log.user_role !== filterRole) return false;
      if (q) {
        const meta = (log.metadata as Record<string, unknown>) ?? {};
        const detail = [meta.customer_email, meta.email, meta.name, log.resource_id, log.user_role, log.action].join(" ").toLowerCase();
        if (!detail.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, filterAction, filterRole]);

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {alerts.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl p-4" style={{ background: "#FFF5F5", border: "1px solid #FECACA" }}>
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "#DC2626" }} />
          <div>
            <p className="font-semibold text-sm" style={{ color: "#DC2626" }}>Suppressions en masse détectées</p>
            <p className="mt-0.5 text-xs" style={{ color: "#EF4444" }}>
              {alerts.length} alerte{alerts.length > 1 ? "s" : ""} dans les dernières 24h.
              Vérifiez les entrées <span className="font-mono">ALERTE MASSE</span> ci-dessous.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: T.textQ }} />
          <input
            type="text"
            placeholder="Rechercher un client, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl pl-9 pr-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
            style={inputStyle}
          />
        </div>

        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="rounded-xl px-3 py-2 text-[13px] outline-none cursor-pointer"
          style={inputStyle}
        >
          <option value="all">Toutes les actions</option>
          {allActions.map((a) => (
            <option key={a} value={a}>{ACTION_LABELS[a]?.label ?? a}</option>
          ))}
        </select>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="rounded-xl px-3 py-2 text-[13px] outline-none cursor-pointer"
          style={inputStyle}
        >
          <option value="all">Tous les rôles</option>
          {allRoles.map((r) => <option key={r} value={r!}>{r}</option>)}
        </select>

        <button
          onClick={() => downloadCSV(filtered)}
          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all hover:opacity-70"
          style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: T.textQ }}>
        {filtered.length} entrée{filtered.length > 1 ? "s" : ""}
        {filtered.length !== logs.length ? ` (filtrées sur ${logs.length})` : ""}
      </p>

      <div className="bento-card overflow-hidden">
        <div
          className="grid grid-cols-[auto_1fr_120px_140px_100px] gap-0 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-widest"
          style={{ borderBottom: "1px solid #F2F2F7", color: T.textQ }}
        >
          <span className="pr-4">Action</span>
          <span>Client(e)</span>
          <span>Vendeur(euse)</span>
          <span>Date</span>
          <span>IP</span>
        </div>

        {filtered.length === 0 && (
          <div className="px-4 py-10 text-center text-sm" style={{ color: T.textQ }}>
            Aucune entrée correspondante
          </div>
        )}

        {filtered.map((log, idx) => {
          const style = ACTION_LABELS[log.action] ?? { label: log.action, color: T.textTer, bg: "#F2F2F7" };
          const meta = (log.metadata as Record<string, unknown>) ?? {};
          const clientDetail = (meta.customer_email as string) ?? (meta.email as string) ?? (meta.name as string) ?? (log.resource_id ? log.resource_id.slice(0, 12) + "…" : "—");
          const sellerName = (meta.added_by as string) ?? null;
          const sellerCity = (meta.store_location as string) ?? null;
          const isAlert = log.action === "alert.mass_delete";

          return (
            <div
              key={log.id}
              className="grid grid-cols-[auto_1fr_120px_140px_100px] items-center gap-0 px-4 py-3"
              style={{
                borderTop: idx > 0 ? "1px solid #F2F2F7" : undefined,
                background: isAlert ? "#FFF5F5" : undefined,
              }}
            >
              <div className="pr-4 flex items-center gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                  style={{ background: style.bg, color: style.color }}
                >
                  {style.label}
                </span>
              </div>
              <span className="text-[11px] truncate pr-4" style={{ color: T.textSec }}>{clientDetail}</span>
              <div className="pr-3 min-w-0">
                {sellerName && <p className="text-[11px] truncate" style={{ color: T.textSec }}>{sellerName}</p>}
                {sellerCity && <p className="text-[10px] truncate" style={{ color: T.textQ }}>{sellerCity}</p>}
                {!sellerName && !sellerCity && <span className="text-[11px]" style={{ color: T.textQ }}>—</span>}
              </div>
              <span className="text-[11px] whitespace-nowrap" style={{ color: T.textTer }}>{relativeTime(log.created_at)}</span>
              <span className="font-mono text-[10px]" style={{ color: T.textQ, fontVariantNumeric: "tabular-nums" }}>{log.ip ?? "—"}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
