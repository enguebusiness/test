import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const { id } = await params;
  const admin = getSupabaseAdminClient();

  // Récupération de la campagne avec recipient_ids (nouvelle colonne → as any)
  const { data: campaign } = await (admin as any)
    .from("campaigns")
    .select("id, recipient_ids, sent_count")
    .eq("id", id)
    .eq("shop_id", shopId)
    .single() as { data: { id: string; recipient_ids: string[] | null; sent_count: number | null } | null };

  if (!campaign) return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });

  const recipientIds = campaign.recipient_ids;
  if (!recipientIds || recipientIds.length === 0) {
    return NextResponse.json({ recipients: [], total: campaign.sent_count ?? 0 });
  }

  // Limiter à 200 pour éviter une réponse trop lourde
  const { data: customers } = await admin
    .from("customers")
    .select("id, first_name, last_name, visit_count, email")
    .in("id", recipientIds.slice(0, 200))
    .order("last_name", { ascending: true });

  return NextResponse.json({
    recipients: customers ?? [],
    total: recipientIds.length,
  });
}
