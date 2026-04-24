"use client";

import { useState } from "react";
import { Plus, X, Send, Check, AlertCircle } from "lucide-react";

interface TestItem {
  name: string;
  price: string;
  quantity: number;
}

const T = { text: "#1C1C1E", textTer: "#8E8E93", accent: "#5865F2" };

export function PosTestSimulator() {
  const [items, setItems] = useState<TestItem[]>([{ name: "", price: "", quantity: 1 }]);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const addItem = () => setItems(prev => [...prev, { name: "", price: "", quantity: 1 }]);

  const updateItem = (idx: number, patch: Partial<TestItem>) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, ...patch } : item));
    setResult(null);
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const simulate = async () => {
    const validItems = items.filter(i => i.name.trim() && parseFloat(i.price) > 0);
    if (validItems.length === 0) return;

    setSending(true);
    setResult(null);

    const res = await fetch("/api/admin/pos/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: validItems.map(i => ({
          name: i.name.trim(),
          price_cents: Math.round(parseFloat(i.price.replace(",", ".")) * 100),
          quantity: i.quantity,
        })),
      }),
    });

    const data = await res.json();
    setSending(false);
    setResult({
      success: res.ok,
      message: res.ok
        ? `Transaction simulée : ${validItems.map(i => i.name).join(", ")} — allez dans la vue vendeuse pour l'attribuer.`
        : data.error ?? "Erreur",
    });
  };

  const total = items.reduce((sum, i) => {
    const price = parseFloat(i.price.replace(",", ".")) || 0;
    return sum + price * i.quantity;
  }, 0);

  return (
    <div className="space-y-3">
      <p className="text-xs" style={{ color: T.textTer }}>
        Créez une fausse transaction pour tester le pipeline complet : article → catégorie → fiche client.
      </p>

      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text" value={item.name} onChange={e => updateItem(i, { name: e.target.value })}
            placeholder="Nom du produit"
            className="flex-1 rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          <input
            type="text" inputMode="decimal" value={item.price} onChange={e => updateItem(i, { price: e.target.value })}
            placeholder="Prix"
            className="w-20 rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: "#F8F9FA", border: "1px solid #E5E5EA", color: T.text }}
          />
          <span className="text-xs" style={{ color: T.textTer }}>€</span>
          {items.length > 1 && (
            <button onClick={() => removeItem(i)} className="shrink-0 p-1 rounded" style={{ color: "#AEAEB2" }}>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}

      <div className="flex items-center justify-between">
        <button onClick={addItem} className="flex items-center gap-1 text-xs font-medium" style={{ color: T.accent }}>
          <Plus className="h-3 w-3" /> Ajouter un article
        </button>
        {total > 0 && (
          <span className="text-xs font-semibold" style={{ color: T.text }}>
            Total : {total.toFixed(2).replace(".", ",")} €
          </span>
        )}
      </div>

      <button
        onClick={simulate}
        disabled={sending || items.every(i => !i.name.trim() || !i.price)}
        className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        style={{ background: T.accent }}
      >
        <Send className="h-4 w-4" />
        {sending ? "Simulation…" : "Simuler un encaissement"}
      </button>

      {result && (
        <div
          className="rounded-xl px-3 py-2 text-xs font-medium"
          style={{
            background: result.success ? "#F0FDF4" : "#FFF5F5",
            color: result.success ? "#15803D" : "#DC2626",
            border: result.success ? "1px solid #BBF7D0" : "1px solid #FECACA",
          }}
        >
          {result.success ? <Check className="h-3 w-3 inline mr-1" /> : <AlertCircle className="h-3 w-3 inline mr-1" />}
          {result.message}
        </div>
      )}
    </div>
  );
}
