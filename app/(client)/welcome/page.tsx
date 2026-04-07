import { Suspense } from "react";
import { cookies } from "next/headers";
import { WelcomeContent } from "./WelcomeContent";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bienvenue" };

const COOKIE_MAX_AGE = 10 * 365 * 24 * 60 * 60; // 10 ans

export default async function WelcomePage() {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("rcc_token")?.value ?? "";
  const vapidPublicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  // Refresh rolling : re-poser le cookie à chaque visite pour repartir à 10 ans
  if (cookieToken) {
    cookieStore.set("rcc_token", cookieToken, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
      secure: process.env.NODE_ENV === "production",
    });
  }

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><span className="text-sm text-gray-400">Chargement...</span></div>}>
      <WelcomeContent vapidPublicKey={vapidPublicKey} cookieToken={cookieToken} />
    </Suspense>
  );
}
