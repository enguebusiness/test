import { notFound } from "next/navigation";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { VisitForm } from "@/components/admin/VisitForm";
import { VisitCountBadge } from "@/components/admin/VisitCountBadge";
import { DeletionRequestButton } from "@/components/admin/DeletionRequestButton";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { VoucherRedeemButton } from "./VoucherRedeemButton";
import { formatDateShort, formatCustomerName, customerInitial } from "@/lib/utils";
import { ArrowLeft, Mail, Calendar } from "lucide-react";
import Link from "next/link";

interface PageProps {
  params: Promise<{ customerId: string }>;
}

export default async function CustomerDetailPage({ params }: PageProps) {
  const { customerId } = await params;
  const shopId = await getShopId();
  if (!shopId) return null;

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = (user?.app_metadata?.role ?? "seller") as string;

  // Récupération client + visites + bons + demande en attente en parallèle
  const admin = getSupabaseAdminClient();
  const [customerRes, visitsRes, vouchersRes, pendingReqRes] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customerId).eq("shop_id", shopId).single(),
    supabase
      .from("visits")
      .select("*")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false }),
    supabase
      .from("vouchers")
      .select("*")
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .order("issued_at", { ascending: false }),
    admin
      .from("deletion_requests")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .eq("shop_id", shopId)
      .eq("status", "pending"),
  ]);

  if (customerRes.error || !customerRes.data) notFound();

  const customer = customerRes.data;
  const visits = visitsRes.data ?? [];
  const vouchers = vouchersRes.data ?? [];
  const currentVisitCount = visits.length > 0 ? Math.max(...visits.map((v) => v.visit_count)) : 0;
  const activeVouchers = vouchers.filter((v) => !v.redeemed_at && new Date(v.expires_at) > new Date());
  const hasPendingDeletionRequest = (pendingReqRes.count ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* Retour */}
      <Link href="/admin/customers" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600">
        <ArrowLeft className="h-3.5 w-3.5" />
        Clients
      </Link>

      {/* En-tête client */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-lg font-semibold">
          {customerInitial(customer)}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-gray-900">
            {formatCustomerName(customer)}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Mail className="h-3 w-3" />
              {customer.email}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="h-3 w-3" />
              Inscrit le {formatDateShort(customer.created_at)}
            </span>
          </div>
          <div className="mt-2 flex gap-1.5">
            {customer.opted_in ? (
              <Badge variant="success">Opt-in confirmé</Badge>
            ) : (
              <Badge variant="warning">Confirmation en attente</Badge>
            )}
            {customer.unsubscribed_at && (
              <Badge variant="danger">Désinscrit</Badge>
            )}
          </div>
        </div>
      </div>

      {/* Compteur de visites */}
      <Card>
        <VisitCountBadge count={currentVisitCount} />
      </Card>

      {/* Bons actifs */}
      {activeVouchers.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
            Bons de réduction actifs
          </p>
          <div className="space-y-2">
            {activeVouchers.map((voucher) => (
              <div
                key={voucher.id}
                className="flex items-center justify-between rounded border border-amber-200 bg-amber-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    -{voucher.discount_pct}% — Code : {voucher.code}
                  </p>
                  <p className="text-xs text-amber-700">
                    Expire le {formatDateShort(voucher.expires_at)}
                  </p>
                </div>
                <VoucherRedeemButton voucherId={voucher.id} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire ajout de visite */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
          Enregistrer une visite
        </p>
        <Card>
          <VisitForm
            customerId={customer.id}
            shopId={shopId}
            currentVisitCount={currentVisitCount}
            hasActiveVoucher={activeVouchers.length > 0}
          />
        </Card>
      </div>

      {/* Demande de suppression (vendeur) */}
      {role === "seller" && (
        <div className="pt-2">
          <DeletionRequestButton
            customerId={customer.id}
            customerName={formatCustomerName(customer)}
            hasPendingRequest={hasPendingDeletionRequest}
          />
        </div>
      )}

      {/* Historique */}
      {visits.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
            Historique ({visits.length} visite{visits.length > 1 ? "s" : ""})
          </p>
          <div className="divide-y divide-gray-50 rounded border border-gray-100 bg-white">
            {visits.map((visit) => (
              <div key={visit.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Visite n°{visit.visit_count}
                  </p>
                  {visit.tags?.length > 0 && (
                    <p className="text-xs text-gray-400">{visit.tags.join(", ")}</p>
                  )}
                </div>
                <p className="text-xs text-gray-400">{formatDateShort(visit.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
