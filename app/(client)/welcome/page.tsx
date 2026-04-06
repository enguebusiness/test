import { Suspense } from "react";
import { WelcomeContent } from "./WelcomeContent";

export const metadata = { title: "Bienvenue" };

export default function WelcomePage() {
  // Lire la clé VAPID côté serveur (runtime, pas inlinée par Nixpacks)
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><span className="text-sm text-gray-400">Chargement...</span></div>}>
      <WelcomeContent vapidPublicKey={vapidPublicKey} />
    </Suspense>
  );
}
