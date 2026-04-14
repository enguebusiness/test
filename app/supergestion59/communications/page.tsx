import { redirect } from "next/navigation";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { CommunicationsClient, type Campaign } from "./CommunicationsClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Communications — SG59" };
export const dynamic = "force-dynamic";

export default async function CommunicationsPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const db = getSuperadminDb();

  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sg_campaigns'")
    .get();

  const campaigns = tableExists
    ? (db.prepare("SELECT * FROM sg_campaigns ORDER BY created_at DESC").all() as unknown as Campaign[])
    : [];

  // Count opted-in prospects with email, not unsubscribed
  const prospectsCount = (() => {
    const prospectsTableExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='prospects'")
      .get();
    if (!prospectsTableExists) return 0;
    const row = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM prospects WHERE opted_in = 1 AND unsubscribed_at IS NULL AND email IS NOT NULL"
      )
      .get() as { cnt: number } | undefined;
    return row?.cnt ?? 0;
  })();

  return (
    <CommunicationsClient
      initialCampaigns={campaigns}
      eligibleCount={prospectsCount}
    />
  );
}
