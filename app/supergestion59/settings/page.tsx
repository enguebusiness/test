import { redirect } from "next/navigation";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { getPlatformConfig } from "@/lib/db/superadmin";
import { PlatformLogoForm } from "./PlatformLogoForm";
import { ReferralProfileForm } from "./ReferralProfileForm";

export const metadata = { title: "Paramètres plateforme — SG59" };

export default async function PlatformSettingsPage() {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const logoUrl    = getPlatformConfig("recurrence_logo_url");
  const photoUrl   = getPlatformConfig("referral_photo_url");
  const refName    = getPlatformConfig("referral_name");
  const refPitch   = getPlatformConfig("referral_pitch");
  const refWa      = getPlatformConfig("referral_whatsapp");
  const refPhone   = getPlatformConfig("referral_phone");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Paramètres plateforme</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Configuration globale visible sur toutes les boutiques.
        </p>
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-300">Logo Récurrence</h2>
        <p className="text-xs text-gray-500">
          Ce logo apparaît en pied de page de tous les emails envoyés par les boutiques.
        </p>
        <PlatformLogoForm initial={logoUrl} />
      </div>

      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-gray-300">Page de parrainage boutique</h2>
          <p className="text-xs text-gray-500 mt-1">
            Quand une boutique partage <span className="font-mono text-indigo-400">/rejoindre?ref=son-slug</span>, cette page s'affiche avec ton profil.
          </p>
        </div>
        <ReferralProfileForm initial={{ photo_url: photoUrl, name: refName, pitch: refPitch, whatsapp: refWa, phone: refPhone }} />
      </div>
    </div>
  );
}
