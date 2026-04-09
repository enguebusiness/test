import { NextRequest, NextResponse } from "next/server";
import { allShopIds, getDb } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { createPasswordResetToken } from "@/lib/db/auth";
import { getAppUrl } from "@/lib/utils";
import { getResend } from "@/lib/email/resend-internal";

/**
 * POST /api/auth/forgot-password
 * Corps : { email }
 *
 * Sécurité :
 * - Toujours 200 même si email inconnu (anti-énumération)
 * - Délai fixe 200ms minimum (anti-timing)
 * - Token brut dans l'URL, seul le hash SHA-256 est stocké en DB
 */
export async function POST(request: NextRequest) {
  const start = Date.now();
  const ok    = NextResponse.json({ ok: true });

  const enforce200ms = async () => {
    const elapsed = Date.now() - start;
    if (elapsed < 200) await new Promise(r => setTimeout(r, 200 - elapsed));
  };

  let email = "";
  try {
    const body = await request.json();
    email = (body.email ?? "").trim().toLowerCase();
  } catch {
    await enforce200ms();
    return ok;
  }

  if (!email) { await enforce200ms(); return ok; }

  try {
    const shopIds = allShopIds();
    console.log(`[forgot-password] ${shopIds.length} shops à scanner pour ${email}`);

    let foundShopId:   string | null = null;
    let foundUserId:   string | null = null;
    let foundShopName: string        = "Récurrence";

    for (const shopId of shopIds) {
      try {
        const shop = getShop(shopId);
        if (!shop) { console.log(`[forgot-password] shop ${shopId} absent de la registry`); continue; }
        if (!shop.active) { console.log(`[forgot-password] shop ${shopId} inactif`); continue; }

        const db    = getDb(shopId);
        const key   = shopKey(shopId);
        const users = db.prepare("SELECT id, email FROM admin_users WHERE shop_id = ?")
          .all(shopId) as { id: string; email: string }[];

        console.log(`[forgot-password] shop ${shopId} (${shop.name}) : ${users.length} admin(s)`);

        const user = users.find(u => {
          try {
            const decrypted = decrypt(u.email, key);
            return decrypted === email;
          } catch (e) {
            console.error(`[forgot-password]  decrypt échoué pour user ${u.id}:`, e);
            return false;
          }
        });

        if (user) {
          foundShopId   = shopId;
          foundUserId   = user.id;
          foundShopName = shop.name ?? "Récurrence";
          console.log(`[forgot-password] utilisateur trouvé dans shop ${shopId}`);
          break;
        }
      } catch (err) {
        console.error(`[forgot-password] erreur shop ${shopId}:`, err);
      }
    }

    if (!foundShopId || !foundUserId) {
      console.log(`[forgot-password] aucun utilisateur trouvé pour ${email}`);
      await enforce200ms();
      return ok;
    }

    const db       = getDb(foundShopId);
    const rawToken = await createPasswordResetToken(db, foundShopId, foundUserId);
    const appUrl   = getAppUrl();
    const resetUrl = `${appUrl}/reset-password?token=${rawToken}&shop=${foundShopId}`;
    console.log(`[forgot-password] token créé, envoi email à ${email}`);

    const resend   = getResend();
    const from     = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
    const esc      = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<style>body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:40px 20px}
.wrap{max-width:480px;margin:0 auto}.card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.header{background:#1C1C1E;padding:24px 32px;text-align:center}
.header h1{margin:0;font-size:20px;font-weight:700;color:#fff}
.body{padding:28px 32px}.msg{font-size:14px;line-height:1.7;color:#1c1c1e;margin:0 0 20px}
.btn{display:block;width:100%;box-sizing:border-box;background:#1C1C1E;color:#fff;text-decoration:none;text-align:center;padding:14px 24px;border-radius:10px;font-size:14px;font-weight:600}
.note{margin-top:16px;font-size:12px;color:#8E8E93;line-height:1.5}
.footer{padding:16px 32px 24px;font-size:11px;color:#AEAEB2;text-align:center}</style>
</head><body><div class="wrap"><div class="card">
<div class="header"><h1>${esc(foundShopName)}</h1></div>
<div class="body">
<p class="msg">Bonjour,<br><br>Vous avez demandé à réinitialiser le mot de passe de votre espace <strong>${esc(foundShopName)}</strong>.<br>Cliquez sur le bouton ci-dessous — ce lien est valable <strong>1 heure</strong>.</p>
<a href="${resetUrl}" class="btn">Réinitialiser mon mot de passe</a>
<p class="note">Si vous n'avez pas fait cette demande, ignorez cet email. Votre mot de passe n'a pas été modifié.<br><br>Lien direct : ${resetUrl}</p>
</div>
<div class="footer">Récurrence par Hooklab — Espace gérant ${esc(foundShopName)}</div>
</div></div></body></html>`;

    const sendResult = await resend.emails.send({
      from,
      to:      email,
      subject: `Réinitialisation de votre mot de passe — ${foundShopName}`,
      html,
    });

    if (sendResult.error) {
      console.error(`[forgot-password] Resend error:`, sendResult.error);
    } else {
      console.log(`[forgot-password] email envoyé, id=${sendResult.data?.id}`);
    }
  } catch (err) {
    console.error("[forgot-password] erreur globale:", err);
  }

  await enforce200ms();
  return ok;
}
