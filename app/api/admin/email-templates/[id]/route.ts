import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

function genId() {
  return createHash("md5").update(randomBytes(16)).digest("hex").slice(0, 12);
}

/** PATCH /api/admin/email-templates/[id] — modifier nom/sujet/contenu (non-global uniquement) */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, ctx } = await requireAdmin();
  if (error) return error;
  const { shopId } = ctx!;
  const { id } = await params;

  const db  = getDb(shopId);
  const row = db.prepare("SELECT is_global FROM email_templates WHERE id = ? AND shop_id = ?").get(id, shopId) as { is_global: number } | undefined;
  if (!row) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (row.is_global) return NextResponse.json({ error: "Les modèles Hooklab ne sont pas modifiables" }, { status: 403 });

  const body = await req.json();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (body.name        !== undefined) { fields.push("name = ?");         values.push(body.name); }
  if (body.subject     !== undefined) { fields.push("subject = ?");      values.push(body.subject); }
  if (body.category    !== undefined) { fields.push("category = ?");     values.push(body.category); }
  if (body.content_json !== undefined) { fields.push("content_json = ?"); values.push(JSON.stringify(body.content_json)); }

  if (!fields.length) return NextResponse.json({ ok: true });

  values.push(id, shopId);
  db.prepare(`UPDATE email_templates SET ${fields.join(", ")} WHERE id = ? AND shop_id = ?`).run(...values);

  return NextResponse.json({ ok: true });
}

/** DELETE /api/admin/email-templates/[id] */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { error, ctx } = await requireAdmin();
  if (error) return error;
  const { shopId } = ctx!;
  const { id } = await params;

  const db  = getDb(shopId);
  const row = db.prepare("SELECT is_global FROM email_templates WHERE id = ? AND shop_id = ?").get(id, shopId) as { is_global: number } | undefined;
  if (!row) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (row.is_global) return NextResponse.json({ error: "Les modèles Hooklab ne sont pas supprimables" }, { status: 403 });

  db.prepare("DELETE FROM email_templates WHERE id = ? AND shop_id = ?").run(id, shopId);
  return NextResponse.json({ ok: true });
}

