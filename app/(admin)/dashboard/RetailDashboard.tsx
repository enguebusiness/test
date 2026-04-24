"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, ShoppingCart } from "lucide-react";

interface Props {
  cockpit: ReactNode;
  sellerBoard: ReactNode;
}

const TABS = [
  { id: "overview", label: "Vue d'ensemble", icon: BarChart3 },
  { id: "checkout", label: "Encaissement", icon: ShoppingCart },
] as const;

type Tab = (typeof TABS)[number]["id"];

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

export function RetailDashboard({ cockpit, sellerBoard }: Props) {
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <div>
      {/* Tab bar */}
      <div className="flex gap-1 mb-6 rounded-xl p-1" style={{ background: "#F2F2F7" }}>
        {TABS.map(t => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all"
              style={active
                ? { background: "#FFFFFF", color: T.text, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }
                : { color: T.textTer }
              }
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {tab === "overview" && cockpit}
      {tab === "checkout" && sellerBoard}
    </div>
  );
}
