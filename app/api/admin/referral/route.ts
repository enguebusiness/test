import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, getShopId } from "@/lib/supabase/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getResend } from "@/lib/email/resend-internal";

export async function POST(request: NextRequest) {
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const shopId = await getShopId();
  if (!shopId) return NextResponse.json({ error: "Boutique introuvable" }, { status: 400 });

  const body = await request.json();
  const { contactName, phone, boutiqueName } = body as {
    contactName?: string;
    phone?: string;
    boutiqueName?: string;
  };

  if (!contactName || !phone || !boutiqueName) {
    return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const { data: shop } = await admin.from("shops").select("name, admin_email").eq("id", shopId).single();

  const to = process.env.HOOKLAB_ADMIN_EMAIL ?? process.env.RESEND_FROM_EMAIL ?? "contact@hooklab.fr";
  const resend = getResend();

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr",
    to,
    subject: `Nouveau parrainage — ${shop?.name ?? "Boutique inconnue"}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px;background:#0a0a14;color:#e5e5e5;border-radius:12px;">
        <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#666;">Récurrence · Parrainage</p>
        <h1 style="margin:0 0 24px;font-size:22px;font-weight:800;color:#fff;">Nouveau parrainage ✨</h1>
        <p style="margin:0 0 4px;font-size:13px;color:#999;">La boutique qui parraine</p>
        <p style="margin:0 0 24px;font-size:16px;font-weight:600;color:#fff;">${shop?.name ?? "—"}</p>
        <hr style="border:none;border-top:1px solid #1e1e2e;margin:0 0 24px;" />
        <p style="margin:0 0 4px;font-size:13px;color:#999;">Contact à appeler</p>
        <p style="margin:0 0 2px;font-size:16px;font-weight:600;color:#fff;">${contactName}</p>
        <p style="margin:0 0 24px;font-size:15px;color:#e8c547;">${phone}</p>
        <p style="margin:0 0 4px;font-size:13px;color:#999;">Nom de la boutique prospect</p>
        <p style="margin:0 0 32px;font-size:16px;font-weight:600;color:#fff;">${boutiqueName}</p>
        <p style="margin:0;font-size:12px;color:#555;">À contacter pour offrir 1 mois offert au parrain + 1 mois offert à la filleule.</p>
      </div>
    `,
  });

  return NextResponse.json({ success: true });
}
