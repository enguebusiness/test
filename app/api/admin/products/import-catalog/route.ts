import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { STANDARD_CATALOG } from "@/lib/grooming/catalog-templates";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST() {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db = getDb(shopId);

  // Récupérer les noms des produits existants pour éviter les doublons
  const existing = db
    .prepare("SELECT name FROM shop_products WHERE shop_id = ?")
    .all(shopId) as any[];

  const existingNames = new Set(existing.map((p: any) => p.name.toLowerCase().trim()));

  // Filtrer les produits du catalogue qui n'existent pas encore
  const newProducts = STANDARD_CATALOG.filter(
    (p) => !existingNames.has(p.name.toLowerCase().trim())
  );

  if (newProducts.length === 0) {
    return NextResponse.json({ imported: 0, message: "Tous les produits du catalogue existent déjà." });
  }

  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO shop_products (id, shop_id, name, description, coat_types, trigger_needs, price_cents, photo_url, active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?)
  `);

  const insertMany = db.transaction((products: typeof newProducts) => {
    for (const p of products) {
      insert.run(
        opaqueId(),
        shopId,
        p.name,
        p.description,
        JSON.stringify(p.coat_types),
        JSON.stringify(p.trigger_needs),
        now
      );
    }
  });

  try {
    insertMany(newProducts);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }

  return NextResponse.json({ imported: newProducts.length }, { status: 201 });
}
