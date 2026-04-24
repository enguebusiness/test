import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guards";
import { getDb } from "@/lib/db/client";
import { getResend } from "@/lib/email/resend-internal";

export async function POST(request: NextRequest) {
  const { error: authError, ctx } = await requireAdmin();
  if (authError) return authError;
  const { shopId, userId } = ctx!;

  const db = getDb(shopId);

  // Retrieve admin email from admin_users (email is encrypted, but we need it for sending)
  // Use userId to find the admin's email — not needed here as we accept toEmail in body
  const { type, subject, message, visits, toEmail, firstName: cfn, petName: cpn, petAge: cpa } = await request.json();

  // Fallback: if toEmail not provided, we'd need to look up the admin's email
  // But since email is encrypted and we may not have it, require toEmail
  const emailTarget = (typeof toEmail === "string" && toEmail.trim()) ? toEmail.trim() : null;
  if (!emailTarget) return NextResponse.json({ error: "toEmail requis" }, { status: 400 });

  const shop = db.prepare("SELECT name FROM shops WHERE id = ? LIMIT 1").get(shopId) as { name: string | null } | undefined;
  const shopName = shop?.name ?? "Votre boutique";

  const firstName = (typeof cfn === "string" && cfn.trim()) ? cfn.trim() : "Marie";
  const petName   = (typeof cpn === "string" && cpn.trim()) ? cpn.trim() : "Luna";
  const petAge    = typeof cpa === "number" ? String(Math.max(0, Math.round(cpa))) : "3";

  const resolve = (s: string) =>
    s.replace(/\{firstName\}/g, firstName)
     .replace(/\{shopName\}/g, shopName)
     .replace(/\{visits\}/g, String(visits ?? 10))
     .replace(/\{petName\}/g, petName)
     .replace(/\{petAge\}/g, petAge)
     .replace(/\{recommendations\}/g, "Shampoing doux recommandé — disponible en boutique.");

  const resolvedSubject = resolve(subject ?? "");
  const resolvedMessage = resolve(message ?? "");

  const html = buildTestEmailHtml({ type, shopName, firstName, subject: resolvedSubject, message: resolvedMessage });

  const resend = getResend();
  const from   = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";

  try {
    await resend.emails.send({
      from,
      to: emailTarget,
      subject: `[TEST] ${resolvedSubject}`,
      html,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[automations/test] Error:", err);
    return NextResponse.json({ error: "Erreur d'envoi" }, { status: 500 });
  }
}

function buildTestEmailHtml(p: { type: string; shopName: string; firstName: string; subject: string; message: string }) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const greeting = `Bonjour ${esc(p.firstName)},`;

  let extraHtml = "";
  if (p.type === "reward_unlocked") {
    extraHtml = `<div style="margin:20px 0 0;background:#FFF9E6;border:1.5px solid #FDE68A;border-radius:14px;padding:16px 20px;text-align:center"><p style="font-size:22px;font-weight:900;color:#92610A;margin:0">🎁 Votre récompense</p><p style="font-size:12px;color:#B07A20;margin-top:4px">À présenter en boutique</p></div>`;
  } else if (p.type === "loyalty_milestone") {
    extraHtml = `<span style="display:inline-block;margin:16px 0 0;background:#E8FAF0;color:#15803D;padding:8px 16px;border-radius:50px;font-weight:700;font-size:13px">⭐ Merci pour votre fidélité !</span>`;
  } else if (p.type === "birthday") {
    extraHtml = `<div style="margin:16px 0 0;text-align:center;font-size:36px">🎂🎉</div>`;
  }

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"></head><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#F2F2F7;margin:0;padding:40px 20px">
<div style="max-width:560px;margin:0 auto">
<div style="background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
<div style="background:#5865F2;padding:28px 40px 24px">
<p style="color:rgba(255,255,255,.6);font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:0 0 6px">Programme fidélité</p>
<div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:8px;background:#fff;border-radius:50%"></div><p style="color:#fff;font-size:18px;font-weight:800;margin:0">${esc(p.shopName)}</p></div>
</div>
<div style="padding:32px 40px">
<p style="font-size:15px;color:#8E8E93;margin:0 0 16px">${greeting}</p>
<p style="font-size:20px;font-weight:800;color:#1C1C1E;margin:0 0 12px;line-height:1.3">${esc(p.subject)}</p>
<p style="font-size:15px;line-height:26px;color:#48484A;margin:0">${esc(p.message).replace(/\n/g, "<br>")}</p>
${extraHtml}
</div>
<div style="height:1px;background:#F2F2F7"></div>
<div style="padding:20px 40px 28px;font-size:11px;color:#AEAEB2;line-height:1.7">
<strong>Ceci est un email de test</strong> envoyé depuis Récurrence par Hooklab. Le contenu réel sera personnalisé pour chaque client(e).
</div>
</div>
</div></body></html>`;
}
