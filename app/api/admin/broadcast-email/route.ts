import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { Resend } from "resend";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { subject, body } = await request.json();
  if (!subject?.trim() || !body?.trim()) {
    return NextResponse.json({ error: "Sujet et message requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // Récupérer la boutique
  const { data: shop } = await admin.from("shops").select("name, email_header_bg_color, email_header_logo_url").eq("id", shopId).single();
  const shopName = (shop as any)?.name ?? "votre salon";

  // Récupérer tous les clients opt-in non désinscrits
  const { data: customers } = await admin
    .from("customers")
    .select("email, first_name")
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .not("email", "is", null);

  if (!customers || customers.length === 0) {
    return NextResponse.json({ error: "Aucun client opt-in dans la base" }, { status: 400 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  // HTML simple avec le message
  const bodyHtml = body.replace(/\n/g, "<br>");

  let sent = 0;
  const errors: string[] = [];

  for (const customer of customers) {
    const firstName = customer.first_name ? ` ${customer.first_name}` : "";
    try {
      await resend.emails.send({
        from: `${shopName} <no-reply@${process.env.RESEND_DOMAIN ?? "mail.recurrence.app"}>`,
        to: customer.email,
        subject,
        html: `
          <div style="font-family: -apple-system, sans-serif; max-width: 500px; margin: 0 auto; padding: 32px 24px; background: #FFFFFF;">
            <p style="font-size: 16px; color: #1C1C1E; line-height: 1.6;">Bonjour${firstName},</p>
            <div style="font-size: 15px; color: #1C1C1E; line-height: 1.7;">${bodyHtml}</div>
            <p style="font-size: 14px; color: #8E8E93; margin-top: 32px;">— ${shopName}</p>
          </div>
        `,
      });
      sent++;
    } catch (e) {
      errors.push(customer.email);
    }
  }

  return NextResponse.json({ sent, total: customers.length, errors: errors.length > 0 ? errors : undefined });
}
