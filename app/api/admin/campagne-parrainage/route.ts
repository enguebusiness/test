import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendReferralInviteEmail } from "@/lib/email/resend";

/** Génère un code unique alphanumérique de 8 caractères */
function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

/** GET — stats + liste des codes existants */
export async function GET(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const db = admin as any;

  // Récompenses configurées
  const { data: shopRow } = await (admin as any).from("shops")
    .select("referral_referrer_reward, referral_referee_reward")
    .eq("id", shopId).single();

  // Nombre de clients éligibles (3+ visites, opted_in)
  const { count: eligible } = await admin
    .from("customers")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .not("email", "is", null)
    .gte("visit_count", 3);

  // Codes existants avec stats de conversion
  const { data: codes } = await db
    .from("referral_codes")
    .select(`
      id, code, sent_at, created_at,
      customer:customers(id, first_name, last_name, email),
      conversions:referral_conversions(id, reward_sent_at, new_customer_id)
    `)
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(200);

  const totalSent = (codes ?? []).filter((c: any) => c.sent_at).length;
  const totalConversions = (codes ?? []).reduce(
    (acc: number, c: any) => acc + (c.conversions?.length ?? 0), 0
  );

  return NextResponse.json({
    eligible: eligible ?? 0,
    totalSent,
    totalConversions,
    referrerReward: (shopRow as any)?.referral_referrer_reward ?? null,
    refereeReward:  (shopRow as any)?.referral_referee_reward  ?? null,
    codes: (codes ?? []).map((c: any) => ({
      id: c.id,
      code: c.code,
      sent_at: c.sent_at,
      customer: c.customer,
      conversions: c.conversions?.length ?? 0,
    })),
  });
}

/** POST — lancer la campagne (génère codes + envoie emails) */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { rewardDescription, filleuleReward, minVisits = 3, onlyNew = false } =
    await request.json() as {
      rewardDescription: string;
      filleuleReward?: string | null;
      minVisits?: number;
      onlyNew?: boolean;
    };

  if (!rewardDescription?.trim()) {
    return NextResponse.json({ error: "rewardDescription requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const db = admin as any;

  // Persister la récompense filleule dans la boutique si fournie
  if (filleuleReward !== undefined) {
    await (admin as any).from("shops").update({ referral_referee_reward: filleuleReward || null }).eq("id", shopId);
  }

  // Shop info
  const { data: shopRaw } = await admin.from("shops").select("name, slug").eq("id", shopId).single();
  const shopName = (shopRaw as any)?.name ?? "Votre boutique";
  const shopSlug = (shopRaw as any)?.slug ?? "";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://app.hooklab.fr");

  // Clients éligibles
  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, last_name, email")
    .eq("shop_id", shopId)
    .eq("opted_in", true)
    .is("unsubscribed_at", null)
    .not("email", "is", null)
    .gte("visit_count", minVisits)
    .limit(1000);

  if (!customers?.length) {
    return NextResponse.json({ sent: 0, message: "Aucun client éligible" });
  }

  // Codes déjà existants
  const { data: existingCodes } = await db
    .from("referral_codes")
    .select("customer_id, code, sent_at")
    .eq("shop_id", shopId);

  const existingMap = new Map<string, { code: string; sentAt: string | null }>(
    (existingCodes ?? []).map((r: any) => [r.customer_id, { code: r.code, sentAt: r.sent_at }])
  );

  let sent = 0;
  const errors: string[] = [];

  for (const customer of customers) {
    if (onlyNew && existingMap.get(customer.id)?.sentAt) continue;

    let code = existingMap.get(customer.id)?.code;
    if (!code) {
      // Génère un code unique (retry si collision)
      let attempts = 0;
      do {
        code = genCode();
        attempts++;
        const { data: exists } = await db
          .from("referral_codes")
          .select("id")
          .eq("code", code)
          .maybeSingle();
        if (!exists) break;
      } while (attempts < 5);

      const { error: insertErr } = await db.from("referral_codes").insert({
        shop_id: shopId,
        customer_id: customer.id,
        code,
      });
      if (insertErr) { errors.push(customer.email!); continue; }
    }

    const referralUrl = `${appUrl}/book/${shopSlug}?ref=${code}`;

    try {
      await sendReferralInviteEmail({
        to:                customer.email!,
        firstName:         customer.first_name ?? "Cliente",
        shopName,
        referralUrl,
        rewardDescription,
      });

      await db
        .from("referral_codes")
        .update({ sent_at: new Date().toISOString() })
        .eq("shop_id", shopId)
        .eq("customer_id", customer.id);

      sent++;
    } catch (e) {
      console.error("[campagne-parrainage] email error:", e);
      errors.push(customer.email!);
    }
  }

  return NextResponse.json({ sent, errors: errors.length, total: customers.length });
}
