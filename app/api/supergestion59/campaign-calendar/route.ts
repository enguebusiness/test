import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getDb } from "@/lib/db/client";
import { randomBytes } from "crypto";

interface ImportEntry {
  planned_date: string; // YYYY-MM-DD
  title: string;
  notes?: string | null;
}

/**
 * POST /api/supergestion59/campaign-calendar
 * Importe un ensemble d'entrées de planning pour une boutique donnée.
 * Body: { shopId, entries: ImportEntry[], clearExisting?: boolean }
 */
export async function POST(request: NextRequest) {
  const { error, ctx } = await guardSuperRoute(request);
  if (error) return error;
  void ctx;

  const body = await request.json() as {
    shopId: string;
    entries: ImportEntry[];
    clearExisting?: boolean;
  };

  if (!body.shopId || !Array.isArray(body.entries) || body.entries.length === 0) {
    return NextResponse.json({ error: "shopId et entries requis" }, { status: 400 });
  }

  const db = getDb(body.shopId);

  if (body.clearExisting) {
    db.prepare("DELETE FROM campaign_calendar WHERE shop_id = ?").run(body.shopId);
  }

  const insert = db.prepare(
    "INSERT INTO campaign_calendar (id, shop_id, planned_date, title, notes) VALUES (?, ?, ?, ?, ?)"
  );

  const created: string[] = [];
  const importAll = db.transaction(() => {
    for (const e of body.entries) {
      if (!e.planned_date || !e.title?.trim()) continue;
      const id = randomBytes(4).toString("hex");
      insert.run(id, body.shopId, e.planned_date, e.title.trim(), e.notes ?? null);
      created.push(id);
    }
  });
  importAll();

  return NextResponse.json({ created: created.length, ids: created });
}
