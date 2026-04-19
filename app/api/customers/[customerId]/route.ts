import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { shopKey, encrypt, decrypt, decryptRow } from "@/lib/db/crypto";
import { signOptinToken, getAppUrl } from "@/lib/utils";
import { sendWelcomeEmail } from "@/lib/email/resend";

/** PATCH /api/customers/[customerId] — mise à jour des notes, prénom, nom, email */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;

  const { error: authError, ctx } = await requireAuth();
  if (authError) return authError;
  const { shopId } = ctx!;

  const body = await request.json();
  const key  = shopKey(shopId);

  const patch: Record<string, unknown> = {};
  if (body.notes      !== undefined) patch.notes      = body.notes?.trim()      || null;
  if (body.first_name !== undefined) patch.first_name = body.first_name?.trim() ? encrypt(body.first_name.trim(), key) : null;
  if (body.last_name  !== undefined) patch.last_name  = body.last_name?.trim()  ? encrypt(body.last_name.trim(), key)  : null;

  const emailChanging = body.email !== undefined;
  const newEmail = emailChanging ? (body.email?.trim().toLowerCase() || null) : null;

  if (emailChanging && newEmail) {
    patch.email = encrypt(newEmail, key);
    // Le consentement a été donné en personne (case "j'accepte") → on garde opted_in tel quel.
    // On réinitialise juste le désabonnement : nouvelle adresse = nouvelle chance.
    patch.unsubscribed_at = null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour" }, { status: 400 });
  }

  const db   = getDb(shopId);
  const sets = Object.keys(patch).map(k => `${k} = ?`).join(", ");

  try {
    db.prepare(`UPDATE customers SET ${sets} WHERE id = ? AND shop_id = ?`)
      .run(...Object.values(patch), customerId, shopId);

    const raw = db.prepare(
      "SELECT id, notes, first_name, last_name, email FROM customers WHERE id = ? AND shop_id = ?"
    ).get(customerId, shopId) as Record<string, unknown> | undefined;

    if (!raw) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const data = decryptRow(raw as never, key, ["first_name", "last_name", "email"] as never);

    // Envoie l'email de bienvenue à la nouvelle adresse
    if (emailChanging && newEmail) {
      try {
        const shop = db.prepare(
          `SELECT name, shop_type,
                  visit_reward_threshold, visit_reward_discount_pct,
                  email_header_bg_color, email_header_logo_url,
                  wallet_bg_color, wallet_logo_url,
                  reward_type, reward_label, reward_amount_euros, reward_min_purchase_euros
           FROM shops WHERE id = ? LIMIT 1`
        ).get(shopId) as Record<string, unknown> | undefined;

        if (shop && shop.shop_type !== "grooming") {
          const firstName = raw.first_name ? (decrypt(raw.first_name as string, key) ?? "") : "";
          const optinToken = await signOptinToken(shopId, newEmail, process.env.OPTIN_SECRET ?? "");
          await sendWelcomeEmail({
            to:          newEmail,
            firstName,
            shopName:    (shop.name as string) ?? "",
            shopId,
            customerId,
            optinToken,
            appUrl:      getAppUrl(),
            visitThreshold:         (shop.visit_reward_threshold  as number) ?? 10,
            discountPct:            (shop.visit_reward_discount_pct as number) ?? 20,
            headerBgColor:          (shop.email_header_bg_color as string | null) ?? (shop.wallet_bg_color as string | null) ?? null,
            headerLogoUrl:          (shop.email_header_logo_url  as string | null) ?? (shop.wallet_logo_url  as string | null) ?? null,
            rewardType:             (shop.reward_type  as "voucher_pct" | "gift" | "voucher_fixed") ?? "voucher_pct",
            rewardLabel:            (shop.reward_label as string | null) ?? null,
            rewardAmountEuros:      (shop.reward_amount_euros        as number | null) ?? null,
            rewardMinPurchaseEuros: (shop.reward_min_purchase_euros  as number | null) ?? null,
          });
          return NextResponse.json({ ...(data as object), welcomeSent: true });
        }
      } catch (err) {
        console.error("[PATCH customer] welcome email failed:", err);
        // L'update a réussi, on retourne quand même les données
      }
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
