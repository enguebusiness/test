import { notFound, redirect } from "next/navigation";
import { getShop } from "@/lib/db/superadmin";
import { getDb } from "@/lib/db/client";
import { requireSuperRole } from "@/lib/supergestion59-guard";
import { formatDateShort } from "@/lib/utils";
import Link from "next/link";
import { ShopDetailActions } from "./ShopDetailActions";
import { WalletDesignForm } from "./WalletDesignForm";
import { EmailConfigForm } from "./EmailConfigForm";
import { Download } from "lucide-react";

interface PageProps {
  params: Promise<{ shopId: string }>;
}

export default async function ShopDetailPage({ params }: PageProps) {
  const { response } = await requireSuperRole();
  if (response) redirect("/supergestion59/login");

  const { shopId } = await params;
  const shop = getShop(shopId);
  if (!shop) notFound();

  // Registration tokens from the shop's own SQLite DB
  let tokens: { token: string; role: string; used_at: string | null; expires_at: string | null; created_at: string }[] = [];
  try {
    const db = getDb(shopId);
    tokens = db.prepare(
      "SELECT token, role, used_at, expires_at, created_at FROM registration_tokens ORDER BY created_at DESC LIMIT 5"
    ).all() as typeof tokens;
  } catch {
    // Shop DB might not exist yet
  }

  // Last active admin token (not used and not expired)
  const pendingAdminToken = tokens.find(
    (t) => t.role === "admin" && !t.used_at && t.expires_at && new Date(t.expires_at) > new Date()
  );
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const registrationUrl = pendingAdminToken
    ? `${appUrl}/register?token=${pendingAdminToken.token}`
    : null;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/supergestion59/shops" className="text-xs text-gray-500 hover:text-gray-400">
            ← Boutiques
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-white">{shop.name}</h1>
          <p className="text-sm text-gray-500">{shop.admin_email || "Pas encore de compte"}</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/supergestion59/shops/${shopId}/export`}
            className="flex items-center gap-1.5 rounded-lg border border-gray-700 px-3 py-1.5 text-xs text-gray-400 hover:text-gray-200 hover:border-gray-600 transition-colors"
            download
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${shop.active ? "bg-green-900 text-green-400" : "bg-red-900 text-red-400"}`}>
            {shop.active ? "Active" : "Suspendue"}
          </span>
        </div>
      </div>

      {/* Lien d'inscription gérante */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-3">
        <h2 className="text-sm font-medium text-gray-300">Lien d'inscription gérante</h2>
        {registrationUrl ? (
          <ShopDetailActions registrationUrl={registrationUrl} shopId={shopId} />
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">
              {tokens.some((t) => t.role === "admin" && t.used_at)
                ? "Le compte gérante a déjà été créé via un lien d'inscription."
                : "Aucun lien actif. Générez-en un nouveau."}
            </p>
            <ShopDetailActions registrationUrl={null} shopId={shopId} />
          </div>
        )}
      </div>

      {/* Infos boutique */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-3">
        <h2 className="text-sm font-medium text-gray-300">Détails</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-gray-500">Slug</dt>
            <dd className="font-mono text-gray-300">{shop.slug}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Tarif</dt>
            <dd className="text-gray-300">{(shop.plan_price_cents / 100).toFixed(0)} €/mois</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Setup</dt>
            <dd className={shop.setup_paid ? "text-green-400" : "text-amber-400"}>
              {shop.setup_paid ? "Payé" : "En attente"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Depuis</dt>
            <dd className="text-gray-300">
              {shop.plan_start_at ? formatDateShort(shop.plan_start_at) : "—"}
            </dd>
          </div>
          {shop.notes && (
            <div className="col-span-2">
              <dt className="text-xs text-gray-500">Notes</dt>
              <dd className="text-gray-300">{shop.notes}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Design carte Wallet */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-300">Design carte Wallet</h2>
        <WalletDesignForm
          shopId={shopId}
          shopName={shop.name}
          initial={{
            bgColor: shop.wallet_bg_color ?? "#1a1a2e",
            fgColor: shop.wallet_fg_color ?? "#ffffff",
            labelColor: shop.wallet_label_color ?? "#e8c547",
            logoUrl: shop.wallet_logo_url ?? null,
            stripUrl: shop.wallet_strip_url ?? null,
            logoText: shop.wallet_logo_text ?? shop.name,
            tagline: shop.wallet_tagline ?? null,
            programName: shop.wallet_program_name ?? null,
          }}
        />
      </div>

      {/* Design emails */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-300">Design des emails</h2>
        <p className="text-xs text-gray-500">
          Fond et logo de l'en-tête des emails. L'expéditeur affichera le nom de la boutique.
          Si non configuré, utilise les couleurs/logo du Wallet.
        </p>
        <EmailConfigForm
          shopId={shopId}
          shopName={shop.name}
          initial={{
            headerBgColor: shop.email_header_bg_color ?? shop.wallet_bg_color ?? "#1a1a2e",
            headerLogoUrl: shop.email_header_logo_url ?? shop.wallet_logo_url ?? null,
          }}
        />
      </div>

      {/* Historique tokens */}
      {tokens.length > 0 && (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5 space-y-3">
          <h2 className="text-sm font-medium text-gray-300">Historique des liens</h2>
          <div className="divide-y divide-gray-800">
            {tokens.map((t) => (
              <div key={t.token} className="flex items-center justify-between py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-gray-800 px-1.5 py-0.5 text-gray-400">{t.role}</span>
                  <span className="text-gray-500">{formatDateShort(t.created_at)}</span>
                </div>
                {t.used_at ? (
                  <span className="text-green-500">Utilisé</span>
                ) : t.expires_at && new Date(t.expires_at) < new Date() ? (
                  <span className="text-gray-600">Expiré</span>
                ) : (
                  <span className="text-amber-400">En attente</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
