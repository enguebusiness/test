"use client";

import { useState, useTransition } from "react";
import { CheckCircle } from "lucide-react";

interface Reward {
  id: string;
  name: string;
  points_cost: number;
}

interface Props {
  customerId: string;
  initialBalance: number;
  visitCount: number;
  rewards: Reward[];
  loyaltyMode?: "visits" | "points";
}

const COLORS = ["#22C55E", "#6366F1", "#F59E0B", "#EC4899", "#0EA5E9"];

function extractEmoji(name: string): { emoji: string; label: string } {
  const m = name.match(/^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)\s*/u);
  return m ? { emoji: m[1], label: name.slice(m[0].length).trim() } : { emoji: "🎁", label: name };
}

export function LoyaltyPointsCard({ customerId, initialBalance, visitCount, rewards, loyaltyMode = "points" }: Props) {
  const unitShort = loyaltyMode === "visits" ? "vis." : "pts";
  const unitLabel = loyaltyMode === "visits" ? "Visites" : "Points fidélité";
  const [balance, setBalance] = useState(initialBalance);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [redeemedIds, setRedeemedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const redeem = (reward: Reward) => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/loyalty/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, rewardId: reward.id }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Erreur"); setConfirmId(null); return; }
      setBalance(data.newBalance);
      setRedeemedIds(prev => new Set([...prev, reward.id]));
      setConfirmId(null);
    });
  };

  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: "linear-gradient(145deg, #0B1120, #0F1B2E)" }}>
      <div className="p-5 space-y-4">

        {/* Solde */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-1" style={{ color: "rgba(255,255,255,0.35)" }}>
              {unitLabel}
            </p>
            <div className="flex items-end gap-1.5">
              <span className="text-5xl font-black tabular-nums" style={{ color: "#FBBF24", letterSpacing: "-0.04em" }}>
                {balance}
              </span>
              <span className="mb-1 text-sm font-semibold" style={{ color: "rgba(255,255,255,0.3)" }}>{unitShort}</span>
            </div>
          </div>
          <div className="text-right">
            {loyaltyMode === "points" && (
              <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.3)" }}>1€ = 1 point</p>
            )}
            <p className="text-[10px]" style={{ color: "rgba(255,255,255,0.3)" }}>
              {visitCount} passage{visitCount > 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Rewards */}
        <div className="space-y-2">
          {rewards.map((r, i) => {
            const unlocked = balance >= r.points_cost;
            const alreadyRedeemed = redeemedIds.has(r.id);
            const remaining = r.points_cost - balance;
            const pct = Math.min(100, Math.round((balance / r.points_cost) * 100));
            const { emoji, label } = extractEmoji(r.name);
            const color = COLORS[i % COLORS.length];
            const isConfirming = confirmId === r.id;

            return (
              <div
                key={r.id}
                className="flex items-center gap-3 rounded-xl p-3 transition-all"
                style={{
                  background: alreadyRedeemed ? "rgba(255,255,255,0.03)" : unlocked ? "rgba(34,197,94,0.08)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${alreadyRedeemed ? "rgba(255,255,255,0.04)" : unlocked ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.06)"}`,
                  opacity: alreadyRedeemed ? 0.5 : 1,
                }}
              >
                {/* Emoji circle */}
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                  style={{ background: (unlocked && !alreadyRedeemed) ? `${color}22` : "rgba(255,255,255,0.06)" }}
                >
                  {alreadyRedeemed ? "✓" : emoji}
                </div>

                {/* Name + progress */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate" style={{ color: alreadyRedeemed ? "rgba(255,255,255,0.35)" : unlocked ? "#4ADE80" : "#E2E8F0" }}>
                    {label}
                  </p>
                  {!unlocked && !alreadyRedeemed && (
                    <div className="mt-1 h-1 w-full rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  )}
                  {alreadyRedeemed && (
                    <p className="text-[10px] mt-0.5" style={{ color: "rgba(255,255,255,0.25)" }}>Appliqué</p>
                  )}
                </div>

                {/* Action */}
                <div className="shrink-0">
                  {alreadyRedeemed ? (
                    <CheckCircle className="h-4 w-4" style={{ color: "rgba(255,255,255,0.25)" }} />
                  ) : unlocked ? (
                    isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setConfirmId(null)}
                          className="rounded-lg px-2 py-1 text-[10px] font-semibold"
                          style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.5)" }}
                        >
                          Non
                        </button>
                        <button
                          onClick={() => redeem(r)}
                          disabled={isPending}
                          className="rounded-lg px-2.5 py-1 text-[10px] font-bold disabled:opacity-40"
                          style={{ background: "#22C55E", color: "#fff" }}
                        >
                          {isPending ? "…" : "Oui"}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmId(r.id)}
                        className="rounded-full px-3 py-1.5 text-[11px] font-bold transition-all hover:opacity-80"
                        style={{ background: "#22C55E", color: "#fff" }}
                      >
                        Appliquer
                      </button>
                    )
                  ) : (
                    <p className="text-xs font-bold tabular-nums" style={{ color: "#A5B4FC" }}>-{remaining}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-xs text-center" style={{ color: "#FCA5A5" }}>{error}</p>
        )}
      </div>
    </div>
  );
}
