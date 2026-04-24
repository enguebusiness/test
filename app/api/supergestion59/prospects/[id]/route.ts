import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { getMasterKey } from "@/lib/db/keystore";
import { encrypt, decrypt } from "@/lib/db/crypto";

const PII = ["first_name", "last_name", "email", "phone"] as const;

function getKey() { return getMasterKey(); }

function decryptProspect(row: Record<string, unknown>) {
  const key = getKey();
  const out = { ...row } as Record<string, unknown>;
  for (const f of PII) {
    const v = row[f];
    if (typeof v === "string" && v) { try { out[f] = decrypt(v, key); } catch { out[f] = null; } }
  }
  return out;
}

interface Params { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;
  const { id } = await params;
  const db = getSuperadminDb();
  const body = await request.json();
  const key = getKey();
  const now = new Date().toISOString();

  const sets: string[] = ["updated_at = ?"];
  const vals: unknown[] = [now];

  for (const f of PII) {
    if (f in body) { sets.push(`${f} = ?`); vals.push(body[f]?.trim() ? encrypt(body[f].trim(), key) : null); }
  }
  for (const f of ["company", "job_title", "source", "notes"] as const) {
    if (f in body) { sets.push(`${f} = ?`); vals.push(body[f] || null); }
  }
  if ("opted_in" in body) { sets.push("opted_in = ?"); vals.push(body.opted_in ? 1 : 0); }
  if ("unsubscribed_at" in body) { sets.push("unsubscribed_at = ?"); vals.push(body.unsubscribed_at || null); }

  vals.push(id);
  db.prepare(`UPDATE prospects SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  const row = db.prepare("SELECT * FROM prospects WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  return NextResponse.json(decryptProspect(row));
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;
  const { id } = await params;
  getSuperadminDb().prepare("DELETE FROM prospects WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
