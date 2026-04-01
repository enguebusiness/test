"use client";

import { useRouter } from "next/navigation";
import { Suspense, lazy } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

// AutomationsPage is a self-fetching client component
const AutomationsPage = lazy(() => import("../../automations/page"));

function TabBar({ activeTab }: { activeTab: "auto" | "manual" }) {
  const router = useRouter();
  return (
    <div className="flex gap-1 rounded-2xl p-1" style={{ background: "#F2F2F7" }}>
      <button
        onClick={() => router.push("/admin/boutique/messages?tab=auto")}
        className="flex-1 rounded-xl py-2 text-sm font-semibold transition-all"
        style={activeTab === "auto"
          ? { background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }
          : { color: "#8E8E93" }
        }
      >
        Automatique
      </button>
      <button
        onClick={() => router.push("/admin/boutique/messages?tab=manual")}
        className="flex-1 rounded-xl py-2 text-sm font-semibold transition-all"
        style={activeTab === "manual"
          ? { background: "#FFFFFF", color: "#1C1C1E", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }
          : { color: "#8E8E93" }
        }
      >
        Manuel
      </button>
    </div>
  );
}

export function MessagesClient({ shopId, activeTab }: { shopId: string; activeTab: "auto" | "manual" }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
          Messages
        </h1>
        <p className="mt-0.5 text-sm" style={{ color: "#8E8E93" }}>
          Messages automatiques et campagnes manuelles
        </p>
      </div>

      <TabBar activeTab={activeTab} />

      {activeTab === "auto" && (
        <Suspense fallback={
          <div className="py-12 text-center text-sm" style={{ color: "#8E8E93" }}>Chargement…</div>
        }>
          <AutomationsPage />
        </Suspense>
      )}

      {activeTab === "manual" && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: "#8E8E93" }}>
            Créez et envoyez des campagnes email personnalisées à vos clientes.
          </p>
          <Link
            href="/admin/marketing"
            className="flex items-center justify-between rounded-2xl px-5 py-4 transition-all hover:shadow-sm"
            style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: "#1C1C1E" }}>Créer une campagne</p>
              <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Segments, personnalisation et envoi</p>
            </div>
            <ExternalLink className="h-4 w-4" style={{ color: "#C7C7CC" }} />
          </Link>
        </div>
      )}
    </div>
  );
}
