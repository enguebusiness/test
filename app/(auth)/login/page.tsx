import { LoginForm } from "./LoginForm";
import theme from "@/theme.config";

export const metadata = {
  title: `Connexion — ${theme.shopName}`,
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo / nom */}
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--color-primary)" }}>
            {theme.shopName}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Interface vendeuse</p>
        </div>

        <LoginForm />

        <p className="mt-6 text-center text-xs text-gray-400">
          Accès réservé au personnel autorisé
        </p>
      </div>
    </div>
  );
}
