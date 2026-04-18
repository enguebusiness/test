import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import type { Metadata } from "next";
import { LoyaltyRewardsClient } from "./LoyaltyRewardsClient";
import { LoyaltyModeToggle } from "./LoyaltyModeToggle";
import { BirthdayRewardClient } from "./BirthdayRewardClient";
import { PageWrapper } from "@/components/ui/PageWrapper";
import { Star } from "lucide-react";

export const metadata: Metadata = { title: "Fidélité" };

export default async function LoyaltyPage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = await verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;

  // Admin-only
  const db = getDb(shopId);
  const adminUser = db.prepare("SELECT id FROM admin_users WHERE id=? AND shop_id=?").get(session.userId, shopId);
  if (!adminUser) redirect("/admin/dashboard");

  const rewards = db.prepare(
    "SELECT id, name, points_cost, sort_order FROM loyalty_rewards WHERE shop_id=? AND active=1 ORDER BY sort_order ASC, points_cost ASC"
  ).all(shopId) as { id: string; name: string; points_cost: number; sort_order: number }[];

  const shopRow = db.prepare(
    "SELECT loyalty_mode, visit_reward_threshold, theme FROM shops WHERE id=?"
  ).get(shopId) as { loyalty_mode?: string; visit_reward_threshold?: number; theme?: string | null } | null;

  const loyaltyMode: "visits" | "points" = shopRow?.loyalty_mode === "points" ? "points" : "visits";
  const visitRewardThreshold: number = shopRow?.visit_reward_threshold ?? 10;

  let shopTheme: Record<string, unknown> = {};
  try { if (shopRow?.theme) shopTheme = JSON.parse(shopRow.theme); } catch { /* ignore */ }
  const birthdayReward: string = (shopTheme.birthday_reward as string | null) ?? "";

  return (
    <PageWrapper className="space-y-8 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Fidélité</h1>
        <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
          Programme de récompenses pour vos client(e)s
        </p>
      </div>

      {/* Mode fidélité */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#AEAEB2" }}>
          Mode du programme
        </p>
        <LoyaltyModeToggle initialMode={loyaltyMode} />
      </div>

      {/* Programme explainer */}
      <div className="rounded-2xl p-4" style={{ background: "linear-gradient(135deg, #0B1120, #0F1B2E)" }}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(251,191,36,0.12)", border: "1px solid rgba(251,191,36,0.2)" }}>
            <Star className="h-5 w-5" style={{ color: "#FBBF24" }} />
          </div>
          <div>
            {loyaltyMode === "points" ? (
              <>
                <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>1€ dépensé = 1 point</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Crédité automatiquement après chaque achat · pour toutes vos clientes
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold" style={{ color: "#FFFFFF" }}>Récompense tous les {visitRewardThreshold} passages</p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>
                  Déclenchée automatiquement · configurable dans les paramètres
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Rewards list */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#AEAEB2" }}>
          {loyaltyMode === "visits" ? "Paliers de visite" : "Paliers de récompense"}
        </p>
        <LoyaltyRewardsClient initialRewards={rewards} loyaltyMode={loyaltyMode} />
      </div>

      {/* Birthday reward */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#AEAEB2" }}>
          Cadeau anniversaire
        </p>
        <p className="text-xs mb-4" style={{ color: "#8E8E93" }}>
          Récompense offerte à vos clientes le jour de leur anniversaire
        </p>
        <BirthdayRewardClient initialValue={birthdayReward} />
      </div>
    </PageWrapper>
  );
}
