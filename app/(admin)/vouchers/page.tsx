import { getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";

export const metadata = { title: "Bons de réduction" };

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return "Hier";
  if (d < 30) return `Il y a ${d}j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(
    new Date(iso)
  );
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
        <h1 className="text-2xl font-semibold text-white">Bons de réduction</h1>
        <p className="mt-0.5 text-sm text-white/35">
          {active.length} actif{active.length !== 1 ? "s" : ""} · {used.length} utilisé
          {used.length !== 1 ? "s" : ""}
        </p>
      </div>

      {active.length > 0 && <VoucherSection title="Actifs" count={active.length} vouchers={active} status="active" />}
      {used.length > 0 && <VoucherSection title="Utilisés" count={used.length} vouchers={used} status="used" />}
      {expired.length > 0 && <VoucherSection title="Expirés" count={expired.length} vouchers={expired} status="expired" />}

      {(!vouchers || vouchers.length === 0) && (
        <div
          className="rounded-xl px-4 py-10 text-center text-sm text-white/25"
          style={{ background: "rgba(255,255,255,0.02)", border: "0.5px solid rgba(229,229,229,0.08)" }}
        >
          Aucun bon généré pour l'instant
        </div>
      )}
    </div>
  );
}

function VoucherSection({
  title,
  count,
  vouchers,
  status,
}: {
  title: string;
  count: number;
  vouchers: any[];
  status: "active" | "used" | "expired";
}) {
  return (
    <div>
      <p className="mb-3 text-[10px] font-medium uppercase tracking-widest text-white/30">
        {title} ({count})
      </p>
      <div className="glass-card rounded-xl overflow-hidden">
        {vouchers.map((v, idx) => {
          const customer = v.customer as any;
          const initial = (customer?.first_name?.[0] ?? customer?.email?.[0] ?? "?").toUpperCase();
          const name = customer?.first_name ?? customer?.email ?? "—";

          return (
            <Link
              key={v.id}
              href={`/admin/customers/${customer?.id ?? ""}`}
              className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-white/[0.03]"
              style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.07)" } : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                  style={{
                    background: status === "active" ? "rgba(229,229,229,0.08)" : "rgba(229,229,229,0.04)",
                    color: status === "active" ? "rgba(229,229,229,0.5)" : "rgba(229,229,229,0.25)",
                  }}
                >
                  {initial}
                </div>
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-medium"
                    style={{ color: status === "active" ? "rgba(229,229,229,0.75)" : "rgba(229,229,229,0.4)" }}
                  >
                    {name}
                  </p>
                  <p className="font-mono text-xs text-white/25">{v.code}</p>
                </div>
              </div>
              <div className="ml-4 shrink-0 text-right">
                <p
                  className="text-sm font-semibold tabular-nums"
                  style={{
                    color:
                      status === "active"
                        ? "rgba(229,229,229,0.7)"
                        : "rgba(229,229,229,0.3)",
                  }}
                >
                  {discountLabel(v.discount_pct)}
                </p>
                <p className="text-xs text-white/25">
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
