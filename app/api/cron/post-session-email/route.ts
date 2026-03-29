import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendPostSessionEmail } from "@/lib/email/resend";

/**
 * GET /api/cron/post-session-email
 * À appeler toutes les heures via Vercel Cron.
 * Pour chaque boutique grooming avec post_session_enabled :
 *   - Trouve les RDV terminés depuis >= delay_hours et dont l'email n'a pas encore été envoyé
 *   - Envoie le compte-rendu avec photo + produits recommandés
 *   - Marque post_session_email_sent_at
 */
export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  let totalSent = 0;
  const errors: string[] = [];

  // Récupérer toutes les boutiques grooming actives avec config post-séance activée
  const { data: configs } = await admin
    .from("automation_configs")
    .select(`
      shop_id,
      post_session_delay_hours,
      post_session_subject,
      post_session_message,
      shops!inner(id, name, shop_type, active)
    `)
    .eq("post_session_enabled", true)
    .eq("shops.shop_type", "grooming")
    .eq("shops.active", true);

  if (!configs?.length) return NextResponse.json({ sent: 0 });

  const now = Date.now();

  for (const config of configs) {
    const shop = (config as any).shops as { id: string; name: string };
    const delayMs = (config.post_session_delay_hours ?? 20) * 3_600_000;

    // RDV terminés il y a au moins delay_hours (fenêtre ±1h pour éviter les manqués)
    const minCompletedAt = new Date(now - delayMs - 3_600_000).toISOString();
    const maxCompletedAt = new Date(now - delayMs + 3_600_000).toISOString();

    const { data: appointments } = await admin
      .from("appointments")
      .select(`
        id,
        customer_id,
        pet_id,
        session_photo_url,
        recommended_product_ids,
        customer:customers(id, first_name, email, opted_in, unsubscribed_at),
        pet:pets(id, name)
      `)
      .eq("shop_id", config.shop_id)
      .eq("status", "completed")
      .is("post_session_email_sent_at", null)
      .not("completed_at", "is", null)
      .gte("completed_at", minCompletedAt)
      .lte("completed_at", maxCompletedAt);

    if (!appointments?.length) continue;

    for (const appt of appointments) {
      const customer = (appt as any).customer as {
        id: string; first_name: string | null; email: string;
        opted_in: boolean; unsubscribed_at: string | null;
      } | null;
      const pet = (appt as any).pet as { name: string | null } | null;

      // Ne pas envoyer si le client s'est désabonné ou n'a pas opté
      if (!customer?.email || !customer.opted_in || customer.unsubscribed_at) continue;

      // Résoudre les noms des produits recommandés
      const productIds: string[] = (appt as any).recommended_product_ids ?? [];
      let recommendedProducts: Array<{ name: string; photoUrl?: string | null }> = [];

      if (productIds.length > 0) {
        const { data: products } = await admin
          .from("shop_products")
          .select("id, name, photo_url")
          .eq("shop_id", config.shop_id)
          .in("id", productIds);

        recommendedProducts = (products ?? []).map((p: any) => ({
          name: p.name,
          photoUrl: p.photo_url ?? null,
        }));
      }

      try {
        await sendPostSessionEmail({
          to:                  customer.email,
          firstName:           customer.first_name ?? "",
          shopName:            shop.name,
          petName:             pet?.name ?? null,
          sessionPhotoUrl:     (appt as any).session_photo_url ?? null,
          recommendedProducts,
          customSubject:       config.post_session_subject ?? null,
          customMessage:       config.post_session_message ?? null,
        });

        // Marquer comme envoyé
        await admin
          .from("appointments")
          .update({ post_session_email_sent_at: new Date().toISOString() })
          .eq("id", appt.id);

        totalSent++;
      } catch (e) {
        errors.push(`appt ${appt.id}: ${e}`);
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
