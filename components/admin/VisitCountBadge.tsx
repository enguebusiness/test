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
        className="flex items-center gap-2 rounded-2xl px-4 py-3"
        style={{ background: "#FFF9E6", border: "1px solid #FDE68A" }}
      >
        <Sparkles className="h-5 w-5" style={{ color: "#FF9500" }} />
        <span className="text-sm font-semibold" style={{ color: "#92610A" }}>
          Remise disponible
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
            className={cn("font-bold", size === "lg" ? "text-5xl" : "text-3xl")}
            style={{ color: "#1C1C1E" }}
          >
            {count}
          </span>
          <span className="ml-1 text-sm" style={{ color: "#AEAEB2" }}>
            / {Math.ceil(count / threshold) * threshold || threshold}
          </span>
        </div>
        <span className="text-xs" style={{ color: "#AEAEB2" }}>
          {remaining} visite{remaining > 1 ? "s" : ""} avant récompense
        </span>
      </div>

      {/* Barre de progression */}
      <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "#F2F2F7" }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${(progress / threshold) * 100}%`,
            background: "linear-gradient(90deg, #5865F2 0%, #818CF8 100%)",
          }}
        />
      </div>

      {/* Points indicateurs */}
      <div className="flex gap-1">
        {Array.from({ length: threshold }).map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-colors"
            style={{ background: i < progress ? "#5865F2" : "#E5E5EA" }}
          />
        ))}
      </div>
    </div>
  );
}
