import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { logAdminAction } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const { ctx, response } = await requireSuperRole();
  if (response) return response;

  const { shopId } = await request.json();
  if (!shopId) return NextResponse.json({ error: "shopId requis" }, { status: 400 });

  const admin = getSupabaseAdminClient();

  // Récupérer l'email admin de la boutique
  const { data: shop, error: shopError } = await admin
    .from("shops")
    .select("admin_email, name, active")
    .eq("id", shopId)
    .single();

  if (shopError || !shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  if (!shop.active) {
    return NextResponse.json({ error: "La boutique est suspendue" }, { status: 403 });
  }

  // Générer un magic link pour l'admin de la boutique
  const { data, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: shop.admin_email,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/admin/dashboard`,
    },
  });

  if (linkError || !data?.properties?.action_link) {
    return NextResponse.json({ error: linkError?.message ?? "Impossible de générer le lien" }, { status: 500 });
  }

  // Audit log — loggé dans le shop cible pour que l'admin puisse voir qui a accédé
  logAdminAction({
    shopId,
    userId: ctx!.userId,
    userRole: "system",
    action: "customer.register", // pas de type dédié → on documente via metadata
    resourceType: "shop",
    resourceId: shopId,
    metadata: {
      event: "supergestion59_impersonate",
      impersonator_email: ctx!.userId,
      target_shop: shop.name,
    },
    ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
  });

  return NextResponse.json({ url: data.properties.action_link });
}
