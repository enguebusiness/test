"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { motion } from "framer-motion";
import type { Seller } from "@/types/database";

const listContainer = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const listItem = { hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { type: "spring" as const, damping: 30, stiffness: 200 } } };

const T = {
  text: "#1C1C1E", textSec: "#48484A", textTer: "#8E8E93", textQ: "#AEAEB2",
  accent: "#5865F2", accentLight: "#EEF0FF",
};

const inputStyle = { background: "#FAFAFA", border: "1px solid #E5E5EA", color: T.text };

export function SellerManager({ shopId, sellers: initial }: { shopId: string; sellers: Seller[] }) {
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
      const res = await fetch("/api/sellers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shopId, name, location: newLocation.trim() || undefined }) });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setSellers((prev) => [...prev, data.seller].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName(""); setNewLocation(""); router.refresh();
    });
  };

  const handleToggle = (seller: Seller) => {
    startTransition(async () => {
      await fetch(`/api/sellers/${seller.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !seller.active }) });
      setSellers((prev) => prev.map((s) => (s.id === seller.id ? { ...s, active: !s.active } : s)));
    });
  };

  const handleDelete = (seller: Seller) => {
    startTransition(async () => {
      await fetch(`/api/sellers/${seller.id}`, { method: "DELETE" });
      setSellers((prev) => prev.filter((s) => s.id !== seller.id));
    });
  };

  return (
    <div className="bento-card overflow-hidden">
      {sellers.length > 0 ? (
        <motion.div variants={listContainer} initial="hidden" animate="show">
          {sellers.map((seller, idx) => (
            <motion.div
              key={seller.id}
              variants={listItem}
              className="flex items-center justify-between px-4 py-3"
              style={idx > 0 ? { borderTop: "1px solid #F2F2F7" } : undefined}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  style={{
                    background: seller.active ? T.accentLight : "#F2F2F7",
                    color: seller.active ? T.accent : T.textQ,
                  }}
                >
                  {seller.name[0].toUpperCase()}
                </div>
                <div>
                  <span
                    className="text-sm font-medium"
                    style={{ color: seller.active ? T.text : T.textQ, textDecoration: seller.active ? "none" : "line-through" }}
                  >
                    {seller.name}
                  </span>
                  {seller.location && (
                    <span className="ml-2 rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "#F2F2F7", color: T.textTer }}>
                      {seller.location}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggle(seller)}
                  className="rounded-lg p-1.5 transition-colors hover:bg-[#F2F2F7]"
                  style={{ color: T.textQ }}
                  title={seller.active ? "Désactiver" : "Réactiver"}
                >
                  {seller.active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleDelete(seller)}
                  className="rounded-lg p-1.5 transition-colors hover:bg-[#FFF5F5]"
                  style={{ color: T.textQ }}
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="px-4 py-8 text-center text-sm" style={{ color: T.textQ }}>
          Aucun(e) vendeur(euse) configuré(e)
        </div>
      )}

      <div className="px-4 py-3 space-y-2" style={{ borderTop: "1px solid #F2F2F7" }}>
        <div className="flex gap-2">
          <input
            value={newName} onChange={(e) => setNewName(e.target.value)}
            placeholder="Prénom du vendeur(euse)"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            className="flex-1 rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
            style={inputStyle}
          />
          <input
            value={newLocation} onChange={(e) => setNewLocation(e.target.value)}
            placeholder="Point de vente (optionnel)"
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            className="flex-1 rounded-xl px-3 py-2 text-sm outline-none placeholder:text-[#AEAEB2]"
            style={inputStyle}
          />
          <button
            onClick={handleAdd} disabled={isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-all disabled:opacity-50"
            style={{ background: T.accentLight, border: "1px solid #C7CCFF", color: T.accent }}
          >
            {isPending
              ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              : <Plus className="h-4 w-4" />}
            Ajouter
          </button>
        </div>
        {error && <p className="mt-1.5 text-xs" style={{ color: "#DC2626" }}>{error}</p>}
      </div>
    </div>
  );
}
