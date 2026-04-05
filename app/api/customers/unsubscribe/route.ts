import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyOptinToken } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

type Action = "email" | "data" | "both";

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const rl = await checkRateLimit(`unsubscribe:${ip}`, 10, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
    }

    const { token, action } = (await request.json()) as { token: string; action: Action };

    if (!token || !["email", "data", "both"].includes(action)) {
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }

    const payload = await verifyOptinToken(token, process.env.OPTIN_SECRET ?? "");
    if (!payload) {
      return NextResponse.json({ error: "Token invalide ou expiré" }, { status: 401 });
    }

    const { shopId, email } = payload;
    const admin = getSupabaseAdminClient();

    // Chercher le client pour avoir son nom et son id
    const { data: customer } = await admin
      .from("customers")
      .select("id, first_name, last_name")
      .eq("shop_id", shopId)
      .eq("email", email)
      .single();

    // Désinscrire des emails
    if (action === "email" || action === "both") {
      await admin
        .from("customers")
        .update({ unsubscribed_at: new Date().toISOString() })
        .eq("shop_id", shopId)
        .eq("email", email)
        .is("unsubscribed_at", null);
    }

    // Créer une demande de suppression RGPD
    if (action === "data" || action === "both") {
      const customerName = customer
        ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") || null
        : null;

      await admin.from("deletion_requests").insert({
        shop_id: shopId,
        customer_id: customer?.id ?? null,
        customer_email: email,
        customer_name: customerName,
        reason: "Demande de suppression via lien RGPD (email)",
        status: "pending",
      });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[POST /api/customers/unsubscribe]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
