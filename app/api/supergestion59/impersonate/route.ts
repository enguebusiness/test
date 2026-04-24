import { NextRequest, NextResponse } from "next/server";
import { getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { logAdminAction } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const { ctx, response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await request.json();
  if (!shopId) return NextResponse.json({ error: "shopId requis" }, { status: 400 });

  const shop = getShop(shopId);
  if (!shop) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  if (!shop.active) {
    return NextResponse.json({ error: "La boutique est suspendue" }, { status: 403 });
  }

  // Audit log
  logAdminAction({
    shopId,
    userId: ctx!.userId,
    userRole: "system",
    action: "customer.register",
    resourceType: "shop",
    resourceId: shopId,
    metadata: {
      event: "supergestion59_impersonate",
      impersonator: ctx!.userId,
      target_shop: shop.name,
    },
    ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
  });

  // L'impersonation nécessite une re-implémentation avec la session admin SQLite.
  // Pour l'instant, retourne un lien vers le dashboard admin avec une note.
  return NextResponse.json({
    url: "/admin/dashboard",
    note: "impersonation requires re-implementation — session SQLite admin not yet supported",
  });
}
