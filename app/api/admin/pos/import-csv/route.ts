import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/admin/pos/import-csv
 * Body: multipart/form-data avec champ "file" (CSV ou TSV)
 * Format attendu : date, montant, produit1, produit2, ...
 * Ou : colonnes nommées (détection automatique).
 *
 * Crée une pos_connection "csv" si elle n'existe pas,
 * puis insère les transactions (idempotent via hash date+montant).
 */
export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "Fichier requis" }, { status: 400 });

  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return NextResponse.json({ error: "Fichier vide ou invalide" }, { status: 400 });

  const admin = getSupabaseAdminClient();

  // Upsert la connexion CSV
  const { data: conn } = await (admin as any)
    .from("pos_connections")
    .upsert({
      shop_id: shopId,
      provider: "csv",
      active: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: "shop_id,provider" })
    .select("id")
    .single();

  if (!conn) return NextResponse.json({ error: "Erreur connexion CSV" }, { status: 500 });

  // Détecter le séparateur
  const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map(h => h.trim().toLowerCase());

  // Trouver les colonnes
  const dateCol = headers.findIndex(h => /date|heure|timestamp|horodatage/i.test(h));
  const amountCol = headers.findIndex(h => /montant|total|amount|prix|ttc/i.test(h));
  const productCol = headers.findIndex(h => /produit|article|item|libellé|description/i.test(h));

  if (dateCol === -1 || amountCol === -1) {
    return NextResponse.json({
      error: "Colonnes 'date' et 'montant' introuvables. Nommez vos colonnes : date, montant, produit.",
    }, { status: 400 });
  }

  let inserted = 0;
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map(c => c.trim());
    if (cols.length <= Math.max(dateCol, amountCol)) continue;

    const dateStr = cols[dateCol];
    const amountStr = cols[amountCol].replace(/[€\s]/g, "").replace(",", ".");
    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) continue;

    const amountCents = Math.round(amount * 100);
    const transactedAt = parseDate(dateStr);
    if (!transactedAt) { errors.push(`Ligne ${i + 1}: date invalide "${dateStr}"`); continue; }

    // Produits : prendre la colonne produit, ou toutes les colonnes après montant
    let items: Array<{ name: string; quantity: number; price_cents: number }> = [];
    if (productCol !== -1 && cols[productCol]) {
      items = [{ name: cols[productCol], quantity: 1, price_cents: amountCents }];
    }

    // ID unique = hash de (date + montant + ligne) pour idempotence
    const externalId = `csv_${transactedAt.toISOString()}_${amountCents}_${i}`;

    const { error } = await (admin as any)
      .from("pos_transactions")
      .upsert({
        shop_id: shopId,
        pos_connection_id: conn.id,
        external_id: externalId,
        type: "sale",
        status: "pending",
        amount_cents: amountCents,
        items,
        transacted_at: transactedAt.toISOString(),
      }, { onConflict: "shop_id,external_id", ignoreDuplicates: true });

    if (!error) inserted++;
  }

  // Mettre à jour last_synced
  await (admin as any)
    .from("pos_connections")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("id", conn.id);

  return NextResponse.json({ inserted, errors: errors.length ? errors : undefined, totalLines: lines.length - 1 });
}

function parseDate(str: string): Date | null {
  // Formats : "2026-04-03", "03/04/2026", "03/04/2026 14:30", "2026-04-03T14:30:00"
  if (!str) return null;
  // ISO
  const iso = new Date(str);
  if (!isNaN(iso.getTime())) return iso;
  // FR: dd/mm/yyyy [hh:mm]
  const fr = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*(\d{1,2}:\d{2})?/);
  if (fr) {
    const d = new Date(`${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}T${fr[4] ?? "12:00"}:00`);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}
