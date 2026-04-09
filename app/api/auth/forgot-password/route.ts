import { NextRequest, NextResponse } from "next/server";
import { getShopBySlug } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { shopKey, decrypt } from "@/lib/db/crypto";
import { createPasswordResetToken } from "@/lib/db/auth";
import { getAppUrl } from "@/lib/utils";
import { Resend } from "resend";

/**
 * POST /api/auth/forgot-password
 * Corps : { slug, email }
 *
 * Sécurité :
 * - Toujours 200 même si email/slug inconnu (anti-énumération)
 * - Délai fixe 200ms minimum (anti-timing)
 * - Token brut dans l'URL, seul le hash est stocké en DB
 */
export async function POST(request: NextRequest) {
  const start = Date.now();

  const body = await request.json().catch(() => ({})) as { slug?: string; email?: string };
  const slug  = (body.slug  ?? "").trim().toLowerCase();
  const email = (body.email ?? "").trim().toLowerCase();

  // Toujours renvoyer 200 pour éviter l'énumération
  const ok = NextResponse.json({ ok: true });

  const enforce200ms = async () => {
    const elapsed = Date.now() - start;
    if (elapsed < 200) await new Promise(r => setTimeout(r, 200 - elapsed));
  };

  if (!slug || !email) { await enforce200ms(); return ok; }

  try {
    const shop = getShopBySlug(slug);
    if (!shop) { await enforce200ms(); return ok; }

    const db  = getDb(shop.id);
    const key = shopKey(shop.id);

    // Chercher l'utilisateur dont l'email déchiffré correspond
    const users = db.prepare("SELECT id, email FROM admin_users WHERE shop_id = ?")
      .all(shop.id) as { id: string; email: string }[];

    const user = users.find(u => {
      try { return decrypt(u.email, key) === email; } catch { return false; }
    });

    if (!user) { await enforce200ms(); return ok; }

    const rawToken  = await createPasswordResetToken(db, shop.id, user.id);
    const appUrl    = getAppUrl();
    const resetUrl  = `${appUrl}/reset-password?token=${rawToken}&shop=${shop.id}`;

    const resend   = new Resend(process.env.RESEND_API_KEY ?? "");
    const from     = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
    const shopName = shop.name ?? "Récurrence";

    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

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
<div class="header"><h1>${esc(shopName)}</h1></div>
<div class="body">
<p class="msg">Bonjour,<br><br>Vous avez demandé à réinitialiser le mot de passe de votre espace <strong>${esc(shopName)}</strong>.<br>Cliquez sur le bouton ci-dessous — ce lien est valable <strong>1 heure</strong>.</p>
<a href="${resetUrl}" class="btn">Réinitialiser mon mot de passe</a>
<p class="note">Si vous n'avez pas fait cette demande, ignorez cet email. Votre mot de passe n'a pas été modifié.<br><br>Lien : ${resetUrl}</p>
</div>
<div class="footer">Récurrence par Hooklab — Espace gérant ${esc(shopName)}</div>
</div></div></body></html>`;

    await resend.emails.send({
      from,
      to: email,
      subject: `Réinitialisation de votre mot de passe — ${shopName}`,
      html,
    });
  } catch (err) {
    // Ne pas exposer l'erreur — log serveur uniquement
    console.error("[forgot-password]", err);
  }

  await enforce200ms();
  return ok;
}
