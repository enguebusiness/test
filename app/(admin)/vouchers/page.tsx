import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Bons de réduction" };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  border: "1px solid #E5E5EA", accent: "#5865F2", accentLight: "#EEF0FF",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(iso));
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

export default async function VouchersPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const admin = getSupabaseAdminClient();
  const { data: vouchers } = await admin
    .from("vouchers")
    .select("*, customer:customers(first_name, email, id)")
    .eq("shop_id", shopId)
    .order("issued_at", { ascending: false })
    .limit(100);

  const now = new Date();
  const active = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) > now) ?? [];
  const used = vouchers?.filter((v) => v.redeemed_at) ?? [];
  const expired = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) <= now) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: T.text }}>Bons de réduction</h1>
        <p className="mt-0.5 text-sm" style={{ color: T.textTer }}>
          {active.length} actif{active.length !== 1 ? "s" : ""} · {used.length} utilisé{used.length !== 1 ? "s" : ""}
        </p>
      </div>

      {active.length > 0 && <VoucherSection title="Actifs" count={active.length} vouchers={active} status="active" />}
      {used.length > 0 && <VoucherSection title="Utilisés" count={used.length} vouchers={used} status="used" />}
      {expired.length > 0 && <VoucherSection title="Expirés" count={expired.length} vouchers={expired} status="expired" />}

      {(!vouchers || vouchers.length === 0) && (
        <div className="bento-card px-4 py-10 text-center text-sm" style={{ color: T.textQ }}>
          Aucun bon généré pour l'instant
        </div>
      )}
    </div>
  );
}

function VoucherSection({ title, count, vouchers, status }: {
  title: string; count: number; vouchers: any[]; status: "active" | "used" | "expired";
}) {
  return (
    <div>
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
        {title} ({count})
      </p>
      <div className="bento-card overflow-hidden">
        {vouchers.map((v, idx) => {
          const customer = v.customer as any;
          const initial = (customer?.first_name?.[0] ?? customer?.email?.[0] ?? "?").toUpperCase();
          const name = customer?.first_name ?? customer?.email ?? "—";
          const dimmed = status !== "active";

          return (
            <Link
              key={v.id}
              href={`/admin/customers/${customer?.id ?? ""}`}
              className="flex items-center justify-between px-4 py-3 transition-all hover:bg-[#F2F2F7] active:bg-[#E5E5EA]"
              style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{
                    background: dimmed ? "#F2F2F7" : T.accentLight,
                    color: dimmed ? "#AEAEB2" : T.accent,
                  }}
                >
                  {initial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" style={{ color: dimmed ? T.textQ : T.text }}>
                    {name}
                  </p>
                  <p className="font-mono text-xs" style={{ color: T.textQ }}>{v.code}</p>
                </div>
              </div>
              <div className="ml-4 shrink-0 text-right">
                <p className="text-sm font-bold tabular-nums" style={{ color: dimmed ? T.textQ : T.text }}>
                  {discountLabel(v.discount_pct)}
                </p>
                <p className="text-xs" style={{ color: T.textQ }}>
                  {status === "used"
                    ? `Utilisé ${relativeTime(v.redeemed_at)}`
                    : status === "expired"
                    ? `Expiré ${relativeTime(v.expires_at)}`
                    : formatExpiry(v.expires_at)}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
