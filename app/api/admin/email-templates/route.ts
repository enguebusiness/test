import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";
import { GLOBAL_TEMPLATES } from "@/lib/campaigns/global-templates";

function genId() {
  return createHash("md5").update(randomBytes(16)).digest("hex").slice(0, 12);
}

function ensureGlobals(shopId: string) {
  const db = getDb(shopId);
  for (const t of GLOBAL_TEMPLATES) {
    const exists = db.prepare("SELECT id FROM email_templates WHERE id = ?").get(t.id);
    if (!exists) {
      db.prepare(`
        INSERT INTO email_templates (id, shop_id, name, category, subject, content_json, is_global)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `).run(t.id, shopId, t.name, t.category, t.subject, JSON.stringify(t.content_json));
    } else {
      // Toujours resynchroniser le contenu des templates globaux depuis la source de vérité
      db.prepare(`
        UPDATE email_templates SET name = ?, category = ?, subject = ?, content_json = ?
        WHERE id = ? AND is_global = 1
      `).run(t.name, t.category, t.subject, JSON.stringify(t.content_json), t.id);
    }
  }
}

/** GET /api/admin/email-templates */
export async function GET() {
  const { error, ctx } = await requireAdmin();
  if (error) return error;
  const { shopId } = ctx!;

  const db = getDb(shopId);
  ensureGlobals(shopId);

  const rows = db.prepare(`
    SELECT id, name, category, subject, content_json, is_global, created_at
    FROM email_templates
    WHERE shop_id = ?
    ORDER BY is_global DESC, created_at DESC
  `).all(shopId) as {
    id: string; name: string; category: string; subject: string;
    content_json: string; is_global: number; created_at: string;
  }[];

  // Build preheader lookup from source-of-truth TypeScript definitions
  const preheaderMap = new Map(GLOBAL_TEMPLATES.map(t => [t.id, t.preheader ?? ""]));

  return NextResponse.json(rows.map((r) => ({
    ...r,
    content_json: JSON.parse(r.content_json),
    is_global:    r.is_global === 1,
    preheader:    preheaderMap.get(r.id) ?? "",
  })));
}

/** POST /api/admin/email-templates — créer un template custom */
export async function POST(req: NextRequest) {
  const { error, ctx } = await requireAdmin();
  if (error) return error;
  const { shopId } = ctx!;

  const body = await req.json();
  const { name, category = "custom", subject = "", content_json } = body;
  if (!name || !content_json) {
    return NextResponse.json({ error: "name et content_json requis" }, { status: 400 });
  }

  const id = genId();
  const db = getDb(shopId);
  db.prepare(`
    INSERT INTO email_templates (id, shop_id, name, category, subject, content_json, is_global)
    VALUES (?, ?, ?, ?, ?, ?, 0)
  `).run(id, shopId, name, category, subject, JSON.stringify(content_json));

  return NextResponse.json({ id }, { status: 201 });
}
