import { Suspense } from "react";
import { WelcomeContent } from "./WelcomeContent";

export const metadata = { title: "Bienvenue" };

export default function WelcomePage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><span className="text-sm text-gray-400">Chargement...</span></div>}>
      <WelcomeContent />
    </Suspense>
  );
}
