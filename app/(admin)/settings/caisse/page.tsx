import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { verifySession } from "@/lib/db/auth";
import { getDb } from "@/lib/db/client";
import { PosConnectionCard } from "../PosConnectionCard";
import { ProductMappingRules } from "../ProductMappingRules";
import { PosTestSimulator } from "../PosTestSimulator";
import { PageWrapper } from "@/components/ui/PageWrapper";

export const metadata: Metadata = { title: "Caisse enregistreuse" };
export const dynamic = "force-dynamic";

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2", accentLight: "#EEF0FF" };

function SubSection({ number, title, description, children }: {
  number: string; title: string; description: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          style={{ background: T.accentLight, color: T.accent }}>
          {number}
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: T.text }}>{title}</p>
          <p className="text-xs mt-0.5" style={{ color: T.textTer }}>{description}</p>
        </div>
      </div>
      <div className="pl-10">{children}</div>
    </div>
  );
}

export default async function CaissePage() {
  const jar = await cookies();
  const token = jar.get("admin_session")?.value;
  if (!token) redirect("/login");
  const session = verifySession(token);
  if (!session) redirect("/login");
  const { shopId } = session;
  const db = getDb(shopId);

  const shopRow = db.prepare("SELECT shop_type, visit_tags FROM shops WHERE id = ?").get(shopId) as any;
  if (shopRow?.shop_type === "grooming") redirect("/admin/settings");

  const visitTags: string[] = shopRow?.visit_tags
    ? JSON.parse(shopRow.visit_tags)
    : ["Robe", "Haut", "Bas", "Accessoire", "Chaussures", "Lingerie"];

  const posConnection = db.prepare(
    "SELECT provider, active, merchant_id, last_synced_at FROM pos_connections WHERE shop_id = ? AND active = 1 LIMIT 1"
  ).get(shopId) as any ?? null;

  return (
    <PageWrapper className="max-w-xl space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/admin/settings" className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[#F2F2F7]" style={{ color: "#8E8E93" }}>
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: T.text, letterSpacing: "-0.02em" }}>Caisse enregistreuse</h1>
          <p className="text-xs mt-0.5" style={{ color: T.textTer }}>Connexion, mapping et tests</p>
        </div>
      </div>

      <SubSection number="1" title="Connexion caisse" description="Connectez votre caisse pour importer automatiquement les ventes.">
        <PosConnectionCard connection={posConnection} />
      </SubSection>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SubSection number="2" title="Mapping produits → catégories" description="Configurez comment les articles de votre caisse sont classés dans vos catégories.">
        <ProductMappingRules visitTags={visitTags} />
      </SubSection>

      <div style={{ borderTop: "1px solid #E5E5EA" }} />

      <SubSection number="3" title="Tester un encaissement" description="Simulez un passage caisse pour vérifier mapping et mise à jour de la fiche client.">
        <PosTestSimulator />
      </SubSection>
    </PageWrapper>
  );
}
