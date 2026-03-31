import { Check } from "lucide-react";

export const dynamic = "force-dynamic";

export default function SubscriptionSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#F8F9FA" }}>
      <div className="w-full max-w-sm text-center space-y-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-full mx-auto" style={{ background: "#F0FDF4" }}>
          <Check className="h-12 w-12" style={{ color: "#22C55E" }} />
        </div>
        <div>
          <p className="text-2xl font-black" style={{ color: "#1C1C1E" }}>Abonnement activé !</p>
          <p className="mt-2 text-base" style={{ color: "#8E8E93" }}>
            Votre abonnement est confirmé. Le salon vous contactera pour planifier votre première séance.
          </p>
          <p className="mt-2 text-sm" style={{ color: "#AEAEB2" }}>
            Un email de confirmation Stripe vous a été envoyé. Vous pouvez résilier à tout moment depuis cet email.
          </p>
        </div>
      </div>
    </div>
  );
}
