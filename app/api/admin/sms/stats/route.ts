import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/sms/stats
 * Retourne les stats d'envoi SMS du mois courant pour cette boutique.
 * Requiert : admin ou seller authentifié.
 */
export async function GET(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = getSupabaseAdminClient();
  const db = admin as any;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [sentRes, failedRes, optinRes] = await Promise.all([
    db
      .from("sms_logs")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("status", "sent")
      .gte("sent_at", monthStart.toISOString()),
    db
      .from("sms_logs")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("status", "failed")
      .gte("sent_at", monthStart.toISOString()),
    admin
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("shop_id", shopId)
      .eq("sms_opted_in" as any, true),
  ]);

  return NextResponse.json({
    sentThisMonth: sentRes.count ?? 0,
    failedThisMonth: failedRes.count ?? 0,
    optinCount: optinRes.count ?? 0,
  });
}
