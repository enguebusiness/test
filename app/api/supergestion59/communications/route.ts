import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { getMasterKey } from "@/lib/db/keystore";
import { decrypt } from "@/lib/db/crypto";
import { renderMailyTemplate } from "@/lib/campaigns/maily-render";
import { getAppUrl } from "@/lib/utils";
import type { JSONContent } from "@tiptap/core";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}

const PII = ["email", "first_name"] as const;

function decryptField(v: unknown) {
  if (typeof v !== "string" || !v) return null;
  try { return decrypt(v, getMasterKey()); } catch { return null; }
}

export async function GET(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;
  const db = getSuperadminDb();
  const rows = db.prepare("SELECT * FROM sg_campaigns ORDER BY created_at DESC").all();
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const db = getSuperadminDb();
  const body = await request.json();
  const { name, subject, maily_json, send_immediately } = body;

  if (!name?.trim() || !subject?.trim()) {
    return NextResponse.json({ error: "name et subject requis" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const campaign = db.prepare(
    "INSERT INTO sg_campaigns (name, subject, maily_json, status, created_at) VALUES (?, ?, ?, 'draft', ?) RETURNING *"
  ).get(name.trim(), subject.trim(), maily_json ? JSON.stringify(maily_json) : null, now) as Record<string, unknown>;

  if (!send_immediately) return NextResponse.json(campaign, { status: 201 });

  // Send to all opted-in, non-unsubscribed prospects with email
  const prospects = db.prepare(
    "SELECT * FROM prospects WHERE opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL"
  ).all() as Record<string, unknown>[];

  const resend = getResend();
  const appUrl = getAppUrl();
  const fromEmail = process.env.RESEND_FROM ?? "Enguerrand — Récurrence <enguerrand@hooklab.fr>";
  let sent = 0;

  const insertSend = db.prepare(
    "INSERT INTO sg_campaign_sends (campaign_id, prospect_id, resend_id, sent_at) VALUES (?, ?, ?, ?)"
  );

  for (const p of prospects) {
    const email = decryptField(p.email);
    const firstName = decryptField(p.first_name);
    if (!email) continue;

    const vars = {
      firstName: firstName ?? "",
      shopName: "Récurrence",
      points: "",
      visitCount: "",
      reward: "",
      optinToken: "",
      unsubscribeUrl: `${appUrl}/sg-unsubscribe?email=${encodeURIComponent(email)}`,
      storeAddress: "",
      storePhone: "",
      storeHours: "",
    };

    let html: string;
    try {
      if (maily_json) {
        html = await renderMailyTemplate(maily_json as JSONContent, vars, appUrl);
      } else {
        html = `<p>Bonjour ${vars.firstName},</p><p>${subject}</p>`;
      }
      html = html.replace(/\{unsubscribeUrl\}/g, vars.unsubscribeUrl);
    } catch (e) {
      console.error("[sg/communications] render error", e);
      continue;
    }

    try {
      const result = await resend.emails.send({
        from: fromEmail,
        to: email,
        subject: subject.trim(),
        html,
      });
      const resendId = (result as any)?.data?.id ?? null;
      insertSend.run(campaign.id as string, p.id as string, resendId, now);
      sent++;
    } catch (e) {
      console.error("[sg/communications] send error for prospect", p.id, e);
    }
  }

  db.prepare("UPDATE sg_campaigns SET status = 'sent', sent_at = ?, sent_count = ? WHERE id = ?")
    .run(now, sent, campaign.id as string);

  return NextResponse.json({ ...campaign, status: "sent", sent_count: sent }, { status: 201 });
}
