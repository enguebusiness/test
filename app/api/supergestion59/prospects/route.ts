import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { getMasterKey } from "@/lib/db/keystore";
import { encrypt, decrypt } from "@/lib/db/crypto";

const PII = ["first_name", "last_name", "email", "phone"] as const;

function getKey() {
  return getMasterKey(); // superadmin uses master key directly
}

function encryptProspect(data: Record<string, string | null | undefined>) {
  const key = getKey();
  const out: Record<string, string | null> = {};
  for (const field of PII) {
    const v = data[field];
    out[field] = v?.trim() ? encrypt(v.trim(), key) : null;
  }
  return out;
}

function decryptProspect(row: Record<string, unknown>) {
  const key = getKey();
  const out = { ...row } as Record<string, unknown>;
  for (const field of PII) {
    const v = row[field];
    if (typeof v === "string" && v) {
      try { out[field] = decrypt(v, key); } catch { out[field] = null; }
    }
  }
  return out;
}

// GET /api/supergestion59/prospects — list all
// POST /api/supergestion59/prospects — create one

export async function GET(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const db = getSuperadminDb();
  const rows = db.prepare(
    "SELECT * FROM prospects ORDER BY created_at DESC"
  ).all() as Record<string, unknown>[];

  return NextResponse.json(rows.map(decryptProspect));
}

export async function POST(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const db = getSuperadminDb();
  const body = await request.json();
  const { first_name, last_name, email, phone, company, job_title, source, notes, opted_in } = body;

  const enc = encryptProspect({ first_name, last_name, email, phone });
  const now = new Date().toISOString();

  const id = db.prepare(
    `INSERT INTO prospects (first_name, last_name, email, phone, company, job_title, source, notes, opted_in, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
  ).get(
    enc.first_name, enc.last_name, enc.email, enc.phone,
    company?.trim() || null,
    job_title?.trim() || null,
    source || "manuel",
    notes?.trim() || null,
    opted_in ? 1 : 0,
    now, now
  ) as { id: string };

  const row = db.prepare("SELECT * FROM prospects WHERE id = ?").get(id.id) as Record<string, unknown>;
  return NextResponse.json(decryptProspect(row), { status: 201 });
}
