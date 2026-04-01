"use client";

import { useState, useEffect, useTransition } from "react";
import { Gift, Users, Send, RefreshCw, Check, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { listContainer, listItem, pageEnter } from "@/lib/motion";

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
  bg: "#F8F9FA", border: "#E5E5EA",
};

const inputStyle: React.CSSProperties = {
  background: "#FAFAFA", border: `1px solid ${T.border}`, color: T.text,
  borderRadius: 12, padding: "10px 14px", fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box",
};

interface Stats {
  eligible: number;
  totalSent: number;
  totalConversions: number;
  codes: Array<{
    id: string;
    code: string;
    sent_at: string | null;
    customer: { id: string; first_name: string | null; last_name: string | null; email: string } | null;
    conversions: number;
  }>;
}

export default function CampagneParrainagePage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const [reward,        setReward]        = useState("1 séance offerte");
  const [filleuleReward, setFilleuleReward] = useState("");
  const [minVisits, setMinVisits] = useState(3);
  const [onlyNew, setOnlyNew] = useState(true);
  const [showCodes, setShowCodes] = useState(false);

  const [result, setResult] = useState<{ sent: number; errors: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchStats = () => {
    setLoading(true);
    fetch("/api/admin/campagne-parrainage")
      .then((r) => r.json())
      .then((data) => {
        setStats(data);
        if (data.referrerReward) setReward(data.referrerReward);
        if (data.refereeReward)  setFilleuleReward(data.refereeReward);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchStats(); }, []);

  const launch = () => {
    if (!reward.trim()) return;
    setError(null);
    setResult(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/campagne-parrainage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rewardDescription: reward.trim(), filleuleReward: filleuleReward.trim() || null, minVisits, onlyNew }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); return; }
      setResult(data);
      fetchStats();
    });
  };

  return (
    <motion.div {...pageEnter} style={{ maxWidth: 720, margin: "0 auto" }} className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Parrainage client</h1>
        <p className="mt-1 text-sm" style={{ color: T.textTer }}>
          Envoyez un lien de parrainage unique à vos clientes fidèles. Quand leur amie vient pour la première fois, elles gagnent une récompense.
        </p>
      </div>

      {/* ── Comment ça marche ── */}
      <div className="rounded-2xl p-5 space-y-3" style={{ background: T.accentLight, border: `1px solid #C7CCFF` }}>
        <p className="text-sm font-bold" style={{ color: T.accent }}>Comment ça marche ?</p>
        <div className="grid gap-2" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
          {[
            { n: "1", t: "Vous lancez la campagne", d: "Vos clientes avec 3+ visites reçoivent un email avec leur lien personnel." },
            { n: "2", t: "Elles partagent le lien", d: "Leurs amies réservent en ligne via ce lien unique, tracé automatiquement." },
            { n: "3", t: "Elles gagnent leur récompense", d: "Dès la première séance terminée, la marraine reçoit son cadeau par email." },
          ].map(({ n, t, d }) => (
            <div key={n} className="rounded-xl p-4" style={{ background: "rgba(255,255,255,0.7)" }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-black" style={{ background: T.accent, color: "#fff" }}>{n}</span>
                <span className="text-sm font-bold" style={{ color: T.text }}>{t}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: T.textSec }}>{d}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Stats ── */}
      <motion.div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1fr 1fr" }} variants={listContainer} initial="hidden" animate="show">
        {[
          { icon: Users, label: "Clientes éligibles", value: loading ? "…" : String(stats?.eligible ?? 0), color: "#5865F2", bg: "#EEF0FF" },
          { icon: Send, label: "Codes envoyés", value: loading ? "…" : String(stats?.totalSent ?? 0), color: "#0EA5E9", bg: "#E0F2FE" },
          { icon: Gift, label: "Conversions", value: loading ? "…" : String(stats?.totalConversions ?? 0), color: "#22C55E", bg: "#E8FAF0" },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <motion.div key={label} variants={listItem} className="rounded-2xl p-5" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0" style={{ background: bg }}>
                <Icon className="h-5 w-5" style={{ color }} />
              </div>
              <div>
                <p className="text-2xl font-black" style={{ color: T.text }}>{value}</p>
                <p className="text-xs" style={{ color: T.textTer }}>{label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Configuration ── */}
      <div className="rounded-2xl p-6 space-y-5" style={{ background: "#fff", border: `1px solid ${T.border}` }}>
        <p className="text-base font-bold" style={{ color: T.text }}>Configurer la campagne</p>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
            Récompense pour la marraine
          </label>
          <input
            type="text"
            value={reward}
            onChange={(e) => setReward(e.target.value)}
            placeholder="ex : 1 séance offerte, -20% sur la prochaine visite…"
            style={inputStyle}
          />
          <p className="text-[11px]" style={{ color: T.textTer }}>
            Ce texte apparaît dans l'email d'invitation et dans l'email de récompense.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
            Récompense pour la filleule (optionnel)
          </label>
          <input
            type="text"
            value={filleuleReward}
            onChange={(e) => setFilleuleReward(e.target.value)}
            placeholder="ex : -10% sur la première séance, 1 soin offert…"
            style={inputStyle}
          />
          <p className="text-[11px]" style={{ color: T.textTer }}>
            Si renseigné, la nouvelle cliente reçoit aussi un email de bienvenue avec ce cadeau.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: T.textQ }}>
            Nombre minimum de visites
          </label>
          <div className="flex items-center gap-3">
            {[2, 3, 5, 10].map((v) => (
              <button
                key={v}
                onClick={() => setMinVisits(v)}
                className="rounded-xl px-4 py-2 text-sm font-semibold transition-all"
                style={minVisits === v
                  ? { background: T.accent, color: "#fff", border: `1px solid ${T.accent}` }
                  : { background: "#F2F2F7", color: T.textSec, border: "1px solid transparent" }}
              >
                {v}+
              </button>
            ))}
          </div>
          <p className="text-[11px]" style={{ color: T.textTer }}>
            Seules les clientes ayant au moins {minVisits} visites reçoivent la campagne.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            role="switch"
            aria-checked={onlyNew}
            onClick={() => setOnlyNew(!onlyNew)}
            className="relative h-6 w-11 rounded-full transition-colors"
            style={{ background: onlyNew ? T.accent : "#E5E5EA" }}
          >
            <span
              className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
              style={{ transform: onlyNew ? "translateX(20px)" : "translateX(2px)" }}
            />
          </button>
          <div>
            <p className="text-sm font-medium" style={{ color: T.text }}>Ne cibler que les nouvelles clientes</p>
            <p className="text-[11px]" style={{ color: T.textTer }}>
              Si activé, les clientes qui ont déjà reçu un lien ne seront pas re-contactées.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm" style={{ background: "#FFF5F5", border: "1px solid #FFD0D0", color: "#FF3B30" }}>
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {result && (
          <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium" style={{ background: "#E8FAF0", border: "1px solid #BBF7D0", color: "#15803D" }}>
            <Check className="h-4 w-4 shrink-0" />
            {result.sent} email{result.sent > 1 ? "s" : ""} envoyé{result.sent > 1 ? "s" : ""}
            {result.errors > 0 && ` — ${result.errors} erreur${result.errors > 1 ? "s" : ""}`}
          </div>
        )}

        <button
          onClick={launch}
          disabled={isPending || !reward.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all disabled:opacity-30"
          style={{ background: T.accent, color: "#fff" }}
        >
          {isPending ? (
            <><RefreshCw className="h-4 w-4 animate-spin" /> Envoi en cours…</>
          ) : (
            <><Send className="h-4 w-4" /> Lancer la campagne</>
          )}
        </button>
      </div>

      {/* ── Liste des codes ── */}
      {(stats?.codes?.length ?? 0) > 0 && (
        <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
          <button
            onClick={() => setShowCodes(!showCodes)}
            className="flex w-full items-center justify-between px-5 py-4"
            style={{ background: "#fff" }}
          >
            <span className="text-sm font-bold" style={{ color: T.text }}>
              Codes générés ({stats?.codes.length ?? 0})
            </span>
            {showCodes
              ? <ChevronUp className="h-4 w-4" style={{ color: T.textTer }} />
              : <ChevronDown className="h-4 w-4" style={{ color: T.textTer }} />
            }
          </button>

          {showCodes && (
            <motion.div style={{ borderTop: `1px solid ${T.border}` }} variants={listContainer} initial="hidden" animate="show">
              {stats!.codes.map((c) => (
                <motion.div
                  key={c.id}
                  variants={listItem}
                  className="flex items-center justify-between px-5 py-3"
                  style={{ borderBottom: `1px solid ${T.bg}` }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: T.text }}>
                      {c.customer?.first_name ?? ""} {c.customer?.last_name ?? ""}
                    </p>
                    <p className="text-xs truncate" style={{ color: T.textTer }}>{c.customer?.email}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg" style={{ background: "#F2F2F7", color: T.textSec }}>
                      {c.code}
                    </span>
                    {c.conversions > 0 ? (
                      <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: "#15803D" }}>
                        <Check className="h-3 w-3" /> {c.conversions}
                      </span>
                    ) : (
                      <span className="text-xs" style={{ color: T.textQ }}>
                        {c.sent_at ? "envoyé" : "non envoyé"}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
}
