import { OnboardingForm } from "./OnboardingForm";

export const metadata = { title: "Nouvelle boutique — SG59" };

export default function NewShopPage() {
  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Onboarding express</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Crée la boutique, l'accès admin et envoie l'invitation en un clic.
        </p>
      </div>
      <OnboardingForm />
    </div>
  );
}
