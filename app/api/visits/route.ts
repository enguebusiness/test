import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkAntiFraud } from "@/lib/anti-fraud";
import { sendVoucherEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { updateGoogleWalletPoints } from "@/lib/wallet/google";
import { logAdminAction } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, shopId: bodyShopId, tags = [], addedBy, storeLocation, spendRange } = body;

    if (!customerId) {
      return NextResponse.json({ error: "customerId requis" }, { status: 400 });
    }

    // Vérification d'authentification
    const supabase = await getSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const shopId = await getShopId();
    if (!shopId) {
      return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });
    }

    // Sécurité : s'assurer que le client appartient bien à cette boutique
    const admin = getSupabaseAdminClient();
    const { data: customer, error: customerError } = await admin
      .from("customers")
      .select("*")
      .eq("id", customerId)
      .eq("shop_id", shopId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    // Récupération des paramètres de la boutique
    const { data: shop } = await admin.from("shops").select("*").eq("id", shopId).single();
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    // ─── Anti-fraude ─────────────────────────────────────────────────────────
    const antiFraud = await checkAntiFraud(customerId, shopId, shop.visit_cooldown_hours);
    if (!antiFraud.allowed) {
      const nextAllowed = antiFraud.nextAllowedAt
        ? new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(antiFraud.nextAllowedAt)
        : "plus tard";

      return NextResponse.json(
        { error: `Visite déjà enregistrée. Prochaine visite possible à ${nextAllowed}.` },
        { status: 429 }
      );
    }

    // ─── Insertion de la visite ───────────────────────────────────────────────
    // Le trigger PostgreSQL gère : visit_count dénormalisé + création du bon
    const { data: visit, error: visitError } = await admin
      .from("visits")
      .insert({
        customer_id: customerId,
        shop_id: shopId,
        tags,
        added_by: addedBy ?? null,
        store_location: storeLocation ?? null,
        spend_range: spendRange ?? null,
      })
      .select("*")
      .single();

    if (visitError) {
      // Erreur de contrainte unique = doublon anti-fraude niveau DB
      if (visitError.code === "23505") {
        return NextResponse.json(
          { error: "Visite déjà enregistrée récemment." },
          { status: 429 }
        );
      }
      throw visitError;
    }

    const visitCount = visit.visit_count;
    const isReward = visitCount % shop.visit_reward_threshold === 0;

    // ─── Si remise déclenchée : envoi email + mise à jour wallet ─────────────
    if (isReward && customer.opted_in && !customer.unsubscribed_at) {
      // Récupération du bon créé par le trigger
      const { data: voucher } = await admin
        .from("vouchers")
        .select("*")
        .eq("visit_id", visit.id)
        .single();

      if (voucher) {
        const unsubToken = await signOptinToken(
          shopId,
          customer.email,
          process.env.OPTIN_SECRET ?? "fallback-secret"
        );

        // Email de remise (non-bloquant)
        sendVoucherEmail({
          to: customer.email,
          firstName: customer.first_name ?? "",
          shopName: shop.name,
          voucherCode: voucher.code,
          discountPct: voucher.discount_pct,
          expiresAt: voucher.expires_at,
          unsubscribeToken: unsubToken,
          appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
        }).catch(console.error);
      }
    }

    // ─── Mise à jour Google Wallet (non-bloquant) ────────────────────────────
    if (customer.google_wallet_object_id) {
      updateGoogleWalletPoints(
        customerId,
        shopId,
        visitCount,
        shop.visit_reward_threshold
      ).catch(console.error);
    }

    logAdminAction({
      shopId,
      userId:       user.id,
      userRole:     (user.app_metadata?.role ?? "seller") as "admin" | "seller",
      action:       "visit.create",
      resourceType: "customer",
      resourceId:   customerId,
      metadata:     { visit_count: visitCount, tags, is_reward: isReward },
      ip:           request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });

    return NextResponse.json({
      success: true,
      visitCount,
      isReward,
    });
  } catch (error) {
    console.error("[POST /api/visits]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
