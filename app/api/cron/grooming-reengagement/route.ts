import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendGroomingReengagementEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";
import { renderTemplateBlockEmail } from "@/lib/campaigns/templateBlocks";
import { Resend } from "resend";

/**
 * GET /api/cron/grooming-reengagement
 * À appeler chaque matin via Vercel Cron ou cron externe.
 * Relance les clientes grooming absentes depuis ~30j ou ~45j (±3j pour éviter les doublons).
 */
function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  // Récupérer toutes les boutiques grooming actives
  const { data: shops } = await (admin as any)
    .from("shops")
    .select("id, name, slug, rebooking_phone, email_header_bg_color, email_header_logo_url, email_header_banner_url")
    .eq("shop_type", "grooming")
    .eq("active", true);

  if (!shops?.length) return NextResponse.json({ sent: 0 });

  let totalSent = 0;
  const errors: string[] = [];

  const now = Date.now();
  // Fenêtres cibles : 28-32j (≈30j) et 43-47j (≈45j)
  const WINDOWS = [
    { min: 28, max: 32, days: 30 },
    { min: 43, max: 47, days: 45 },
  ];

  for (const shop of shops) {
    for (const window of WINDOWS) {
      const minDate = new Date(now - window.max * 86_400_000).toISOString();
      const maxDate = new Date(now - window.min * 86_400_000).toISOString();

      // Clients dont la dernière visite tombe dans la fenêtre
      const { data: customers } = await admin
        .from("customers")
        .select("id, first_name, email, last_visit_at, unsubscribed_at")
        .eq("shop_id", shop.id)
        .eq("opted_in", true)
        .is("unsubscribed_at", null)
        .not("last_visit_at", "is", null)
        .gte("last_visit_at", minDate)
        .lte("last_visit_at", maxDate);

      if (!customers?.length) continue;

      for (const customer of customers) {
        // Vérifier qu'on n'a pas déjà un RDV futur pour ce client
        const { count: futureAppts } = await admin
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("shop_id", shop.id)
          .eq("customer_id", customer.id)
          .gte("starts_at", new Date().toISOString())
          .not("status", "in", '("cancelled","no_show")');

        if (futureAppts && futureAppts > 0) continue;

        // Récupérer le dernier animal du client
        const { data: pet } = await admin
          .from("pets")
          .select("name")
          .eq("shop_id", shop.id)
          .eq("customer_id", customer.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        const bookingUrl = `${appUrl}/book/${shop.slug}`;
        const optinToken = await signOptinToken(shop.id, customer.email, process.env.OPTIN_SECRET ?? "");
        const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

        try {
          const blocksHtml = await renderTemplateBlockEmail(shop.id, "reengagement", {
            firstName: customer.first_name ?? "",
            shopName: shop.name,
            unsubscribeUrl,
          });
          if (blocksHtml) {
            const from = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
            await new Resend(process.env.RESEND_API_KEY ?? "").emails.send({
              from: `"${shop.name.replace(/"/g, "'")}" <${from}>`,
              to: customer.email,
              subject: `On ne vous a pas vu depuis un moment…`,
              html: blocksHtml,
            });
          } else {
            await sendGroomingReengagementEmail({
              to:             customer.email,
              firstName:      customer.first_name ?? "",
              shopName:       shop.name,
              petName:        (pet as any)?.name ?? null,
              daysSinceLast:  window.days,
              bookingUrl,
              rebookingPhone: (shop as any).rebooking_phone ?? null,
              unsubscribeUrl,
              headerBgColor:  (shop as any).email_header_bg_color   ?? null,
              headerLogoUrl:  (shop as any).email_header_logo_url   ?? null,
              headerBannerUrl:(shop as any).email_header_banner_url ?? null,
            });
          }
          totalSent++;
        } catch (e) {
          errors.push(`${customer.id}: ${e}`);
        }
      }
    }
  }

  return NextResponse.json({ sent: totalSent, errors: errors.length ? errors : undefined });
}
