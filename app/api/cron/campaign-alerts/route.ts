import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getDb, allShopIds } from "@/lib/db/client";
import { getResend } from "@/lib/email/resend-internal";

function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

interface CalendarEntry {
  id: string;
  planned_date: string;
  title: string;
  status: string;
  notes: string | null;
}

function buildEmailHtml(shopName: string, entries: CalendarEntry[], alertType: "reminder" | "urgent") {
  const emoji   = alertType === "reminder" ? "📅" : "⚡";
  const heading = alertType === "reminder"
    ? `${emoji} J-30 — À préparer · ${shopName}`
    : `${emoji} J-10 — Campagnes à envoyer · ${shopName}`;
  const intro = alertType === "reminder"
    ? "Ces campagnes arrivent dans environ 30 jours. C'est le bon moment pour préparer les contenus email."
    : "Ces campagnes arrivent dans moins de 10 jours et n'ont pas encore de contenu lié. Action requise.";

  const rows = entries.map(e => {
    const d = new Date(e.planned_date + "T12:00:00").toLocaleDateString("fr-FR", {
      weekday: "long", day: "numeric", month: "long",
    });
    return `<tr>
      <td style="padding:8px 12px;border-bottom:1px solid #F2F2F7;font-weight:600;color:#1C1C1E">${e.title}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #F2F2F7;color:#5865F2;white-space:nowrap">${d}</td>
    </tr>`;
  }).join("");

  const headerBg = alertType === "reminder" ? "#5865F2" : "#FF9500";

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<style>body{font-family:Arial,sans-serif;background:#F8F9FA;margin:0;padding:32px 20px;color:#1C1C1E}
.card{background:#fff;border-radius:16px;overflow:hidden;max-width:560px;margin:0 auto;box-shadow:0 2px 8px rgba(0,0,0,.06)}
.header{background:${headerBg};padding:20px 28px}
.header h2{margin:0;font-size:17px;font-weight:800;color:#fff}
.body{padding:20px 28px}
p{margin:0 0 16px;color:#8E8E93;font-size:13px;line-height:1.6}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;padding:8px 12px;background:#F8F9FA;color:#8E8E93;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
</style></head><body><div class="card">
<div class="header"><h2>${heading}</h2></div>
<div class="body">
<p>${intro}</p>
<table><thead><tr><th>Campagne</th><th>Date prévue</th></tr></thead><tbody>${rows}</tbody></table>
</div></div></body></html>`;
}

/**
 * GET /api/cron/campaign-alerts
 * Quotidien à 9h05 — deux niveaux d'alerte pour l'opérateur :
 *   J-30 : rappel de préparation (reminder_sent_at IS NULL)
 *   J-10 : alerte urgente (alert_sent_at IS NULL)
 */
export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resend  = getResend();
  const from    = process.env.RESEND_FROM_EMAIL ?? "noreply@hooklab.fr";
  const toEmail = process.env.HOOKLAB_ADMIN_EMAIL ?? "contact@hooklab.fr";
  const shopIds = allShopIds();

  const today     = new Date().toISOString().slice(0, 10);
  const in10days  = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  const in30days  = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const in23days  = new Date(Date.now() + 23 * 86_400_000).toISOString().slice(0, 10);

  let emailsSent = 0;
  const errors: string[] = [];

  for (const shopId of shopIds) {
    try {
      const db = getDb(shopId);

      const shop = db.prepare("SELECT name FROM shops WHERE id = ? LIMIT 1").get(shopId) as
        { name: string | null } | undefined;
      const shopName = shop?.name ?? shopId;

      // ── J-30 : rappel de préparation ────────────────────────────────────────
      const toRemind = db.prepare(`
        SELECT id, planned_date, title, status, notes
        FROM campaign_calendar
        WHERE shop_id = ?
          AND planned_date >= ?
          AND planned_date <= ?
          AND campaign_id IS NULL
          AND status != 'sent'
          AND reminder_sent_at IS NULL
        ORDER BY planned_date ASC
      `).all(shopId, in23days, in30days) as CalendarEntry[];

      if (toRemind.length > 0) {
        await resend.emails.send({
          from,
          to: toEmail,
          subject: `[Planning] J-30 — À préparer · ${shopName}`,
          html: buildEmailHtml(shopName, toRemind, "reminder"),
        });
        const ph = toRemind.map(() => "?").join(",");
        db.prepare(
          `UPDATE campaign_calendar SET reminder_sent_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id IN (${ph})`
        ).run(...toRemind.map(e => e.id));
        emailsSent++;
      }

      // ── J-10 : alerte urgente ────────────────────────────────────────────────
      const toAlert = db.prepare(`
        SELECT id, planned_date, title, status, notes
        FROM campaign_calendar
        WHERE shop_id = ?
          AND planned_date >= ?
          AND planned_date <= ?
          AND campaign_id IS NULL
          AND status != 'sent'
          AND alert_sent_at IS NULL
        ORDER BY planned_date ASC
      `).all(shopId, today, in10days) as CalendarEntry[];

      if (toAlert.length > 0) {
        await resend.emails.send({
          from,
          to: toEmail,
          subject: `[Planning] J-10 — Action requise · ${shopName}`,
          html: buildEmailHtml(shopName, toAlert, "urgent"),
        });
        const ph = toAlert.map(() => "?").join(",");
        db.prepare(
          `UPDATE campaign_calendar SET alert_sent_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id IN (${ph})`
        ).run(...toAlert.map(e => e.id));
        emailsSent++;
      }
    } catch (err) {
      const msg = `shop ${shopId}: ${err}`;
      console.error("[cron/campaign-alerts]", msg);
      errors.push(msg);
    }
  }

  return NextResponse.json({
    emailsSent,
    errors: errors.length ? errors : undefined,
  });
}
