export const metadata = { title: "Inscription — Récurrence" };

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm text-center space-y-3">
        <p className="text-2xl">🔒</p>
        <p className="font-semibold text-gray-900">Inscription sur invitation uniquement</p>
        <p className="text-sm text-gray-500">
          Contactez votre responsable pour recevoir un lien d'accès.
        </p>
        <a href="/login" className="block text-sm underline text-gray-400 hover:text-gray-600">
          Retour à la connexion
        </a>
      </div>
    </div>
  );
}
