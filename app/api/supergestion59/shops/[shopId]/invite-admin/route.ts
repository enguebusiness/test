import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getShop } from "@/lib/db/superadmin";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getAppUrl } from "@/lib/utils";
import { randomBytes, createHash } from "crypto";
import { Resend } from "resend";

function makeId(): string    { return createHash("md5").update(randomBytes(16)).digest("hex"); }
function makeToken(): string { return randomBytes(32).toString("hex"); }

interface Params { params: Promise<{ shopId: string }> }

/**
 * POST /api/supergestion59/shops/[shopId]/invite-admin
 * Body: { email?: string }
 *
 * Génère un lien d'inscription gérant SANS supprimer les comptes existants.
 * Permet d'avoir plusieurs gérants sur une même boutique.
 * Si email fourni : envoie l'invitation par email.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { response } = await requireSuperRole(request);
  if (response) return response;

  const { shopId } = await params;
  const shop = getShop(shopId);
  if (!shop) return NextResponse.json({ error: "Boutique introuvable" }, { status: 404 });

  const body = await request.json().catch(() => ({})) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? null;

  try {
    const db = getDb(shopId);

    // Créer un token d'inscription (7 jours), sans invalider les autres
    const token     = makeToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO registration_tokens (id, shop_id, token, role, email, expires_at)
      VALUES (?, ?, ?, 'admin', ?, ?)
    `).run(makeId(), shopId, token, email, expiresAt);

    const appUrl          = getAppUrl();
    const registrationUrl = `${appUrl}/register?token=${token}`;

    // Envoyer l'invitation si email fourni
    if (email) {
      try {
        const resend   = new Resend(process.env.RESEND_API_KEY ?? "");
        const from     = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.eu";
        const shopName = shop.name ?? "Récurrence";
        const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        await resend.emails.send({
          from,
          to: email,
          subject: `Votre accès gérant ${shopName} — Créez votre compte`,
          html: `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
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
<p class="msg">Bonjour,<br><br>Vous avez été invité(e) à accéder à l'espace gérant <strong>${esc(shopName)}</strong>.<br>Cliquez ci-dessous pour créer votre compte. Ce lien est valable <strong>7 jours</strong>.</p>
<a href="${registrationUrl}" class="btn">Créer mon compte</a>
<p class="note">Lien : ${registrationUrl}</p>
</div>
<div class="footer">Récurrence par Hooklab</div>
</div></div></body></html>`,
        });
      } catch (err) {
        console.error("[invite-admin] email send failed:", err);
      }
    }

    return NextResponse.json({ registrationUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
