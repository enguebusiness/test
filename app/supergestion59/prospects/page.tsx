import { redirect } from "next/navigation";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { getMasterKey } from "@/lib/db/keystore";
import { decrypt } from "@/lib/db/crypto";
import { ProspectsList, type Prospect } from "./ProspectsList";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Prospects — SG59" };
export const dynamic = "force-dynamic";

const PII_FIELDS = ["first_name", "last_name", "email", "phone"] as const;

export default async function ProspectsPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const db = getSuperadminDb();

  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='prospects'")
    .get();

  const prospects = tableExists
    ? (db.prepare("SELECT * FROM prospects ORDER BY created_at DESC").all() as unknown as Prospect[])
    : [] as Prospect[];

  const key = getMasterKey();

  const decrypted: Prospect[] = prospects.map((row) => {
    const out = { ...row };
    for (const field of PII_FIELDS) {
      const v = row[field];
      if (typeof v === "string" && v) {
        try {
          out[field] = decrypt(v, key);
        } catch {
          out[field] = null;
        }
      }
    }
    return out;
  });

  return <ProspectsList initialProspects={decrypted} />;
}
