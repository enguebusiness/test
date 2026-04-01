import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "***";
  return digits.slice(0, 2) + " ** ** ** " + digits.slice(-2);
}

/**
 * GET /api/book/[shopSlug]/lookup?email=... ou ?phone=...
 * Recherche publique d'un client existant pour préremplir le formulaire.
 * Retourne les données réelles (pour le préremplissage) + versions masquées (pour l'affichage).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;
  const { searchParams } = new URL(request.url);
  const emailRaw = searchParams.get("email")?.trim().toLowerCase() ?? "";
  const phoneRaw = searchParams.get("phone")?.trim() ?? "";

  if (!emailRaw && !phoneRaw) {
    return NextResponse.json({ found: false });
  }

  const admin = getSupabaseAdminClient();

  const { data: shop } = await admin
    .from("shops")
    .select("id")
    .eq("slug", shopSlug)
    .eq("active", true)
    .single();

  if (!shop) return NextResponse.json({ found: false });

  let customer: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string;
    phone: string | null;
  } | null = null;

  if (emailRaw) {
    const { data } = await admin
      .from("customers")
      .select("id, first_name, last_name, email, phone")
      .eq("shop_id", (shop as any).id)
      .ilike("email", emailRaw)
      .limit(1)
      .maybeSingle();
    customer = data as typeof customer;
  } else {
    // Normalise : retire tout ce qui n'est pas chiffre, garde les 9 derniers
    const digits = phoneRaw.replace(/\D/g, "");
    if (digits.length < 6) return NextResponse.json({ found: false });
    const suffix = digits.slice(-9);
    const { data } = await admin
      .from("customers")
      .select("id, first_name, last_name, email, phone")
      .eq("shop_id", (shop as any).id)
      .ilike("phone", `%${suffix}`)
      .limit(1)
      .maybeSingle();
    customer = data as typeof customer;
  }

  if (!customer) return NextResponse.json({ found: false });

  // Dernier animal connu pour ce client
  const { data: lastAppt } = await admin
    .from("appointments")
    .select("pet:pets(id, name)")
    .eq("customer_id", customer.id)
    .eq("shop_id", (shop as any).id)
    .not("pet_id", "is", null)
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const pet = (lastAppt as any)?.pet as { name: string } | null;

  return NextResponse.json({
    found: true,
    // Données réelles → préremplissage côté client (jamais affichées telles quelles)
    firstName: customer.first_name,
    lastName: customer.last_name,
    email: customer.email,
    phone: customer.phone,
    petName: pet?.name ?? null,
    // Données masquées → affichage dans la confirmation RGPD
    maskedEmail: maskEmail(customer.email),
    maskedPhone: customer.phone ? maskPhone(customer.phone) : null,
  });
}
