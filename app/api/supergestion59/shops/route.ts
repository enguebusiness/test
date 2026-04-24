import { getAppUrl } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";
import { listShops, getShop, registerShop } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { sendShopInvitationEmail } from "@/lib/email/resend";
import { randomBytes, createHash } from "crypto";
import path from "path";

function makeId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

function makeToken(): string {
  return randomBytes(32).toString("hex");
}

// GET — liste toutes les boutiques
export async function GET() {
  const { response } = await requireSuperRole();
  if (response) return response;

  const shops = listShops();
  return NextResponse.json(shops);
}

// POST — créer une nouvelle boutique + générer un lien d'inscription à usage unique
export async function POST(request: NextRequest) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { name, slug, adminEmail, shopType = "retail", setupPaid = false, planPriceCents = 8900 } = await request.json();

  if (!name || !slug) {
    return NextResponse.json({ error: "name et slug requis" }, { status: 400 });
  }

  const shopId = makeId();
  const dbDir = process.env.DB_DIR;
  if (!dbDir) return NextResponse.json({ error: "DB_DIR non configuré" }, { status: 500 });

  const dbPath = path.join(dbDir, `${shopId}.db`);

  try {
    // 1. Enregistrer dans superadmin.db
    registerShop({
      id: shopId,
      slug,
      name,
      admin_email: adminEmail ?? null,
      db_path: dbPath,
      active: 1,
      shop_type: shopType,
      setup_paid: setupPaid ? 1 : 0,
      plan_price_cents: planPriceCents,
      plan_start_at: new Date().toISOString(),
      notes: null,
      wallet_bg_color: null,
      wallet_fg_color: null,
      wallet_label_color: null,
      wallet_logo_url: null,
      wallet_strip_url: null,
      wallet_logo_text: null,
      wallet_tagline: null,
      wallet_program_name: null,
      email_header_bg_color: null,
      email_header_logo_url: null,
      loyalty_mode: "visits",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("UNIQUE constraint") || msg.includes("SQLITE_CONSTRAINT")) {
      return NextResponse.json({ error: "Ce slug existe déjà." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  // 2. Ouvrir la DB du shop (crée le fichier + applique les migrations)
  let token: string;
  try {
    const db = getDb(shopId);

    // Initialiser la table shops dans la DB du shop
    db.prepare(`
      INSERT OR IGNORE INTO shops (id, slug, name, admin_email, loyalty_mode, shop_type, active, setup_paid, plan_price_cents, plan_start_at)
      VALUES (?, ?, ?, ?, 'visits', ?, 1, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    `).run(shopId, slug, name, adminEmail ?? "", shopType, setupPaid ? 1 : 0, planPriceCents);

    // 3. Générer un token d'inscription
    token = makeToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO registration_tokens (id, shop_id, token, role, email, expires_at)
      VALUES (?, ?, ?, 'admin', ?, ?)
    `).run(makeId(), shopId, token, adminEmail ?? null, expiresAt);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const appUrl = getAppUrl();
  const registrationUrl = `${appUrl}/register?token=${token}`;

  // 4. Envoyer l'email d'invitation si l'email est renseigné
  let emailSent = false;
  if (adminEmail) {
    emailSent = await sendShopInvitationEmail({
      to: adminEmail,
      shopName: name,
      registrationUrl,
    }).then(() => true).catch(() => false);
  }

  return NextResponse.json({
    shopId,
    slug,
    registrationUrl,
    emailSent,
  });
}
