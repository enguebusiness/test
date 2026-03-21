import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { FlagToggle } from "./FlagToggle";

export const metadata = { title: "Feature Flags — SG59" };

export default async function FlagsPage() {
  const admin = getSupabaseAdminClient();
  const { data: flags } = await admin
    .from("feature_flags")
    .select("*")
    .is("shop_id", null)
    .order("flag_name");

  const list = flags ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Feature Flags</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Activer / désactiver des fonctionnalités globalement ou par boutique.
        </p>
      </div>

      {/* Flags globaux */}
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">Globaux (toutes les boutiques)</p>
        <div className="divide-y divide-gray-800 rounded-xl border border-gray-800 bg-gray-900">
          {list.map((flag) => (
            <div key={flag.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-mono text-sm text-white">{flag.flag_name}</p>
                {flag.description && (
                  <p className="text-xs text-gray-500">{flag.description}</p>
                )}
              </div>
              <FlagToggle flagId={flag.id} enabled={flag.enabled} />
            </div>
          ))}
          {list.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-gray-500">Aucun flag configuré</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 text-sm text-gray-500">
        <p className="font-medium text-gray-400 mb-1">Overrides par boutique</p>
        <p>Pour activer un flag uniquement pour une boutique spécifique, utilisez l'API :</p>
        <pre className="mt-2 rounded bg-gray-950 p-3 text-xs text-indigo-300 overflow-x-auto">
          {`PATCH /api/supergestion59/flags\n{ "flagName": "sms_module", "shopId": "<shop_id>", "enabled": true }`}
        </pre>
      </div>
    </div>
  );
}
