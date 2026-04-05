import { NextRequest, NextResponse } from "next/server";
import { updateShop, getSuperadminDb, verifyTotp, getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { logAdminAction } from "@/lib/audit";
import { decrypt } from "@/lib/db/crypto";
import { getMasterKey, deriveShopKey } from "@/lib/db/keystore";
import { createHmac } from "crypto";
import fs from "fs";
import path from "path";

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

// DELETE — supprimer définitivement une boutique (TOTP requis)
export async function DELETE(request: NextRequest, { params }: Params) {
  const { ctx, response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await params;
  const { totpCode } = await request.json();
  if (!totpCode) return NextResponse.json({ error: "Code TOTP requis" }, { status: 400 });

  // Vérifier le TOTP du superadmin
  const db  = getSuperadminDb();
  const key = Buffer.from(createHmac("sha256", getMasterKey()).update("superadmin:supergestion59").digest()).subarray(0, 32);
  const user = db.prepare("SELECT * FROM superadmin_users WHERE id = ?").get(ctx!.userId) as any;
  if (!user) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 403 });

  const secret = decrypt(user.totp_secret_enc, key);
  if (!secret || !verifyTotp(secret, totpCode.replace(/\s/g, ""))) {
    return NextResponse.json({ error: "Code TOTP incorrect" }, { status: 403 });
  }

  const shop = getShop(shopId);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  // Supprimer le fichier .db de la boutique
  const dbPath = shop.db_path ?? path.join(process.env.DB_DIR ?? "/var/data/recurrence/shops", `${shopId}.db`);
  try {
    if (fs.existsSync(dbPath))     fs.unlinkSync(dbPath);
    if (fs.existsSync(dbPath + "-wal")) fs.unlinkSync(dbPath + "-wal");
    if (fs.existsSync(dbPath + "-shm")) fs.unlinkSync(dbPath + "-shm");
  } catch {
    // Continue même si le fichier n'existe pas
  }

  // Supprimer de la registry superadmin
  db.prepare("DELETE FROM shops_registry WHERE id = ?").run(shopId);

  logAdminAction({
    shopId,
    userId: ctx!.userId,
    userRole: "system",
    action: "customer.delete",
    resourceType: "shop",
    resourceId: shopId,
    metadata: { action: "shop_deleted", name: shop.name, by: ctx!.userId },
    ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined,
  });

  return NextResponse.json({ success: true });
}
