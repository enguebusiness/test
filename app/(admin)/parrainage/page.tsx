import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { getSuperadminDb } from "@/lib/db/superadmin";
import { ReferralSharePanel } from "./ReferralSharePanel";

export const metadata = { title: "Recommander Récurrence" };

export default async function ParrainagePage() {
  const { error, ctx } = await requireAdmin();
  if (error) redirect("/login");
  const { shopId } = ctx!;

  let slug: string | null = null;
  let shopName: string | null = null;
  try {
    const row = getSuperadminDb()
      .prepare("SELECT slug, name FROM shops_registry WHERE id = ? LIMIT 1")
      .get(shopId) as { slug: string; name: string } | undefined;
    slug = row?.slug ?? null;
    shopName = row?.name ?? null;
  } catch { /* superadmin DB non dispo */ }

  return (
    <div className="max-w-lg space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "#1C1C1E" }}>Recommander Récurrence</h1>
        <p className="mt-1 text-sm" style={{ color: "#8E8E93" }}>
          Partagez votre lien à une commerçante de votre réseau.
        </p>
      </div>

      {/* La promesse */}
      <div className="rounded-2xl p-6 space-y-4" style={{ background: "linear-gradient(135deg, #FFF0F6, #FFF5F9)", border: "1.5px solid #FFBDD8" }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">🎁</span>
          <div>
            <p className="text-lg font-bold" style={{ color: "#1C1C1E" }}>1 mois offert pour vous</p>
            <p className="text-sm" style={{ color: "#DB2777" }}>dès qu'une boutique signe grâce à vous</p>
          </div>
        </div>
        <div className="space-y-2.5">
          {[
            { step: "1", text: "Vous partagez votre lien à une commerçante" },
            { step: "2", text: "Elle découvre le service et prend contact" },
            { step: "3", text: "Elle signe — vous gagnez 1 mois d'abonnement offert" },
          ].map(({ step, text }) => (
            <div key={step} className="flex items-start gap-3">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{ background: "#BE185D", color: "#FFFFFF", marginTop: 1 }}
              >
                {step}
              </span>
              <p className="text-sm" style={{ color: "#1C1C1E" }}>{text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Pourquoi ça marche */}
      <div className="rounded-2xl p-5 space-y-3" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#AEAEB2" }}>Pourquoi en parler autour de vous</p>
        {[
          { icon: "💌", text: "Vos emails sont gérés pour vous — une boutique voisine qui galère avec ça vous comprendra" },
          { icon: "📅", text: "Un planning annuel prêt — zéro stress sur « quoi envoyer ce mois-ci »" },
          { icon: "💛", text: "Les clientes reviennent plus souvent, et ça se voit rapidement" },
        ].map(({ icon, text }) => (
          <div key={text} className="flex items-start gap-3">
            <span className="text-base leading-none mt-0.5">{icon}</span>
            <p className="text-sm leading-relaxed" style={{ color: "#48484A" }}>{text}</p>
          </div>
        ))}
      </div>

      {/* Lien de partage */}
      {slug ? (
        <ReferralSharePanel slug={slug} shopName={shopName ?? ""} />
      ) : (
        <div className="rounded-2xl p-5 text-center" style={{ background: "#F9F9FB", border: "1px solid #E5E5EA" }}>
          <p className="text-sm" style={{ color: "#AEAEB2" }}>Lien de parrainage non disponible — contactez le support.</p>
        </div>
      )}
    </div>
  );
}
