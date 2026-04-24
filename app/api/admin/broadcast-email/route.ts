import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { Resend } from "resend";

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { subject, body } = await request.json();
  if (!subject?.trim() || !body?.trim()) {
    return NextResponse.json({ error: "Sujet et message requis" }, { status: 400 });
  }

  const db = getDb(shopId);
  const key = shopKey(shopId);

  // Récupérer la boutique
  const shop = db.prepare("SELECT name FROM shops WHERE id = ?").get(shopId) as any;
  const shopName = shop?.name ?? "votre salon";

  // Récupérer tous les clients opt-in non désinscrits
  const rawCustomers = db
    .prepare(
      "SELECT email, first_name FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL"
    )
    .all(shopId) as any[];

  const customers = rawCustomers.map((r) => decryptRow(r, key, ["email", "first_name"]));

  if (customers.length === 0) {
    return NextResponse.json({ error: "Aucun client opt-in dans la base" }, { status: 400 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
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
    } catch {
      errors.push(customer.email);
    }
  }

  return NextResponse.json({ sent, total: customers.length, errors: errors.length > 0 ? errors : undefined });
}
