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
      <div className="flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-4 py-3">
        <Sparkles className="h-5 w-5 text-amber-500" />
        <span className="text-sm font-semibold text-amber-900">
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
              "font-bold text-[var(--color-primary)]",
              size === "lg" ? "text-5xl" : "text-3xl"
            )}
          >
            {count}
          </span>
          <span className="ml-1 text-sm text-gray-400">
            / {Math.ceil(count / threshold) * threshold || threshold}
          </span>
        </div>
        <span className="text-xs text-gray-400">
          {remaining} visite{remaining > 1 ? "s" : ""} avant -20%
        </span>
      </div>

      {/* Barre de progression */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-[var(--color-secondary)] transition-all duration-500"
          style={{ width: `${(progress / threshold) * 100}%` }}
        />
      </div>

      {/* Points indicateurs */}
      <div className="flex gap-1">
        {Array.from({ length: threshold }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i < progress
                ? "bg-[var(--color-secondary)]"
                : "bg-gray-100"
            )}
          />
        ))}
      </div>
    </div>
  );
}
