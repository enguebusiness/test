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

  // Valider le token côté serveur
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const res = await fetch(`${appUrl}/api/register?token=${token}`, { cache: "no-store" });

  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: "Lien invalide ou expiré" }));
    return <RegisterError message={error} />;
  }

  const { shopName, role, email } = await res.json();

  return (
    <div className="flex min-h-screen items-center justify-center px-4 bg-gray-50">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400 mb-1">
            Récurrence
          </p>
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
            presetEmail={email}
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
