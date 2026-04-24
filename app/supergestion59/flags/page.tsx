import { listShops } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { redirect } from "next/navigation";
import { FlagToggle } from "./FlagToggle";

export const metadata = { title: "Feature Flags — SG59" };

interface FlagRow {
  id: string;
  shop_id: string;
  flag_name: string;
  enabled: number;
  description: string | null;
}

interface ShopWithFlags {
  shopId: string;
  shopName: string;
  flags: FlagRow[];
}

function getAllFlags(): ShopWithFlags[] {
  const shops = listShops();
  const result: ShopWithFlags[] = [];

  for (const shop of shops) {
    try {
      const db = getDb(shop.id);
      const flags = db.prepare(
        "SELECT * FROM feature_flags WHERE shop_id = ? ORDER BY flag_name"
      ).all(shop.id) as FlagRow[];
      if (flags.length > 0) {
        result.push({ shopId: shop.id, shopName: shop.name, flags });
      }
    } catch {
      // Shop DB might not exist yet
    }
  }

  return result;
}

export default async function FlagsPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const shopFlags = getAllFlags();

  // Flatten all flags for display, deduplicated by flag_name (global view)
  const flagsByName: Map<string, { id: string; shopId: string; shopName: string; enabled: number; description: string | null }[]> = new Map();
  for (const { shopId, shopName, flags } of shopFlags) {
    for (const flag of flags) {
      if (!flagsByName.has(flag.flag_name)) flagsByName.set(flag.flag_name, []);
      flagsByName.get(flag.flag_name)!.push({ id: flag.id, shopId, shopName, enabled: flag.enabled, description: flag.description });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Feature Flags</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Activer / désactiver des fonctionnalités par boutique.
        </p>
      </div>

      {shopFlags.length === 0 ? (
        <div className="rounded-xl border border-gray-800 bg-gray-900 px-4 py-6 text-center text-sm text-gray-500">
          Aucun flag configuré
        </div>
      ) : (
        shopFlags.map(({ shopId, shopName, flags }) => (
          <div key={shopId}>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-gray-500">
              {shopName}
            </p>
            <div className="divide-y divide-gray-800 rounded-xl border border-gray-800 bg-gray-900">
              {flags.map((flag) => (
                <div key={flag.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="font-mono text-sm text-white">{flag.flag_name}</p>
                    {flag.description && (
                      <p className="text-xs text-gray-500">{flag.description}</p>
                    )}
                  </div>
                  <FlagToggle flagId={flag.id} shopId={shopId} enabled={!!flag.enabled} />
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 text-sm text-gray-500">
        <p className="font-medium text-gray-400 mb-1">Overrides par boutique</p>
        <p>Pour activer un flag pour une boutique spécifique, utilisez l'API :</p>
        <pre className="mt-2 rounded bg-gray-950 p-3 text-xs text-indigo-300 overflow-x-auto">
          {`PATCH /api/supergestion59/flags\n{ "flagName": "sms_module", "shopId": "<shop_id>", "enabled": true }`}
        </pre>
      </div>
    </div>
  );
}
