"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="rounded border border-gray-100 bg-white">
      {/* Liste */}
      {sellers.length > 0 ? (
        <div className="divide-y divide-gray-50">
          {sellers.map((seller) => (
            <div key={seller.id} className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  style={{
                    backgroundColor: seller.active ? "var(--color-primary)" : "#e5e7eb",
                    color: seller.active ? "white" : "#9ca3af",
                  }}
                >
                  {seller.name[0].toUpperCase()}
                </div>
                <div>
                  <span
                    className={`text-sm font-medium ${
                      seller.active ? "text-gray-900" : "text-gray-400 line-through"
                    }`}
                  >
                    {seller.name}
                  </span>
                  {seller.location && (
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                      {seller.location}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggle(seller)}
                  className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                  title={seller.active ? "Désactiver" : "Réactiver"}
                >
                  {seller.active ? (
                    <UserX className="h-4 w-4" />
                  ) : (
                    <UserCheck className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={() => handleDelete(seller)}
                  className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-6 text-center text-sm text-gray-400">
          Aucune vendeuse configurée
        </div>
      )}

      {/* Ajout */}
      <div className="border-t border-gray-50 px-4 py-3 space-y-2">
        <div className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Prénom de la vendeuse"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Input
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="Point de vente (optionnel)"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button
            onClick={handleAdd}
            loading={isPending}
            size="md"
            className="shrink-0 flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </Button>
        </div>
        {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}
