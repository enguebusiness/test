"use client";
import React, { useState } from "react";

const JOBS = [
  { value: "customer-birthday", label: "Anniversaire client" },
  { value: "reengagement",      label: "Relance inactivité" },
  { value: "offer-expiring",    label: "Offres expirant bientôt" },
  { value: "appointment-reminders", label: "Rappels RDV" },
];

export function TriggerCronClient() {
  const [job, setJob]       = useState("customer-birthday");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<{ ok: boolean; result: unknown } | null>(null);

  async function trigger() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/supergestion59/trigger-cron", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job }),
      });
      const data = await res.json();
      setResult({ ok: res.ok, result: data });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-4">
      <p className="text-sm font-semibold text-white">Déclencher un cron manuellement</p>
      <div className="flex gap-3 items-center">
        <select
          value={job}
          onChange={e => setJob(e.target.value)}
          className="rounded-lg bg-white/10 border border-white/20 text-white text-sm px-3 py-2 outline-none flex-1"
        >
          {JOBS.map(j => (
            <option key={j.value} value={j.value} style={{ background: "#1c1c1e" }}>{j.label}</option>
          ))}
        </select>
        <button
          onClick={trigger}
          disabled={loading}
          className="rounded-lg px-4 py-2 text-sm font-semibold transition-all"
          style={{ background: loading ? "#48484A" : "#5865F2", color: "#fff", opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "En cours…" : "Lancer"}
        </button>
      </div>
      {result && (
        <div
          className="rounded-lg p-3 text-xs font-mono whitespace-pre-wrap"
          style={{ background: result.ok ? "#0d2b1a" : "#2b0d0d", color: result.ok ? "#4ade80" : "#f87171", border: `1px solid ${result.ok ? "#166534" : "#991b1b"}` }}
        >
          {JSON.stringify(result.result, null, 2)}
        </div>
      )}
    </div>
  );
}
