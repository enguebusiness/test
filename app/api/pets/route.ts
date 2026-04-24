import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const customerId = request.nextUrl.searchParams.get("customerId");

  let sql  = "SELECT * FROM pets WHERE shop_id = ?";
  const args: unknown[] = [shopId];
  if (customerId) { sql += " AND customer_id = ?"; args.push(customerId); }
  sql += " ORDER BY name";

  const rawPets = db.prepare(sql).all(...args) as any[];
  if (rawPets.length === 0) return NextResponse.json([]);

  const pets = rawPets.map((p) => decryptRow(p, key, ["name"]));

  // Enrich with last completed session per pet
  const petIds = pets.map((p) => p.id) as string[];
  const ph = petIds.map(() => "?").join(",");
  const now = new Date().toISOString();
  const lastAppts = db
    .prepare(
      `SELECT pet_id, starts_at, session_notes, service FROM appointments WHERE pet_id IN (${ph}) AND shop_id = ? AND starts_at < ? AND status IN ('done','completed') ORDER BY starts_at DESC`
    )
    .all(...petIds, shopId, now) as any[];

  const lastByPet: Record<string, { starts_at: string; session_notes: string | null; service: string | null }> = {};
  for (const appt of lastAppts) {
    if (!lastByPet[appt.pet_id]) lastByPet[appt.pet_id] = appt;
  }

  const enriched = pets.map((p) => ({
    ...p,
    last_session_at:      lastByPet[p.id]?.starts_at      ?? null,
    last_session_notes:   lastByPet[p.id]?.session_notes  ?? null,
    last_session_service: lastByPet[p.id]?.service        ?? null,
  }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  const body = await request.json();
  const { customerId, name, breed, coat_type, notes, birth_date, photo_url } = body;

  if (!customerId || !name?.trim()) {
    return NextResponse.json({ error: "customerId et name requis" }, { status: 400 });
  }

  const id  = opaqueId();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO pets (id, shop_id, customer_id, name, breed, coat_type, notes, birth_date, photo_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, shopId, customerId,
    encrypt(name.trim(), key),
    breed?.trim() || null,
    coat_type || null,
    notes?.trim() || null,
    birth_date || null,
    photo_url || null,
    now, now
  );

  const row = db.prepare("SELECT * FROM pets WHERE id = ?").get(id) as any;
  return NextResponse.json(decryptRow(row, key, ["name"]), { status: 201 });
}
