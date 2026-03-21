import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";

/**
 * POST /api/push/subscribe
 * Enregistre une subscription Web Push pour un client.
 * Appelé depuis la page /welcome après opt-in.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, subscription } = body as {
      token: string;
      subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
    };

    if (!token || !subscription?.endpoint) {
      return NextResponse.json({ error: "Paramètres manquants" }, { status: 400 });
    }

    const payload = await verifyOptinToken(
      token,
      process.env.OPTIN_SECRET ?? "fallback-secret"
    );
    if (!payload) {
      return NextResponse.json({ error: "Token invalide" }, { status: 401 });
    }

    const admin = getSupabaseAdminClient();
    const { data: customer } = await admin
      .from("customers")
      .select("id")
      .eq("shop_id", payload.shopId)
      .eq("email", payload.email)
      .single();

    if (!customer) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    await admin.from("push_subscriptions").upsert(
      {
        customer_id: customer.id,
        shop_id: payload.shopId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      { onConflict: "customer_id,endpoint" }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[POST /api/push/subscribe]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
