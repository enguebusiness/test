import { Suspense } from "react";
import { UnsubscribeContent } from "./UnsubscribeContent";

export const metadata = { title: "Désinscription" };

export default function UnsubscribePage() {
  return (
    <Suspense fallback={null}>
      <UnsubscribeContent />
    </Suspense>
  );
}
