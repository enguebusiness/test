import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getAppUrl } from "@/lib/utils";
import { SCHEDULE, shouldRun } from "./schedule";

function timingSafeCompare(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a); const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch { return false; }
}

/**
 * GET /api/cron/runner
 *
 * Point d'entrée unique pour tous les cron jobs.
 * Appelé chaque minute par UNE seule entrée crontab :
 *
 *   * * * * * curl -sf -H "x-cron-secret: $CRON_SECRET" https://votre-domaine/api/cron/runner
 *
 * Pour ajouter / modifier un job, éditer schedule.ts — inutile de toucher le crontab.
 */
export async function GET(request: import("next/server").NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const incoming   = request.headers.get("x-cron-secret") ?? "";
  if (!cronSecret || !timingSafeCompare(cronSecret, incoming)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appUrl = getAppUrl();
  const now    = new Date();

  const due    = SCHEDULE.filter(job => shouldRun(job, now));
  const skipped = SCHEDULE.length - due.length;

  if (!due.length) {
    return NextResponse.json({
      time:    now.toISOString(),
      ran:     [],
      skipped,
    });
  }

  const results = await Promise.allSettled(
    due.map(async (job) => {
      const url = `${appUrl}/api/cron/${job.path}`;
      const res = await fetch(url, {
        headers: { "x-cron-secret": cronSecret },
        // 55s timeout — laisser une marge avant la prochaine minute
        signal: AbortSignal.timeout(55_000),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "(no body)");
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      }
      const body = await res.json().catch(() => null);
      return { job: job.name, status: "ok", body };
    })
  );

  const ran = results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { job: due[i].name, status: "error", error: (r.reason as Error).message }
  );

  const hasError = ran.some(r => r.status === "error");
  if (hasError) {
    console.error("[cron/runner]", JSON.stringify(ran.filter(r => r.status === "error")));
  }

  return NextResponse.json({
    time:    now.toISOString(),
    ran,
    skipped,
  });
}
