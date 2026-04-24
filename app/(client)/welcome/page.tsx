import { Suspense } from "react";
import { cookies } from "next/headers";
import { WelcomeContent } from "./WelcomeContent";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bienvenue" };

export default async function WelcomePage() {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("rcc_token")?.value ?? "";

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><span className="text-sm text-gray-400">Chargement...</span></div>}>
      <WelcomeContent cookieToken={cookieToken} />
    </Suspense>
  );
}
