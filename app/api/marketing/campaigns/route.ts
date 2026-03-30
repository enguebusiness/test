import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès réservé à l'admin" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { title, message, targetTags, targetCustomerIds, targetCity, channel, imageUrl, scheduledAt, segmentType } = await request.json();

  if (!title || !message) {
    return NextResponse.json({ error: "Titre et message requis" }, { status: 400 });
  }

  const isScheduled = !!scheduledAt;

  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("campaigns")
    .insert({
      shop_id: shopId,
      title,
      message,
      target_tags: (!targetCustomerIds?.length && targetTags?.length) ? targetTags : null,
      target_customer_ids: targetCustomerIds?.length ? targetCustomerIds : null,
      target_city: (!targetCustomerIds?.length && targetCity) ? targetCity : null,
      channel: channel ?? "email",
      image_url: imageUrl ?? null,
      scheduled_at: isScheduled ? scheduledAt : null,
      status: isScheduled ? "scheduled" : "draft",
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: "Erreur création campagne" }, { status: 500 });

  return NextResponse.json({ campaignId: data.id });
}
