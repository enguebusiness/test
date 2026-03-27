import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface Params {
  params: Promise<{ token: string }>;
}

/**
 * GET /api/scan-session/[token]
 * Sondage : retourne le statut de la session (pending / claimed / expired).
 * Utilisé par la tablette (polling) et par la page /connect (pour récupérer le nom boutique).
 * Pas besoin d'auth — le sessionToken aléatoire fait office de secret.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  const { token } = await params;

  const admin = getSupabaseAdminClient();
  const { data: session, error } = await admin
    .from("scan_sessions")
    .select("customer_id, expires_at, claimed_at, shop_id, shops(name)")
    .eq("session_token", token)
    .single();

  if (error || !session) {
    return NextResponse.json({ error: "Session introuvable" }, { status: 404 });
  }

  const s = session as any;
  const now = new Date();

  if (!s.claimed_at && new Date(s.expires_at) < now) {
    return NextResponse.json({ status: "expired" });
  }

  if (s.claimed_at) {
    return NextResponse.json({ status: "claimed", customerId: s.customer_id });
  }

  return NextResponse.json({ status: "pending", shopName: s.shops?.name ?? null });
}
