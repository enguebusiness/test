import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { RegisterForm } from "./RegisterForm";

export const metadata = { title: "Créer mon compte — Récurrence" };

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function RegisterPage({ searchParams }: PageProps) {
  const { token } = await searchParams;

  if (!token) {
    return <RegisterError message="Lien invalide. Demandez un nouveau lien à votre administrateur." />;
  }

  // Valider le token directement en DB (pas de self-fetch)
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("registration_tokens")
    .select("role, email, expires_at, used_at, shop_id, shops(name)")
    .eq("token", token)
    .single();

  if (error || !data) {
    return <RegisterError message="Lien invalide ou introuvable." />;
  }
  if (data.used_at) {
    return <RegisterError message="Ce lien a déjà été utilisé." />;
  }
  if (new Date(data.expires_at) < new Date()) {
    return <RegisterError message="Ce lien a expiré. Demandez un nouveau lien." />;
  }

  const shopName = (data.shops as { name: string } | null)?.name ?? "";
  const role = data.role as "admin" | "seller";

  return (
    <div className="flex min-h-screen items-center justify-center px-4 bg-gray-50">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-recurrence.png" alt="Récurrence" style={{ height: 28, width: "auto", margin: "0 auto 16px" }} />
          <h1 className="text-xl font-semibold text-gray-900">
            Bienvenue
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Créez votre accès à la plateforme
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <RegisterForm
            token={token}
            shopName={shopName}
            role={role}
            presetEmail={data.email}
          />
        </div>
      </div>
    </div>
  );
}

function RegisterError({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm text-center space-y-3">
        <p className="text-2xl">🔗</p>
        <p className="font-semibold text-gray-900">Lien invalide</p>
        <p className="text-sm text-gray-500">{message}</p>
        <a href="/login" className="block text-sm underline text-gray-400 hover:text-gray-600">
          Retour à la connexion
        </a>
      </div>
    </div>
  );
}
