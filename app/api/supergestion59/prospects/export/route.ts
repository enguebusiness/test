import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { getMasterKey } from "@/lib/db/keystore";
import { decrypt } from "@/lib/db/crypto";

const PII = ["first_name", "last_name", "email", "phone"] as const;

export async function GET(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const db = getSuperadminDb();
  const key = getMasterKey();
  const rows = db.prepare("SELECT * FROM prospects ORDER BY created_at DESC").all() as Record<string, unknown>[];

  const decrypted = rows.map(r => {
    const out = { ...r } as Record<string, unknown>;
    for (const f of PII) {
      const v = r[f];
      if (typeof v === "string" && v) { try { out[f] = decrypt(v, key); } catch { out[f] = ""; } }
    }
    return out;
  });

  const headers = ["id", "first_name", "last_name", "email", "phone", "company", "job_title", "source", "notes", "opted_in", "created_at"];
  const csv = [
    headers.join(","),
    ...decrypted.map(r => headers.map(h => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="prospects-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
