"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Settings } from "lucide-react";
import { BroadcastEmail } from "../../automations/BroadcastEmail";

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
      <h1 className="text-xl font-bold" style={{ color: "#1C1C1E", letterSpacing: "-0.02em" }}>
        Messages
      </h1>

      <TabBar activeTab={activeTab} />

      {activeTab === "auto" && (
        <Link
          href="/admin/campagnes"
          className="flex items-center justify-between rounded-2xl px-5 py-4 transition-all active:scale-[0.98]"
          style={{ background: "#F8F8FF", border: "1px solid #C7CCFF" }}
        >
          <div>
            <p className="text-sm font-semibold" style={{ color: "#5865F2" }}>Scénarios automatiques</p>
            <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Anniversaire, réengagement, paliers — tout gérer depuis Campagnes</p>
          </div>
          <Settings className="h-4 w-4 shrink-0" style={{ color: "#5865F2" }} />
        </Link>
      )}

      {activeTab === "manual" && (
        <div className="space-y-6">
          {/* Broadcast rapide */}
          <div className="rounded-3xl p-5" style={{ background: "#FFFFFF", border: "1px solid #E5E5EA" }}>
            <div className="mb-4">
              <p className="text-sm font-bold" style={{ color: "#1C1C1E" }}>Message à toutes mes clientes</p>
              <p className="mt-0.5 text-xs" style={{ color: "#8E8E93" }}>
                Événement, promo, nouveauté — envoyez un message directement à toutes vos clientes.
              </p>
            </div>
            <BroadcastEmail />
          </div>

          {/* Lien campagnes avancées */}
          <Link
            href="/admin/marketing"
            className="flex items-center justify-between rounded-2xl px-5 py-4 transition-all active:scale-[0.98]"
            style={{ background: "#F8F8FF", border: "1px solid #C7CCFF" }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: "#5865F2" }}>Campagnes avancées</p>
              <p className="text-xs mt-0.5" style={{ color: "#8E8E93" }}>Segments, tags, villes, historique d'envois</p>
            </div>
            <ChevronRight className="h-4 w-4" style={{ color: "#5865F2" }} />
          </Link>
        </div>
      )}
    </div>
  );
}
