import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";

interface Params { params: Promise<{ shopId: string }> }

export async function POST(_req: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { shopId } = await params;
  const admin = getSupabaseAdminClient();

  // Invalider les anciens tokens admin non utilisés
  await admin
    .from("registration_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("shop_id", shopId)
    .eq("role", "admin")
    .is("used_at", null);

  // Créer un nouveau token
  const { data, error } = await admin
    .from("registration_tokens")
    .insert({ shop_id: shopId, role: "admin" })
    .select("token")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return NextResponse.json({
    registrationUrl: `${appUrl}/register?token=${data.token}`,
  });
}
