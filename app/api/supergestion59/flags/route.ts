import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { listShops } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { randomBytes, createHash } from "crypto";

function makeId(): string {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

// PATCH — toggle un flag (par boutique)
export async function PATCH(request: NextRequest) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const body = await request.json();
  const { flagId, flagName, shopId, enabled } = body;

  if (typeof enabled !== "boolean") {
    return NextResponse.json({ error: "enabled (boolean) requis" }, { status: 400 });
  }

  try {
    if (flagId && shopId) {
      // Toggle par ID + shopId (depuis la page flags)
      const db = getDb(shopId);
      db.prepare("UPDATE feature_flags SET enabled = ? WHERE id = ? AND shop_id = ?")
        .run(enabled ? 1 : 0, flagId, shopId);
    } else if (flagId) {
      // Fallback: chercher le flag dans toutes les boutiques
      const shops = listShops();
      let found = false;
      for (const shop of shops) {
        try {
          const db = getDb(shop.id);
          const flag = db.prepare("SELECT id FROM feature_flags WHERE id = ?").get(flagId);
          if (flag) {
            db.prepare("UPDATE feature_flags SET enabled = ? WHERE id = ?").run(enabled ? 1 : 0, flagId);
            found = true;
            break;
          }
        } catch { /* skip */ }
      }
      if (!found) {
        return NextResponse.json({ error: "Flag introuvable" }, { status: 404 });
      }
    } else if (flagName && shopId) {
      // Upsert par nom + shopId
      const db = getDb(shopId);
      const existing = db.prepare("SELECT id FROM feature_flags WHERE shop_id = ? AND flag_name = ?").get(shopId, flagName);
      if (existing) {
        db.prepare("UPDATE feature_flags SET enabled = ? WHERE shop_id = ? AND flag_name = ?")
          .run(enabled ? 1 : 0, shopId, flagName);
      } else {
        db.prepare("INSERT INTO feature_flags (id, shop_id, flag_name, enabled) VALUES (?, ?, ?, ?)")
          .run(makeId(), shopId, flagName, enabled ? 1 : 0);
      }
    } else {
      return NextResponse.json({ error: "flagId (+ shopId) ou flagName + shopId requis" }, { status: 400 });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
