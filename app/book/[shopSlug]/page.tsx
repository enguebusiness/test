import { notFound } from "next/navigation";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { BookingView } from "./BookingView";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ shopSlug: string }>;
}

export default async function BookingPage({ params }: PageProps) {
  const { shopSlug } = await params;
  const admin = getSupabaseAdminClient();

  const { data: shop } = await (admin as any)
    .from("shops")
    .select("name, shop_type, active, stripe_publishable_key")
    .eq("slug", shopSlug)
    .single();

  if (!shop || !shop.active || shop.shop_type !== "grooming") {
    notFound();
  }

  // Tarifs par prestation (si configurés)
  const { data: prices } = await (admin as any)
    .from("booking_prices")
    .select("service, price_cents, require_payment")
    .eq("shop_id", shop.id ?? "");

  const shopName: string = shop.name;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "#F8F9FA" }}>
      <div className="w-full max-w-sm space-y-6">

        {/* Header */}
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl mb-3"
            style={{ background: "linear-gradient(135deg, #5865F2, #7C84F5)" }}>
            <span className="text-2xl">🐾</span>
          </div>
          <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#AEAEB2" }}>
            {shopName}
          </p>
          <h1 className="mt-1 text-xl font-black" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
            Prendre rendez-vous
          </h1>
        </div>

        {/* Card */}
        <div className="rounded-3xl p-6" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
          <BookingView
            shopSlug={shopSlug}
            shopName={shopName}
            shopStripePublishableKey={shop.stripe_publishable_key ?? null}
            bookingPrices={prices ?? []}
          />
        </div>

        <div className="flex items-center justify-center gap-1.5">
          <span className="text-[10px]" style={{ color: "#C7C7CC" }}>Propulsé par</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-recurrence.png" alt="Récurrence" style={{ height: 14, width: "auto", opacity: 0.35 }} />
        </div>
      </div>
    </div>
  );
}
