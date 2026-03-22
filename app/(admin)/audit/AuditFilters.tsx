"use client";

import { useState, useMemo } from "react";
import { Search, Download, ShieldAlert } from "lucide-react";

const ACTION_LABELS: Record<string, { label: string; dot: string }> = {
  "customer.register":        { label: "Inscription",           dot: "bg-blue-400/60" },
  "customer.delete":          { label: "Suppression",           dot: "bg-red-400/60" },
  "visit.create":             { label: "Passage",               dot: "bg-emerald-400/60" },
  "voucher.redeem":           { label: "Bon utilisé",           dot: "bg-yellow-400/60" },
  "deletion_request.create":  { label: "Demande suppression",   dot: "bg-orange-400/60" },
  "deletion_request.approve": { label: "Suppression approuvée", dot: "bg-red-500/70" },
  "deletion_request.reject":  { label: "Demande refusée",       dot: "bg-white/30" },
  "alert.mass_delete":        { label: "⚠ ALERTE MASSE",        dot: "bg-red-500" },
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
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function downloadCSV(logs: any[]) {
  const header = ["Action", "Rôle", "Détail", "Date", "IP", "ID ressource"];
  const rows = logs.map((log) => {
    const meta = (log.metadata as Record<string, unknown>) ?? {};
    const baseDetail =
      (meta.customer_email as string) ??
      (meta.email as string) ??
      (meta.name as string) ??
      (log.resource_id ? `#${(log.resource_id as string).slice(0, 8)}` : "");
    const sellerParts = [meta.added_by, meta.store_location].filter(Boolean);
    const detail = sellerParts.length ? `${baseDetail} — ${sellerParts.join(", ")}` : baseDetail;
    const style = ACTION_LABELS[log.action];
    return [
      style?.label ?? log.action,
      log.user_role ?? "",
      detail,
      new Date(log.created_at).toISOString(),
      log.ip ?? "",
      log.resource_id ?? "",
    ];
  });
  const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `audit_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

interface Log {
  id: string;
  action: string;
  user_role: string | null;
  resource_id: string | null;
  metadata: unknown;
  created_at: string;
  ip: string | null;
}

export function AuditFilters({ logs }: { logs: Log[] }) {
  const [search, setSearch] = useState("");
  const [filterAction, setFilterAction] = useState("all");
  const [filterRole, setFilterRole] = useState("all");

  const allActions = useMemo(() => Array.from(new Set(logs.map((l) => l.action))), [logs]);
  const allRoles = useMemo(
    () => Array.from(new Set(logs.map((l) => l.user_role).filter(Boolean))),
    [logs]
  );
  const alerts = useMemo(() => logs.filter((l) => l.action === "alert.mass_delete"), [logs]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return logs.filter((log) => {
      if (filterAction !== "all" && log.action !== filterAction) return false;
      if (filterRole !== "all" && log.user_role !== filterRole) return false;
      if (q) {
        const meta = (log.metadata as Record<string, unknown>) ?? {};
        const detail = [
          meta.customer_email,
          meta.email,
          meta.name,
          log.resource_id,
          log.user_role,
          log.action,
        ]
          .join(" ")
          .toLowerCase();
        if (!detail.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, filterAction, filterRole]);

  const selectStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.6)",
  };

  return (
    <div className="space-y-6">
      {/* Alerte masse */}
      {alerts.length > 0 && (
        <div
          className="flex items-start gap-3 rounded-xl p-4"
          style={{
            background: "rgba(239,68,68,0.07)",
            border: "0.5px solid rgba(239,68,68,0.25)",
          }}
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="font-semibold text-red-300 text-sm">
              Suppressions en masse détectées
            </p>
            <p className="mt-0.5 text-xs text-red-400/70">
              {alerts.length} alerte{alerts.length > 1 ? "s" : ""} dans les dernières 24h.
              Vérifiez les entrées{" "}
              <span className="font-mono text-red-400">ALERTE MASSE</span> ci-dessous.
            </p>
          </div>
        </div>
      )}

      {/* Barre de filtres */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Recherche */}
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5"
            style={{ color: "rgba(229,229,229,0.3)" }}
          />
          <input
            type="text"
            placeholder="Rechercher un client, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-1"
            style={{
              ...selectStyle,
              color: "rgba(229,229,229,0.8)",
              fontSize: "13px",
            }}
          />
        </div>

        {/* Filtre action */}
        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="rounded-lg px-3 py-2 text-[13px] outline-none cursor-pointer"
          style={selectStyle}
        >
          <option value="all">Toutes les actions</option>
          {allActions.map((a) => (
            <option key={a} value={a}>
              {ACTION_LABELS[a]?.label ?? a}
            </option>
          ))}
        </select>

        {/* Filtre rôle */}
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="rounded-lg px-3 py-2 text-[13px] outline-none cursor-pointer"
          style={selectStyle}
        >
          <option value="all">Tous les rôles</option>
          {allRoles.map((r) => (
            <option key={r} value={r!}>
              {r}
            </option>
          ))}
        </select>

        {/* Export */}
        <button
          onClick={() => downloadCSV(filtered)}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] transition-colors hover:text-white/70"
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "0.5px solid rgba(229,229,229,0.13)",
            color: "rgba(229,229,229,0.45)",
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Compteur */}
      <p className="text-[10px] font-medium uppercase tracking-widest text-white/25">
        {filtered.length} entrée{filtered.length > 1 ? "s" : ""}
        {filtered.length !== logs.length ? ` (filtrées sur ${logs.length})` : ""}
      </p>

      {/* Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        {/* Header */}
        <div
          className="grid grid-cols-[auto_1fr_120px_140px_100px] gap-0 px-4 py-2.5 text-[10px] font-medium uppercase tracking-widest text-white/25"
          style={{ borderBottom: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          <span className="pr-4">Action</span>
          <span>Cliente</span>
          <span>Vendeuse</span>
          <span>Date</span>
          <span>IP</span>
        </div>

        {filtered.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-white/25">
            Aucune entrée correspondante
          </div>
        )}

        {filtered.map((log, idx) => {
          const style = ACTION_LABELS[log.action] ?? { label: log.action, dot: "bg-white/20" };
          const meta = (log.metadata as Record<string, unknown>) ?? {};
          const clientDetail =
            (meta.customer_email as string) ??
            (meta.email as string) ??
            (meta.name as string) ??
            (log.resource_id ? log.resource_id.slice(0, 12) + "…" : "—");
          const sellerName = (meta.added_by as string) ?? null;
          const sellerCity = (meta.store_location as string) ?? null;

          const isAlert = log.action === "alert.mass_delete";

          return (
            <div
              key={log.id}
              className="grid grid-cols-[auto_1fr_120px_140px_100px] items-center gap-0 px-4 py-3"
              style={{
                borderTop: idx > 0 ? "0.5px solid rgba(229,229,229,0.06)" : undefined,
                background: isAlert ? "rgba(239,68,68,0.05)" : undefined,
              }}
            >
              {/* Action badge */}
              <div className="pr-4 flex items-center gap-2">
                <div className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                <span className="text-[11px] text-white/60 whitespace-nowrap">{style.label}</span>
              </div>
              {/* Cliente */}
              <span className="text-[11px] text-white/55 truncate pr-4">{clientDetail}</span>
              {/* Vendeuse */}
              <div className="pr-3 min-w-0">
                {sellerName ? (
                  <p className="text-[11px] text-white/60 truncate">{sellerName}</p>
                ) : null}
                {sellerCity ? (
                  <p className="text-[10px] text-white/25 truncate">{sellerCity}</p>
                ) : null}
                {!sellerName && !sellerCity && (
                  <span className="text-[11px] text-white/20">—</span>
                )}
              </div>
              {/* Date */}
              <span className="text-[11px] text-white/30 whitespace-nowrap">
                {relativeTime(log.created_at)}
              </span>
              {/* IP */}
              <span
                className="font-mono text-[10px] text-white/20"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {log.ip ?? "—"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
