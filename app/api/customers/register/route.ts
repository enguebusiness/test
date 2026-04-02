import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendWelcomeEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { logAdminAction } from "@/lib/audit";
import { rateLimitRegister } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, phone, phoneNormalized, smsOptedIn = false, marketingAccepted = false, birthMonthDay } = body;

    if (!email) {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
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

    // Rate limit : max 20 inscriptions par boutique par heure
    const rl = await rateLimitRegister(shopId);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop d'inscriptions en peu de temps. Réessayez dans une heure." },
        { status: 429 }
      );
    }

    const admin = getSupabaseAdminClient();

    // Récupération de la boutique
    const { data: shop } = await admin.from("shops").select("*").eq("id", shopId).single();
    if (!shop) {
      return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
    }

    // Création du client (ou récupération s'il existe déjà)
    const { data: customer, error } = await admin
      .from("customers")
      .upsert(
        {
          shop_id: shopId,
          email: email.toLowerCase().trim(),
          first_name: firstName?.trim() || null,
          last_name: lastName?.trim() || null,
          phone: phone?.trim() || null,
          phone_normalized: phoneNormalized ?? null,
          marketing_accepted: marketingAccepted,
          ...(smsOptedIn && phoneNormalized ? { sms_opted_in: true, sms_opted_in_at: new Date().toISOString() } : {}),
          // opted_in set immediately when seller confirms verbal consent — never downgraded here
          ...(marketingAccepted ? { opted_in: true } : {}),
          ...(birthMonthDay && /^\d{2}-\d{2}$/.test(birthMonthDay) ? { birth_month_day: birthMonthDay } : {}),
        },
        { onConflict: "shop_id,email", ignoreDuplicates: false }
      )
      .select("*")
      .single();

    if (error) throw error;

    // Génération du token opt-in HMAC signé
    const optinToken = await signOptinToken(
      shopId,
      customer.email,
      process.env.OPTIN_SECRET ?? "fallback-secret"
    );

    logAdminAction({
      shopId,
      userId:       user.id,
      userRole:     (user.app_metadata?.role ?? "seller") as "admin" | "seller",
      action:       "customer.register",
      resourceType: "customer",
      resourceId:   customer.id,
      metadata:     { email: customer.email, name: `${customer.last_name ?? ""} ${customer.first_name ?? ""}`.trim() },
      ip:           request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });

    // Envoi de l'email de bienvenue (non-bloquant) — pas pour les salons de toilettage
    const shopAny = shop as any;
    if (shopAny.shop_type === "grooming") {
      return NextResponse.json({ customerId: customer.id });
    }
    sendWelcomeEmail({
      to: customer.email,
      firstName: customer.first_name ?? "",
      shopName: shop.name,
      optinToken,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
      visitThreshold: shopAny.visit_reward_threshold ?? 10,
      discountPct: shopAny.visit_reward_discount_pct ?? 20,
      headerBgColor: shopAny.email_header_bg_color ?? shopAny.wallet_bg_color ?? null,
      headerLogoUrl: shopAny.email_header_logo_url ?? shopAny.wallet_logo_url ?? null,
      rewardType: shopAny.reward_type ?? "voucher_pct",
      rewardLabel: shopAny.reward_label ?? null,
      rewardAmountEuros: shopAny.reward_amount_euros ?? null,
      rewardMinPurchaseEuros: shopAny.reward_min_purchase_euros ?? null,
    }).catch(console.error);

    return NextResponse.json({ customerId: customer.id });
  } catch (error) {
    console.error("[POST /api/customers/register]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
