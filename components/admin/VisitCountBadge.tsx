import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface VisitCountBadgeProps {
  count: number;
  threshold?: number;
  size?: "sm" | "lg";
}

export function VisitCountBadge({
  count,
  threshold = 10,
  size = "lg",
}: VisitCountBadgeProps) {
  const progress = count % threshold;
  const isReward = count > 0 && count % threshold === 0;
  const remaining = threshold - progress;

  if (isReward) {
    return (
      <div
        className="flex items-center gap-2 rounded-lg px-4 py-3"
        style={{
          background: "rgba(234,179,8,0.08)",
          border: "0.5px solid rgba(234,179,8,0.22)",
        }}
      >
        <Sparkles className="h-5 w-5 text-yellow-400/70" />
        <span className="text-sm font-semibold text-yellow-300/75">
          Remise -20% disponible
        </span>
      </div>
    );
  }

  return (
    <div className={cn(size === "lg" ? "space-y-3" : "space-y-2")}>
      {/* Compteur */}
      <div className="flex items-end justify-between">
        <div>
          <span
            className={cn(
              "font-bold text-white",
              size === "lg" ? "text-5xl" : "text-3xl"
            )}
          >
            {count}
          </span>
          <span className="ml-1 text-sm text-white/30">
            / {Math.ceil(count / threshold) * threshold || threshold}
          </span>
        </div>
        <span className="text-xs text-white/30">
          {remaining} visite{remaining > 1 ? "s" : ""} avant -20%
        </span>
      </div>

      {/* Barre de progression */}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full"
        style={{ background: "rgba(229,229,229,0.08)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${(progress / threshold) * 100}%`,
            background: "linear-gradient(90deg, rgba(229,229,229,0.25) 0%, rgba(229,229,229,0.55) 100%)",
          }}
        />
      </div>

      {/* Points indicateurs */}
      <div className="flex gap-1">
        {Array.from({ length: threshold }).map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-colors"
            style={{
              background:
                i < progress
                  ? "rgba(229,229,229,0.4)"
                  : "rgba(229,229,229,0.07)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
