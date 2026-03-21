import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { formatDateShort } from "@/lib/utils";
import Link from "next/link";

export const metadata = { title: "Bons de réduction" };

export default async function VouchersPage() {
  const shopId = await getShopId();
  if (!shopId) return null;

  const supabase = await getSupabaseServerClient();
  const { data: vouchers } = await supabase
    .from("vouchers")
    .select("*, customer:customers(first_name, email, id)")
    .eq("shop_id", shopId)
    .order("issued_at", { ascending: false })
    .limit(100);

  const active = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) > new Date()) ?? [];
  const used = vouchers?.filter((v) => v.redeemed_at) ?? [];
  const expired = vouchers?.filter((v) => !v.redeemed_at && new Date(v.expires_at) <= new Date()) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Bons de réduction</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {active.length} actif{active.length > 1 ? "s" : ""} · {used.length} utilisé{used.length > 1 ? "s" : ""}
        </p>
      </div>

      {/* Bons actifs */}
      {active.length > 0 && (
        <Section title="Actifs" count={active.length}>
          {active.map((v) => (
            <VoucherRow key={v.id} voucher={v} status="active" />
          ))}
        </Section>
      )}

      {/* Bons utilisés */}
      {used.length > 0 && (
        <Section title="Utilisés" count={used.length}>
          {used.map((v) => (
            <VoucherRow key={v.id} voucher={v} status="used" />
          ))}
        </Section>
      )}

      {/* Bons expirés */}
      {expired.length > 0 && (
        <Section title="Expirés" count={expired.length}>
          {expired.map((v) => (
            <VoucherRow key={v.id} voucher={v} status="expired" />
          ))}
        </Section>
      )}

      {(!vouchers || vouchers.length === 0) && (
        <div className="rounded border border-gray-100 bg-white px-4 py-8 text-center text-sm text-gray-400">
          Aucun bon généré pour l'instant
        </div>
      )}
    </div>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
        {title} ({count})
      </p>
      <div className="divide-y divide-gray-50 rounded border border-gray-100 bg-white">
        {children}
      </div>
    </div>
  );
}

function VoucherRow({ voucher, status }: { voucher: any; status: "active" | "used" | "expired" }) {
  return (
    <Link
      href={`/admin/customers/${(voucher.customer as any)?.id}`}
      className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
          {((voucher.customer as any)?.first_name?.[0] ?? (voucher.customer as any)?.email?.[0] ?? "?").toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900">
            {(voucher.customer as any)?.first_name ?? (voucher.customer as any)?.email ?? "—"}
          </p>
          <p className="font-mono text-xs text-gray-400">{voucher.code}</p>
        </div>
      </div>
      <div className="ml-4 shrink-0 text-right">
        <p className="font-semibold text-sm" style={{ color: "var(--color-primary)" }}>
          -{voucher.discount_pct}%
        </p>
        <p className="text-xs text-gray-400">
          {status === "used"
            ? `Utilisé le ${formatDateShort(voucher.redeemed_at)}`
            : status === "expired"
            ? "Expiré"
            : `Exp. ${formatDateShort(voucher.expires_at)}`}
        </p>
      </div>
    </Link>
  );
}
