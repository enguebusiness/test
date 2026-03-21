import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";

// PATCH — toggle un flag (global ou par boutique)
export async function PATCH(request: NextRequest) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const body = await request.json();
  const { flagId, flagName, shopId, enabled } = body;

  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "enabled (boolean) requis" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();

  if (flagId) {
    // Mise à jour par ID (toggle depuis la page flags)
    const { error } = await admin
      .from("feature_flags")
      .update({ enabled })
      .eq("id", flagId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else if (flagName) {
    // Upsert par nom (override par boutique depuis API externe)
    const { error } = await admin
      .from("feature_flags")
      .upsert(
        { flag_name: flagName, shop_id: shopId ?? null, enabled },
        { onConflict: shopId ? "flag_name,shop_id" : "flag_name" }
      );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    return NextResponse.json({ error: "flagId ou flagName requis" }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
