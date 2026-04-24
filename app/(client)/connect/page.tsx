import { Suspense } from "react";
import { ConnectContent } from "./ConnectContent";

export const metadata = { title: "Connexion" };

export default function ConnectPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700" />
      </div>
    }>
      <ConnectContent />
    </Suspense>
  );
}
