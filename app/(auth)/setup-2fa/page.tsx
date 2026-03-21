import { Suspense } from "react";
import { Setup2FAForm } from "./Setup2FAForm";
import theme from "@/theme.config";

export const metadata = { title: `Configurer le 2FA — ${theme.shopName}` };

export default function Setup2FAPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-xl font-semibold" style={{ color: "var(--color-primary)" }}>
            Sécuriser votre compte
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configuration de la double authentification (obligatoire)
          </p>
        </div>
        <Suspense fallback={null}>
          <Setup2FAForm />
        </Suspense>
      </div>
    </div>
  );
}
