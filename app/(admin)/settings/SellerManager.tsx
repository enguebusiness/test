"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, UserX } from "lucide-react";
import type { Seller } from "@/types/database";

interface SellerManagerProps {
  shopId: string;
  sellers: Seller[];
}

export function SellerManager({ shopId, sellers: initial }: SellerManagerProps) {
  const [sellers, setSellers] = useState(initial);
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleAdd = () => {
    const name = newName.trim();
    if (!name) return;
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/sellers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId, name, location: newLocation.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setSellers((prev) => [...prev, data.seller].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      setNewLocation("");
      router.refresh();
    });
  };

  const handleToggle = (seller: Seller) => {
    startTransition(async () => {
      await fetch(`/api/sellers/${seller.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !seller.active }),
      });
      setSellers((prev) =>
        prev.map((s) => (s.id === seller.id ? { ...s, active: !s.active } : s))
      );
    });
  };

  const handleDelete = (seller: Seller) => {
    startTransition(async () => {
      await fetch(`/api/sellers/${seller.id}`, { method: "DELETE" });
      setSellers((prev) => prev.filter((s) => s.id !== seller.id));
    });
  };

  const inputStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "0.5px solid rgba(229,229,229,0.13)",
    color: "rgba(229,229,229,0.8)",
  };

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Liste */}
      {sellers.length > 0 ? (
        <div>
          {sellers.map((seller, idx) => (
            <div
              key={seller.id}
              className="flex items-center justify-between px-4 py-3"
              style={idx > 0 ? { borderTop: "0.5px solid rgba(229,229,229,0.07)" } : undefined}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  style={{
                    background: seller.active ? "rgba(229,229,229,0.1)" : "rgba(229,229,229,0.04)",
                    color: seller.active ? "rgba(229,229,229,0.6)" : "rgba(229,229,229,0.2)",
                  }}
                >
                  {seller.name[0].toUpperCase()}
                </div>
                <div>
                  <span
                    className="text-sm font-medium"
                    style={{
                      color: seller.active ? "rgba(229,229,229,0.75)" : "rgba(229,229,229,0.3)",
                      textDecoration: seller.active ? "none" : "line-through",
                    }}
                  >
                    {seller.name}
                  </span>
                  {seller.location && (
                    <span
                      className="ml-2 rounded px-1.5 py-0.5 text-[10px]"
                      style={{
                        background: "rgba(229,229,229,0.05)",
                        color: "rgba(229,229,229,0.3)",
                        border: "0.5px solid rgba(229,229,229,0.1)",
                      }}
                    >
                      {seller.location}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggle(seller)}
                  className="rounded p-1.5 text-white/25 hover:text-white/60 transition-colors"
                  title={seller.active ? "Désactiver" : "Réactiver"}
                >
                  {seller.active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleDelete(seller)}
                  className="rounded p-1.5 text-white/25 hover:text-red-400/70 transition-colors"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-8 text-center text-sm text-white/25">
          Aucune vendeuse configurée
        </div>
      )}

      {/* Ajout */}
      <div
        className="px-4 py-3 space-y-2"
        style={{ borderTop: "0.5px solid rgba(229,229,229,0.07)" }}
      >
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Prénom de la vendeuse"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            className="flex-1 rounded-lg px-3 py-2 text-sm outline-none placeholder:text-white/20"
            style={inputStyle}
          />
          <input
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="Point de vente (optionnel)"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            className="flex-1 rounded-lg px-3 py-2 text-sm outline-none placeholder:text-white/20"
            style={inputStyle}
          />
          <button
            onClick={handleAdd}
            disabled={isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50"
            style={{
              background: "rgba(229,229,229,0.07)",
              border: "0.5px solid rgba(229,229,229,0.15)",
              color: "rgba(229,229,229,0.6)",
            }}
          >
            {isPending ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Ajouter
          </button>
        </div>
        {error && <p className="mt-1.5 text-xs text-red-400/80">{error}</p>}
      </div>
    </div>
  );
}
