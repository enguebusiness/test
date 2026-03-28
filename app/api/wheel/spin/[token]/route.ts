import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

/** GET /api/wheel/spin/[token] — données publiques du tour (page cliente) */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdminClient();

  const { data: spin } = await admin
    .from("wheel_spins")
    .select("*, campaign:wheel_campaigns(title, prizes), customer:customers(first_name, last_name), shop:shops(name)")
    .eq("token", token)
    .single();

  if (!spin) return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });

  return NextResponse.json({
    campaignTitle: (spin.campaign as any)?.title ?? "Roue de la Fortune",
    prizes: (spin.campaign as any)?.prizes ?? [],
    shopName: (spin.shop as any)?.name ?? "",
    customerFirstName: (spin.customer as any)?.first_name ?? "",
    alreadySpun: !!spin.spun_at,
    spunAt: spin.spun_at ?? null,
    prizeLabel: spin.prize_label,
    prizeDescription: spin.prize_description,
    prizeIndex: spin.prize_index,
  });
}

/** POST /api/wheel/spin/[token] — execute le tirage, enregistre le résultat */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = getSupabaseAdminClient();

  const { data: spin } = await admin
    .from("wheel_spins")
    .select("*, campaign:wheel_campaigns(prizes)")
    .eq("token", token)
    .single();

  if (!spin) return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  if (spin.spun_at) return NextResponse.json({ error: "Vous avez déjà joué !" }, { status: 409 });

  const prizes = (spin.campaign as any)?.prizes as Array<{
    label: string; description?: string; weight: number; color: string;
  }>;
  if (!prizes || prizes.length === 0) {
    return NextResponse.json({ error: "Aucun lot configuré" }, { status: 400 });
  }

  // Tirage pondéré
  const totalWeight = prizes.reduce((s, p) => s + (p.weight ?? 1), 0);
  let rand = Math.random() * totalWeight;
  let prizeIndex = prizes.length - 1;
  for (let i = 0; i < prizes.length; i++) {
    rand -= prizes[i].weight ?? 1;
    if (rand <= 0) { prizeIndex = i; break; }
  }
  const prize = prizes[prizeIndex];

  await admin
    .from("wheel_spins")
    .update({
      prize_index:       prizeIndex,
      prize_label:       prize.label,
      prize_description: prize.description ?? null,
      spun_at:           new Date().toISOString(),
    })
    .eq("token", token);

  return NextResponse.json({
    prizeIndex,
    prizeLabel:       prize.label,
    prizeDescription: prize.description ?? null,
  });
}
