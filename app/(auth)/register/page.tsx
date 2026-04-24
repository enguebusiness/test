import { Suspense } from "react";
import { RegisterForm } from "./RegisterForm";

export const metadata = { title: "Inscription — Récurrence" };

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Suspense fallback={<p className="text-sm text-gray-400">Chargement…</p>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
