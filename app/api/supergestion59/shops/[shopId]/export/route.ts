import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireSuperRole } from "@/lib/supergestion59-guard";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ shopId: string }> }) {
  const { response } = await requireSuperRole();
  if (response) return response;

  const { shopId } = await params;
  const admin = getSupabaseAdminClient();

  const { data: customers, error } = await admin
    .from("customers")
    .select("first_name, last_name, email, phone, visit_count, opted_in, unsubscribed_at, created_at")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });

  const header = "Prénom,Nom,Email,Téléphone,Visites,Opt-in confirmé,Désinscrit le,Date d'inscription\n";
  const rows = (customers ?? []).map((c) => {
    const unsubDate = c.unsubscribed_at
      ? new Date(c.unsubscribed_at).toLocaleDateString("fr-FR")
      : "";
    return [
      c.first_name ?? "",
      (c as any).last_name ?? "",
      c.email,
      (c as any).phone ?? "",
      c.visit_count ?? 0,
      c.opted_in ? "Oui" : "Non",
      unsubDate,
      new Date(c.created_at).toLocaleDateString("fr-FR"),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });

  const csv = header + rows.join("\n");
  const filename = `clients-${shopId.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
