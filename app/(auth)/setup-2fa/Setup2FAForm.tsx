"use client";

export function Setup2FAForm() {
  return (
    <div className="rounded border border-blue-100 bg-blue-50 p-6 text-center space-y-2">
      <p className="font-medium text-blue-900">2FA configuré lors de l'onboarding</p>
      <p className="text-sm text-blue-700">
        Contactez votre admin pour toute modification de votre double authentification.
      </p>
    </div>
  );
}
