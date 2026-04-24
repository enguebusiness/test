import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { name, location } = await request.json();
  if (!name?.trim()) return NextResponse.json({ error: "Prénom requis" }, { status: 400 });

  const db = getDb(shopId);

  try {
    const id = opaqueId();
    db.prepare(
      "INSERT INTO sellers (id, shop_id, name, location) VALUES (?, ?, ?, ?)"
    ).run(id, shopId, name.trim(), location?.trim() || null);

    const seller = db.prepare("SELECT * FROM sellers WHERE id = ?").get(id) as any;
    return NextResponse.json({ seller });
  } catch (error: any) {
    if (error?.code === "SQLITE_CONSTRAINT_UNIQUE" || error?.message?.includes("UNIQUE")) {
      return NextResponse.json({ error: "Cette vendeuse existe déjà" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
