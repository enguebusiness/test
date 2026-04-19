import { redirect } from "next/navigation";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { listShops } from "@/lib/db/superadmin";
import { CalendarClock } from "lucide-react";
import { PlanningImportForm } from "./PlanningImportForm";

export const metadata = { title: "Planning import — SG59" };

export default async function PlanningImportPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const shops = listShops()
    .filter(s => s.active)
    .map(s => ({ id: s.id, name: s.name ?? s.slug, slug: s.slug }));

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-900">
          <CalendarClock className="h-5 w-5 text-indigo-300" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Import planning campagnes</h1>
          <p className="text-sm text-gray-500">
            Pré-remplit l&apos;agenda d&apos;une boutique avec le calendrier annuel standard.
            Les alertes J-30 et J-10 partent automatiquement par cron.
          </p>
        </div>
      </div>

      {shops.length === 0 ? (
        <p className="text-sm text-gray-500">Aucune boutique active.</p>
      ) : (
        <PlanningImportForm shops={shops} />
      )}
    </div>
  );
}
