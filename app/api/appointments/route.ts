import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentConfirmEmail } from "@/lib/email/resend";
import { signOptinToken } from "@/lib/utils";

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet", bain_coupe: "Bain + Coupe",
  bain_seul: "Bain seul", coupe_seule: "Coupe seule",
  griffes: "Coupe griffes", autre: "Prestation",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
function fmtDuration(startsAt: string, endsAt: string) {
  const min = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000);
  const h = Math.floor(min / 60); const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h${String(m).padStart(2,"0")}` : `${h}h`) : `${m} min`;
}

/** GET /api/appointments?from=ISO&to=ISO */
export async function GET(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const from   = request.nextUrl.searchParams.get("from");
  const to     = request.nextUrl.searchParams.get("to");
  const petId  = request.nextUrl.searchParams.get("petId");
  const limit  = request.nextUrl.searchParams.get("limit");

  const admin = getSupabaseAdminClient();
  let query = admin
    .from("appointments")
    .select(`
      *,
      customer:customers(id, first_name, last_name, email, phone, visit_count, points_balance),
      pet:pets(id, name, breed, coat_type, notes, photo_url)
    `)
    .eq("shop_id", shopId)
    .order("starts_at");

  if (from)  query = query.gte("starts_at", from);
  if (to)    query = query.lte("starts_at", to);
  if (petId) query = query.eq("pet_id", petId);
  if (limit) query = (query as any).limit(parseInt(limit, 10));

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

/** POST /api/appointments */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const body = await request.json();
  const { customerId, petId, service, startsAt, endsAt, notes, status = "scheduled", addedBy } = body;

  if (!startsAt || !endsAt) {
    return NextResponse.json({ error: "startsAt et endsAt requis" }, { status: 400 });
  }
  if (new Date(endsAt) <= new Date(startsAt)) {
    return NextResponse.json({ error: "endsAt doit être après startsAt" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  // Anti-double booking: check for overlapping appointments (not cancelled/no_show)
  const { data: conflicts } = await admin
    .from("appointments")
    .select("id")
    .eq("shop_id", shopId)
    .not("status", "in", '("cancelled","no_show")')
    .lt("starts_at", endsAt)
    .gt("ends_at", startsAt);

  if (conflicts && conflicts.length > 0) {
    return NextResponse.json({ error: "Ce créneau est déjà occupé." }, { status: 409 });
  }

  const { data, error } = await admin
    .from("appointments")
    .insert({
      shop_id:     shopId,
      customer_id: customerId || null,
      pet_id:      petId || null,
      seller_id:   user.id,
      service:     service || null,
      starts_at:   startsAt,
      ends_at:     endsAt,
      notes:       notes?.trim() || null,
      added_by:    addedBy || null,
      status,
    })
    .select(`
      *,
      customer:customers(id, first_name, last_name, email, phone, visit_count, points_balance),
      pet:pets(id, name, breed, coat_type, notes)
    `)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Send confirmation email (non-blocking)
  const customerEmail = (data as any)?.customer?.email;
  console.log("[appointments POST] confirm email check — customerId:", (data as any)?.customer_id, "email:", customerEmail ?? "(none)");
  if (customerEmail) {
    const { data: shop, error: shopErr } = await admin.from("shops").select("name, address, slug, shop_type, email_header_bg_color, email_header_logo_url, email_header_banner_url").eq("id", shopId).single();
    console.log("[appointments POST] shop for email:", JSON.stringify(shop), shopErr?.message);
    const isGrooming = (shop as any)?.shop_type === "grooming";
    let unsubscribeUrl: string | null = null;
    if (isGrooming) {
      const token = await signOptinToken(shopId, customerEmail, process.env.OPTIN_SECRET ?? "fallback-secret");
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
      unsubscribeUrl = `${appUrl}/unsubscribe?token=${token}`;
    }
    sendAppointmentConfirmEmail({
      to:                customerEmail,
      firstName:         (data as any)?.customer?.first_name ?? "",
      shopName:          (shop as any)?.name ?? "",
      petName:           (data as any)?.pet?.name ?? null,
      service:           service ?? null,
      dateLabel:         `${fmtDate(startsAt)} à ${fmtTime(startsAt)}`,
      durationLabel:     fmtDuration(startsAt, endsAt),
      shopAddress:       (shop as any)?.address ?? null,
      modificationToken: String((data as any)?.modification_token ?? ""),
      shopSlug:          (shop as any)?.slug ?? "",
      unsubscribeUrl,
      headerBgColor:     (shop as any)?.email_header_bg_color   ?? null,
      headerLogoUrl:     (shop as any)?.email_header_logo_url   ?? null,
      headerBannerUrl:   (shop as any)?.email_header_banner_url ?? null,
    })
      .then(r => {
        if ((r as any)?.error) console.error("[appointments POST] confirm email resend error:", JSON.stringify((r as any).error));
        else console.log("[appointments POST] confirm email sent — id:", (r as any)?.data?.id ?? (r as any)?.id);
      })
      .catch(e => console.error("[appointments POST] confirm email error:", e));
  }

  return NextResponse.json(data, { status: 201 });
}
