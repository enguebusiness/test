import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";

/**
 * GET /api/book/[shopSlug]/slots?date=2024-06-03&duration=60
 * Retourne les créneaux libres pour une date donnée (public, pas d'auth).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shopSlug: string }> }
) {
  const { shopSlug } = await params;

  const shop = getShopBySlug(shopSlug);
  if (!shop || !shop.active) {
    return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });
  }

  const dateStr  = request.nextUrl.searchParams.get("date");
  const duration = parseInt(request.nextUrl.searchParams.get("duration") ?? "60", 10);

  if (!dateStr) return NextResponse.json({ error: "date requis" }, { status: 400 });

  const db       = getDb(shop.id);
  const dayStart = new Date(dateStr + "T00:00:00");
  const dayEnd   = new Date(dateStr + "T23:59:59");

  // Existing appointments for this day
  const existing = db.prepare(`
    SELECT starts_at, ends_at FROM appointments
    WHERE shop_id = ? AND status NOT IN ('cancelled','no_show')
      AND starts_at >= ? AND starts_at <= ?
  `).all(shop.id, dayStart.toISOString(), dayEnd.toISOString()) as { starts_at: string; ends_at: string }[];

  // Generate slots 9h-18h every 30 min, filter occupied
  const OPEN_HOUR  = 9;
  const CLOSE_HOUR = 18;
  const SLOT_STEP  = 30; // minutes between slot starts

  const slots: string[] = [];
  const occupied: Array<{ starts_at: string; ends_at: string }> = [];

  for (let startMin = OPEN_HOUR * 60; startMin + duration <= CLOSE_HOUR * 60; startMin += SLOT_STEP) {
    const slotStart = new Date(dayStart);
    slotStart.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + duration * 60000);

    // Skip past slots
    if (slotStart <= new Date()) continue;

    // Check overlap with existing
    const busy = existing.some(e =>
      new Date(e.starts_at) < slotEnd && new Date(e.ends_at) > slotStart
    );
    if (busy) {
      occupied.push({ starts_at: slotStart.toISOString(), ends_at: slotEnd.toISOString() });
    } else {
      slots.push(slotStart.toISOString());
    }
  }

  return NextResponse.json({ shopId: shop.id, shopName: shop.name, slots, occupied });
}
