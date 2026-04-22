import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual as cryptoSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { getResend } from "@/lib/email/resend-internal";

function timingSafeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return cryptoSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * POST /api/webhooks/resend
 *
 * Reçoit les événements Resend (email.opened, email.clicked).
 * Authentification via header x-resend-signature (ou fallback query param
 * pour la rétrocompatibilité — à supprimer une fois le dashboard Resend mis à jour).
 *
 * Met à jour les stats de campagne en temps réel.
 */
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[webhook/resend] RESEND_WEBHOOK_SECRET non configuré — webhook rejeté");
    return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });
  }
  // Préférer le header HTTP (secret non exposé dans les logs d'accès)
  const incoming = req.headers.get("x-resend-signature")
    ?? req.nextUrl.searchParams.get("secret")
    ?? "";
  if (!timingSafeEqual(incoming, webhookSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { type: string; data: { email_id: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { type, data } = body;
  if (!data?.email_id) return NextResponse.json({ ok: true });

  // ── Bounces et retards de livraison ──────────────────────────────────────
  if (type === "email.bounced" || type === "email.delivery_delayed") {
    await handleBounce(type, data as Record<string, unknown>);
    return NextResponse.json({ ok: true });
  }

  if (type !== "email.opened" && type !== "email.clicked") {
    return NextResponse.json({ ok: true });
  }

  // Chercher le campaign_send dans toutes les DBs shops
  let shopId: string | null = null;
  let sendRow: any = null;

  for (const sid of allShopIds()) {
    const db = getDb(sid);
    const row = db.prepare(
      "SELECT campaign_id, shop_id FROM campaign_sends WHERE resend_id = ? LIMIT 1"
    ).get(data.email_id) as any;
    if (row) { shopId = sid; sendRow = row; break; }
  }

  if (!sendRow || !shopId) return NextResponse.json({ ok: true });

  const db = getDb(shopId);

  // Récupérer les stats actuelles depuis la colonne stats (JSON)
  const campaign = db.prepare(
    "SELECT stats FROM campaigns WHERE id = ? AND shop_id = ? LIMIT 1"
  ).get(sendRow.campaign_id, shopId) as any;

  if (!campaign) return NextResponse.json({ ok: true });

  let stats: Record<string, number> = {};
  try { stats = JSON.parse(campaign.stats || "{}"); } catch { /* empty */ }

  const field = type === "email.opened" ? "opened" : "clicked";
  const updatedStats = { ...stats, [field]: (stats[field] ?? 0) + 1 };

  db.prepare(
    "UPDATE campaigns SET stats = ? WHERE id = ? AND shop_id = ?"
  ).run(
    JSON.stringify(updatedStats),
    sendRow.campaign_id,
    shopId,
  );

  return NextResponse.json({ ok: true });
}

async function handleBounce(type: string, data: Record<string, unknown>) {
  // Les tags shop_id + customer_id sont ajoutés lors de l'envoi
  const tags = data.tags as Record<string, string> | undefined;
  const shopId     = tags?.shop_id;
  const customerId = tags?.customer_id;
  if (!shopId || !customerId) return;

  const reason = (() => {
    const bounce = data.bounce as Record<string, unknown> | undefined;
    if (bounce?.message) return String(bounce.message);
    if (type === "email.delivery_delayed") return "Boîte pleine ou serveur indisponible";
    return "Bounce";
  })();

  try {
    const db  = getDb(shopId);
    const key = shopKey(shopId);

    db.prepare(
      "UPDATE customers SET email_bounce_at = ?, email_bounce_reason = ? WHERE id = ? AND shop_id = ?"
    ).run(new Date().toISOString(), reason, customerId, shopId);

    // Récupérer infos pour l'alerte admin
    const customer = db.prepare(
      "SELECT first_name, email FROM customers WHERE id = ? AND shop_id = ? LIMIT 1"
    ).get(customerId, shopId) as { first_name: string | null; email: string | null } | undefined;

    const adminRow = db.prepare(
      "SELECT email FROM admin_users WHERE shop_id = ? ORDER BY created_at ASC LIMIT 1"
    ).get(shopId) as { email: string | null } | undefined;

    const shop = db.prepare(
      "SELECT name FROM shops WHERE id = ? LIMIT 1"
    ).get(shopId) as { name: string } | undefined;

    const adminEmail   = adminRow?.email   ? decrypt(adminRow.email,   key) : null;
    if (!adminEmail) return;

    const customerName  = customer?.first_name ? (decrypt(customer.first_name, key) ?? "Cliente") : "Cliente";
    const customerEmail = customer?.email      ? (decrypt(customer.email,      key) ?? "—")       : "—";
    const shopName = shop?.name ?? shopId;

    await getResend().emails.send({
      from: `"Récurrence" <${process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr"}>`,
      to:   adminEmail,
      subject: `⚠️ Email non délivré — ${customerName}`,
      html: `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"></head>
<body style="font-family:Arial,sans-serif;background:#f5f5f5;padding:32px">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;padding:28px 32px;box-shadow:0 2px 8px rgba(0,0,0,.07)">
  <p style="font-size:20px;font-weight:800;color:#1C1C1E;margin:0 0 8px">⚠️ Email non délivré</p>
  <p style="color:#8E8E93;font-size:13px;margin:0 0 24px">Boutique : <strong style="color:#1C1C1E">${shopName}</strong></p>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    <tr><td style="padding:8px 0;color:#8E8E93;width:130px">Cliente</td><td style="padding:8px 0;color:#1C1C1E;font-weight:600">${customerName}</td></tr>
    <tr><td style="padding:8px 0;color:#8E8E93">Email</td><td style="padding:8px 0;color:#1C1C1E">${customerEmail}</td></tr>
    <tr><td style="padding:8px 0;color:#8E8E93">Raison</td><td style="padding:8px 0;color:#DC2626;font-weight:600">${reason}</td></tr>
  </table>
  <p style="margin-top:24px;font-size:13px;color:#8E8E93">Vérifiez l'adresse email dans la fiche cliente et corrigez-la si nécessaire.</p>
</div></body></html>`,
    });
  } catch (e) {
    console.error("[webhook/resend] handleBounce error:", e);
  }
}
