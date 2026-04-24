import { NextRequest, NextResponse } from "next/server";
import { guardSuperRoute } from "@/lib/supergestion59-guard";
import { getAppUrl } from "@/lib/utils";

const ALLOWED = ["customer-birthday", "reengagement", "offer-expiring", "appointment-reminders"];

/**
 * POST /api/supergestion59/trigger-cron
 * Déclenche un cron manuellement (superadmin uniquement).
 * Body: { job: "customer-birthday" }
 */
export async function POST(request: NextRequest) {
  const { error } = await guardSuperRoute(request);
  if (error) return error;

  const { job } = await request.json() as { job?: string };
  if (!job || !ALLOWED.includes(job)) {
    return NextResponse.json({ error: `Job inconnu. Autorisés : ${ALLOWED.join(", ")}` }, { status: 400 });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return NextResponse.json({ error: "CRON_SECRET non configuré" }, { status: 500 });

  const appUrl = getAppUrl().replace(/\/$/, "");
  const res = await fetch(`${appUrl}/api/cron/${job}`, {
    headers: { "x-cron-secret": cronSecret },
  });

  const body = await res.json().catch(() => ({}));
  return NextResponse.json({ ok: res.ok, status: res.status, result: body });
}
