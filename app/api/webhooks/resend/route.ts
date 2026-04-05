import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function timingSafeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * POST /api/webhooks/resend
 *
 * Reçoit les événements Resend (email.opened, email.clicked).
 * Authentification via ?secret=RESEND_WEBHOOK_SECRET dans l'URL
 * (à configurer dans le dashboard Resend comme endpoint URL).
 *
 * Met à jour les stats de campagne en temps réel.
 */
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[webhook/resend] RESEND_WEBHOOK_SECRET non configuré — webhook rejeté");
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }
  const incoming = req.nextUrl.searchParams.get("secret") ?? "";
  if (!timingSafeEqual(incoming, webhookSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { type: string; data: { email_id: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { type, data } = body;
  if (!data?.email_id) return NextResponse.json({ ok: true }); // ignore unknown events

  if (type !== "email.opened" && type !== "email.clicked") {
    return NextResponse.json({ ok: true }); // only track opens and clicks
  }

  const admin = getSupabaseAdminClient();

  // Find which campaign this email belongs to
  const { data: send } = await (admin as any)
    .from("campaign_sends")
    .select("campaign_id, shop_id")
    .eq("resend_id", data.email_id)
    .single();

  if (!send) return NextResponse.json({ ok: true }); // unknown email, ignore

  // Fetch current stats
  const { data: campaign } = await (admin as any)
    .from("campaigns")
    .select("stats")
    .eq("id", send.campaign_id)
    .eq("shop_id", send.shop_id)
    .single();

  if (!campaign) return NextResponse.json({ ok: true });

  const stats = (campaign.stats ?? {}) as Record<string, number>;
  const field = type === "email.opened" ? "opened" : "clicked";
  const updated = { ...stats, [field]: (stats[field] ?? 0) + 1 };

  await (admin as any)
    .from("campaigns")
    .update({ stats: updated })
    .eq("id", send.campaign_id)
    .eq("shop_id", send.shop_id);

  return NextResponse.json({ ok: true });
}
