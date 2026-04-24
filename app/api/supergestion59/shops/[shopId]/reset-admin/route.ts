import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { randomBytes, createHash } from "crypto";
import { getAppUrl } from "@/lib/utils";
import { Resend } from "resend";

function makeId():    string { return createHash("md5").update(randomBytes(16)).digest("hex"); }
function makeToken(): string { return randomBytes(32).toString("hex"); }

interface Params { params: Promise<{ shopId: string }> }

/**
 * POST /api/supergestion59/shops/[shopId]/reset-admin
 * Corps : { totpCode: string, newEmail?: string }
 *
 * Supprime le(s) compte(s) gérant existants, révoque leurs sessions,
 * génère un nouveau lien d'inscription (7 jours).
 * Si newEmail est fourni, envoie l'invitation par email.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await params;

  const shop = getShop(shopId);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { newEmail?: string };
  const newEmail = body.newEmail?.trim().toLowerCase() ?? null;

  try {
    const db = getDb(shopId);

    // 1. Révoquer toutes les sessions actives des admins de ce shop
    db.prepare(`
      UPDATE sessions
      SET revoked_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE shop_id = ? AND revoked_at IS NULL
    `).run(shopId);

    // 2. Supprimer les comptes admin existants
    db.prepare("DELETE FROM admin_users WHERE shop_id = ?").run(shopId);

    // 3. Invalider les anciens tokens d'inscription non utilisés
    db.prepare(`
      UPDATE registration_tokens
      SET used_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE shop_id = ? AND role = 'admin' AND used_at IS NULL
    `).run(shopId);

    // 4. Créer un nouveau token d'inscription (7 jours)
    const token     = makeToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO registration_tokens (id, shop_id, token, role, email, expires_at)
      VALUES (?, ?, ?, 'admin', ?, ?)
    `).run(makeId(), shopId, token, newEmail, expiresAt);

    const appUrl          = getAppUrl();
    const registrationUrl = `${appUrl}/register?token=${token}`;

    // 5. Envoyer l'invitation si un email est fourni
    if (newEmail) {
      try {
        const resend    = new Resend(process.env.RESEND_API_KEY ?? "");
        const from      = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
        const shopName  = shop.name ?? "Récurrence";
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
<p class="msg">Bonjour,<br><br>Un accès gérant a été créé pour l'espace <strong>${esc(shopName)}</strong>.<br>Cliquez ci-dessous pour définir votre mot de passe. Ce lien est valable <strong>7 jours</strong>.</p>
<a href="${registrationUrl}" class="btn">Créer mon accès</a>
<p class="note">Lien : ${registrationUrl}</p>
</div>
<div class="footer">Récurrence par Hooklab</div>
</div></div></body></html>`;

        await resend.emails.send({
          from,
          to: newEmail,
          subject: `Votre accès gérant ${shopName} — Créez votre mot de passe`,
          html,
        });
      } catch (err) {
        console.error("[reset-admin] email send failed:", err);
        // Non bloquant — l'URL est quand même retournée
      }
    }

    return NextResponse.json({ registrationUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
