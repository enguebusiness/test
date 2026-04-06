import { Suspense } from "react";
import { cookies } from "next/headers";
import { WelcomeContent } from "./WelcomeContent";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bienvenue" };

export default async function WelcomePage() {
  const cookieStore = await cookies();
  // Token lu depuis le cookie HTTP — partagé entre Safari et PWA standalone sur iOS
  const cookieToken = cookieStore.get("rcc_token")?.value ?? "";
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><span className="text-sm text-gray-400">Chargement...</span></div>}>
      <WelcomeContent vapidPublicKey={vapidPublicKey} cookieToken={cookieToken} />
    </Suspense>
  );
}
