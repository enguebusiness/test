import { getAppUrl } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, decryptRow } from "@/lib/db/crypto";
import { randomBytes, createHash } from "crypto";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { WheelInviteEmail } from "@/emails/WheelInviteEmail";

function opaqueId() {
  return createHash("md5").update(randomBytes(16)).digest("hex");
}

/**
 * POST /api/wheel/campaigns/[id]/send
 * 1. Crée un wheel_spin par cliente (token unique)
 * 2. Envoie un email personnalisé avec le lien de roue
 * 3. Marque la campagne comme envoyée
 */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId } = ctx!;

  const { id } = await params;
  const db  = getDb(shopId);
  const key = shopKey(shopId);

  // Récupérer la campagne
  const campaignRow = db
    .prepare(
      "SELECT * FROM wheel_campaigns WHERE id = ? AND shop_id = ? AND status = 'draft' LIMIT 1"
    )
    .get(id, shopId) as any;

  if (!campaignRow) {
    return NextResponse.json({ error: "Campagne introuvable ou déjà envoyée" }, { status: 404 });
  }

  const prizes = JSON.parse(campaignRow.prizes || "null") as Array<{
    label: string; description?: string; weight: number; color: string;
  }>;
  if (!prizes || prizes.length === 0) {
    return NextResponse.json({ error: "Configurez au moins un lot avant d'envoyer" }, { status: 400 });
  }

  // Récupérer la boutique
  const shopRow = db
    .prepare("SELECT name FROM shops WHERE id = ? LIMIT 1")
    .get(shopId) as any;

  // Récupérer les clientes optées et non désabonnées (PII chiffrée)
  const rawCustomers = db
    .prepare(
      "SELECT id, email, first_name FROM customers WHERE shop_id = ? AND opted_in = 1 AND unsubscribed_at IS NULL"
    )
    .all(shopId) as any[];

  const customers = rawCustomers.map((r) =>
    decryptRow(r, key, ["email", "first_name"])
  );

  if (customers.length === 0) {
    return NextResponse.json({ error: "Aucune cliente dans la base" }, { status: 400 });
  }

  // Créer les spin records (un par cliente) dans une transaction
  const now = new Date().toISOString();
  const insertSpin = db.prepare(
    "INSERT INTO wheel_spins (id, campaign_id, customer_id, shop_id, token, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  );

  const spins: Array<{ id: string; customer_id: string; token: string }> = [];
  const insertMany = db.transaction(() => {
    for (const c of customers) {
      const spinId = opaqueId();
      const token  = opaqueId();
      insertSpin.run(spinId, id, c.id, shopId, token, now);
      spins.push({ id: spinId, customer_id: c.id, token });
    }
  });
  insertMany();

  // Mapper token par customer_id
  const tokenByCustomer: Record<string, string> = {};
  for (const s of spins) {
    tokenByCustomer[s.customer_id] = s.token;
  }

  // Envoyer les emails en batch
  const resend   = new Resend(process.env.RESEND_API_KEY ?? "");
  const from     = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const appUrl   = getAppUrl();
  const shopName = shopRow?.name ?? "";

  const emailResults = await Promise.allSettled(
    customers.map(async (c) => {
      const token = tokenByCustomer[c.id];
      if (!token) return;
      const spinUrl = `${appUrl}/wheel/${token}`;
      const html = await render(
        WheelInviteEmail({ firstName: c.first_name ?? "", shopName, spinUrl })
      );
      return resend.emails.send({
        from,
        to: c.email,
        subject: `🎡 ${shopName} vous offre un tour de roue !`,
        html,
      });
    })
  );

  const sentCount = emailResults.filter((r) => r.status === "fulfilled").length;

  // Marquer la campagne comme envoyée
  db.prepare(
    "UPDATE wheel_campaigns SET status = 'sent', sent_count = ? WHERE id = ?"
  ).run(sentCount, id);

  return NextResponse.json({ success: true, sentCount });
}
