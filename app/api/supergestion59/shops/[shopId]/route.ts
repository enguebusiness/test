import { NextRequest, NextResponse } from "next/server";
import { updateShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { logAdminAction } from "@/lib/audit";

interface Params { params: Promise<{ shopId: string }> }

// PATCH — modifier une boutique (active, setup_paid, notes, plan_price_cents, branding…)
export async function PATCH(request: NextRequest, { params }: Params) {
  const { ctx, response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await params;
  const body = await request.json();

  // Champs autorisés
  const allowed = [
    "active", "setup_paid", "notes", "plan_price_cents",
    "wallet_bg_color", "wallet_fg_color", "wallet_label_color",
    "wallet_logo_url", "wallet_strip_url", "wallet_logo_text",
    "wallet_tagline", "wallet_program_name",
    "email_header_bg_color", "email_header_logo_url",
  ] as const;

  type AllowedKey = (typeof allowed)[number];
  const updates: Partial<Record<AllowedKey, unknown>> = {};
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Aucun champ modifiable fourni" }, { status: 400 });
  }

  try {
    updateShop(shopId, updates as Parameters<typeof updateShop>[1]);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  // Audit log si c'est un kill switch
  if ("active" in updates) {
    logAdminAction({
      shopId,
      userId: ctx!.userId,
      userRole: "system",
      action: updates.active ? "customer.register" : "customer.delete",
      resourceType: "shop",
      resourceId: shopId,
      metadata: { action: updates.active ? "shop_reactivated" : "shop_suspended", by: ctx!.userId },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
    });
  }

  return NextResponse.json({ success: true });
}
