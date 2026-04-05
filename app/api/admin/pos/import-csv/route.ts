import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { randomBytes, createHash } from "crypto";

/**
 * POST /api/admin/pos/import-csv
 * Body: multipart/form-data avec champ "file" (CSV ou TSV)
 * Format attendu : date, montant, produit1, produit2, ...
 * Ou : colonnes nommées (détection automatique).
 *
 * Crée une pos_connection "csv" si elle n'existe pas,
 * puis insère les transactions (idempotent via external_id dans raw JSON).
 */

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "Fichier requis" }, { status: 400 });

  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return NextResponse.json({ error: "Fichier vide ou invalide" }, { status: 400 });

  const db = getDb(shopId);

  // Upsert la connexion CSV
  let conn = db.prepare(
    "SELECT id FROM pos_connections WHERE shop_id = ? AND provider = 'csv' LIMIT 1"
  ).get(shopId) as { id: string } | undefined;

  if (!conn) {
    const connId = opaqueId();
    db.prepare(
      "INSERT INTO pos_connections (id, shop_id, provider, active) VALUES (?, ?, 'csv', 1)"
    ).run(connId, shopId);
    conn = { id: connId };
  } else {
    db.prepare("UPDATE pos_connections SET active = 1 WHERE id = ?").run(conn.id);
  }

  // Détecter le séparateur
  const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map(h => h.trim().toLowerCase());

  // Trouver les colonnes
  const dateCol    = headers.findIndex(h => /date|heure|timestamp|horodatage/i.test(h));
  const amountCol  = headers.findIndex(h => /montant|total|amount|prix|ttc/i.test(h));
  const productCol = headers.findIndex(h => /produit|article|item|libellé|description/i.test(h));

  if (dateCol === -1 || amountCol === -1) {
    return NextResponse.json({
      error: "Colonnes 'date' et 'montant' introuvables. Nommez vos colonnes : date, montant, produit.",
    }, { status: 400 });
  }

  let inserted = 0;
  const errors: string[] = [];

  const insertStmt = db.prepare(
    "INSERT OR IGNORE INTO pos_transactions (id, shop_id, pos_connection_id, amount, status, raw) VALUES (?, ?, ?, ?, 'pending', ?)"
  );

  // Check by external_id stored in raw JSON
  const existsStmt = db.prepare(
    "SELECT 1 FROM pos_transactions WHERE shop_id = ? AND json_extract(raw, '$.external_id') = ? LIMIT 1"
  );

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map(c => c.trim());
    if (cols.length <= Math.max(dateCol, amountCol)) continue;

    const dateStr   = cols[dateCol];
    const amountStr = cols[amountCol].replace(/[€\s]/g, "").replace(",", ".");
    const amount    = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) continue;

    const amountCents  = Math.round(amount * 100);
    const transactedAt = parseDate(dateStr);
    if (!transactedAt) { errors.push(`Ligne ${i + 1}: date invalide "${dateStr}"`); continue; }

    let items: Array<{ name: string; quantity: number; price_cents: number }> = [];
    if (productCol !== -1 && cols[productCol]) {
      items = [{ name: cols[productCol], quantity: 1, price_cents: amountCents }];
    }

    const externalId = `csv_${transactedAt.toISOString()}_${amountCents}_${i}`;

    const exists = existsStmt.get(shopId, externalId);
    if (exists) continue;

    const raw = JSON.stringify({
      external_id: externalId,
      type: "sale",
      amount_cents: amountCents,
      currency: "EUR",
      items,
      transacted_at: transactedAt.toISOString(),
    });

    insertStmt.run(opaqueId(), shopId, conn.id, amount, raw);
    inserted++;
  }

  return NextResponse.json({ inserted, errors: errors.length ? errors : undefined, totalLines: lines.length - 1 });
}

function parseDate(str: string): Date | null {
  if (!str) return null;
  const iso = new Date(str);
  if (!isNaN(iso.getTime())) return iso;
  const fr = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*(\d{1,2}:\d{2})?/);
  if (fr) {
    const d = new Date(`${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}T${fr[4] ?? "12:00"}:00`);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}
