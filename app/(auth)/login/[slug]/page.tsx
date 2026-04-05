import { notFound } from "next/navigation";
import { getShopBySlug } from "@/lib/db/superadmin";
import { LoginForm } from "../LoginForm";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const shop = getShopBySlug(slug);
  return { title: shop ? `${shop.name} — Connexion` : "Connexion" };
}

export default async function LoginSlugPage({ params }: Props) {
  const { slug } = await params;
  const shop = getShopBySlug(slug);
  if (!shop || !shop.active) notFound();

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--color-primary)" }}>
            {shop.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Espace gérante</p>
        </div>

        <LoginForm initialSlug={slug} />

        <p className="mt-6 text-center text-xs text-gray-400">
          Accès réservé au personnel autorisé
        </p>
      </div>
    </div>
  );
}
