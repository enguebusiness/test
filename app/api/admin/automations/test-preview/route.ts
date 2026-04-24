import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";

export async function GET(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (q.length < 2) return NextResponse.json({ customers: [] });

  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Since first_name and last_name are encrypted we can't do LIKE in SQL.
  // Fetch a broader set and filter in-process after decryption.
  const rows = db.prepare(
    "SELECT id, first_name, last_name, email FROM customers WHERE shop_id = ? AND opted_in = 1 ORDER BY created_at DESC LIMIT 500"
  ).all(shopId) as Array<{ id: string; first_name: string | null; last_name: string | null; email: string | null }>;

  const qLower = q.toLowerCase();
  const matched = rows
    .map(r => ({
      id:         r.id,
      first_name: decrypt(r.first_name, key),
      last_name:  decrypt(r.last_name, key),
      email:      decrypt(r.email, key),
    }))
    .filter(c =>
      (c.first_name ?? "").toLowerCase().includes(qLower) ||
      (c.last_name  ?? "").toLowerCase().includes(qLower)
    )
    .slice(0, 8);

  if (!matched.length) return NextResponse.json({ customers: [] });

  const results = matched.map((c) => {
    const pet = db.prepare(
      "SELECT name, birth_date FROM pets WHERE customer_id = ? AND shop_id = ? ORDER BY created_at ASC LIMIT 1"
    ).get(c.id, shopId) as { name: string | null; birth_date: string | null } | undefined;

    const petName = pet?.name ? decrypt(pet.name, key) : null;
    const petAge  = pet?.birth_date
      ? Math.floor((Date.now() - new Date(pet.birth_date).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    return {
      id:         c.id,
      first_name: c.first_name,
      last_name:  c.last_name,
      email:      c.email,
      pet_name:   petName,
      pet_age:    petAge,
    };
  });

  return NextResponse.json({ customers: results });
}
