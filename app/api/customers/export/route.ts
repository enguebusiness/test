import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";

export async function GET(_req: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique non configurée" }, { status: 403 });

  const { data: customers, error } = await supabase
    .from("customers")
    .select("first_name, email, visit_count, opted_in, unsubscribed_at, created_at")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });

  const header = "Prénom,Email,Visites,Opt-in confirmé,Désinscrit le,Date d'inscription\n";
  const rows = (customers ?? []).map((c) => {
    const unsubDate = c.unsubscribed_at
      ? new Date(c.unsubscribed_at).toLocaleDateString("fr-FR")
      : "";
    return [
      c.first_name ?? "",
      c.email,
      c.visit_count ?? 0,
      c.opted_in ? "Oui" : "Non",
      unsubDate,
      new Date(c.created_at).toLocaleDateString("fr-FR"),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",");
  });

  const csv = header + rows.join("\n");
  const filename = `clients-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
